import {
  STORAGE_BUCKETS,
  type AdminRole,
  type Json,
  type OrderItemEntry,
  type OrderMethod,
  type OrderRow,
  type OrderStatus,
  type PaymentStatus,
  type QuoteStatus,
  type StoreSettingsRow,
} from '../shared';
import { requireSupabase } from './adminClient';

export async function updateQuote(
  quoteId: string,
  payload: {
    status: QuoteStatus;
    harga_final: number | null;
    catatan_internal: string;
  },
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('quotes')
    .update(payload)
    .eq('id', quoteId);
  if (error) throw new Error(error.message);
}

export async function deleteQuote(quoteId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('quotes').delete().eq('id', quoteId);
  if (error) throw new Error(error.message);
}

export async function updateOrder(
  order: OrderRow,
  next: { status?: OrderStatus; status_bayar?: PaymentStatus },
  actorName: string,
): Promise<void> {
  const supabase = requireSupabase();
  const nextStatus = next.status ?? order.status;
  const nextPayment = next.status_bayar ?? order.status_bayar;
  const statusChanged = next.status && next.status !== order.status;
  const nextHistory = statusChanged
    ? [
        ...order.riwayat_status,
        {
          status: nextStatus,
          waktu: new Date().toISOString(),
          oleh: actorName,
        },
      ]
    : order.riwayat_status;

  const { error } = await supabase
    .from('orders')
    .update({
      status: nextStatus,
      status_bayar: nextPayment,
      riwayat_status: nextHistory as unknown as Json,
    })
    .eq('id', order.id);

  if (error) throw new Error(error.message);
}

export async function deleteOrder(orderId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('orders').delete().eq('id', orderId);
  if (error) throw new Error(error.message);
}

export async function createManualAdminOrder(params: {
  nama: string;
  whatsapp: string;
  item: Pick<OrderItemEntry, 'product_id' | 'jumlah' | 'ukuran_label'>[];
  metode: OrderMethod;
  cara_terima: 'Ambil di gerai' | 'Diantar';
  catatan: string;
  initialStatus: OrderStatus;
  initialPayment: PaymentStatus;
  actorName: string;
}): Promise<string> {
  const supabase = requireSupabase();
  const rpcItems = params.item.map((entry) => ({
    product_id: entry.product_id,
    jumlah: entry.jumlah,
    ...(entry.ukuran_label ? { ukuran_label: entry.ukuran_label } : {}),
  }));

  const { data, error } = await supabase.rpc('create_order', {
    p_nama: params.nama.trim().slice(0, 100),
    p_whatsapp: params.whatsapp.trim().slice(0, 30),
    p_item: rpcItems as unknown as Json,
    p_metode: params.metode,
    p_cara_terima: params.cara_terima,
    p_catatan: params.catatan.trim().slice(0, 500),
    p_bukti_bayar_path: '',
    p_honeypot: '',
  });

  if (error || !data) {
    throw new Error(error?.message || 'Gagal mencatat pesanan manual.');
  }

  const orderId = String(data);

  if (
    params.initialStatus !== 'baru' ||
    params.initialPayment !== 'belum_bayar'
  ) {
    const history = [
      { status: 'baru', waktu: new Date().toISOString(), oleh: params.actorName },
      ...(params.initialStatus !== 'baru'
        ? [
            {
              status: params.initialStatus,
              waktu: new Date().toISOString(),
              oleh: params.actorName,
            },
          ]
        : []),
    ];

    const { error: updateErr } = await supabase
      .from('orders')
      .update({
        status: params.initialStatus,
        status_bayar: params.initialPayment,
        riwayat_status: history as unknown as Json,
      })
      .eq('id', orderId);

    if (updateErr) {
      throw new Error(
        `Pesanan #${orderId.slice(0, 8)} tercatat, tetapi gagal memperbarui status awal: ${updateErr.message}`,
      );
    }
  }

  return orderId;
}

export async function getPaymentProofSignedUrl(path: string): Promise<string> {
  if (!path || path.startsWith('simulation://')) {
    throw new Error('Pesanan ini memakai simulasi pembayaran tanpa berkas foto.');
  }
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const supabase = requireSupabase();
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.PAYMENT_PROOFS)
    .createSignedUrl(path, 300);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Gagal membuat tautan bukti bayar.');
  }
  return data.signedUrl;
}

export async function saveStoreSettings(
  settings: StoreSettingsRow,
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('store_settings').upsert({
    id: 1,
    nama: settings.nama,
    tagline: settings.tagline,
    alamat: settings.alamat,
    maps_url: settings.maps_url,
    jam_buka: settings.jam_buka,
    jam_tutup: settings.jam_tutup,
    tutup_sementara: settings.tutup_sementara,
    pesan_tutup_sementara: settings.pesan_tutup_sementara,
    whatsapp: settings.whatsapp,
    grabfood_name: settings.grabfood_name,
    grabfood_url: settings.grabfood_url,
    teks_sambutan: settings.teks_sambutan,
    sosmed: settings.sosmed as unknown as Json,
  });
  if (error) throw new Error(error.message);
}

export async function callAdminUsersApi(
  body:
    | {
        action: 'create';
        nama: string;
        email: string;
        password: string;
        peran: AdminRole;
      }
    | { action: 'toggle_active'; targetUserId: string; aktif: boolean }
    | { action: 'change_role'; targetUserId: string; peran: AdminRole }
    | { action: 'reset_password'; email: string },
): Promise<void> {
  const supabase = requireSupabase();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error('Sesi login admin tidak ditemukan.');
  }

  const response = await fetch('/api/admin-users', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify(body),
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) {
    throw new Error(
      data.error ||
        'Gagal memanggil fungsi server (/api/admin-users). Pastikan aplikasi dijalankan di Vercel atau vercel dev dengan SUPABASE_SERVICE_ROLE_KEY.',
    );
  }
}
