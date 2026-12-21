import {
  buildWhatsAppUrl,
  formatRupiah,
  formatWitaDateTime,
  getWitaDateKey,
  hasValidWhatsAppNumber,
  type AdminRole,
  type OrderRow,
  type OrderStatus,
  type PaymentStatus,
  type ProductRow,
} from '../shared';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Download,
  ExternalLink,
  Image as ImageIcon,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  deleteOrder,
  getPaymentProofSignedUrl,
  updateOrder,
} from '../services/adminSupabase';
import { exportOrdersToCsv } from '../utils/csvExport';
import { ManualOrderModal } from './orders/ManualOrderModal';

interface OrdersTabProps {
  orders: OrderRow[];
  products: ProductRow[];
  role: AdminRole;
  actorName: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onRefresh: () => Promise<void>;
}

const ORDER_STATUSES: OrderStatus[] = [
  'baru',
  'dikonfirmasi',
  'diproses',
  'siap',
  'selesai',
  'dibatalkan',
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  'belum_bayar',
  'menunggu_verifikasi',
  'lunas',
];

const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  belum_bayar: 'Pending (belum bayar)',
  menunggu_verifikasi: 'Menunggu verifikasi',
  lunas: 'Lunas',
};

const STATUS_BADGE: Record<OrderStatus, string> = {
  baru: 'bg-[#F3E9D2] text-[#7A4A2B]',
  dikonfirmasi: 'bg-[#4C6B32]/15 text-[#4C6B32]',
  diproses: 'bg-[#4C6B32]/25 text-[#24301F]',
  siap: 'bg-[#4C6B32] text-[#FFFDF7]',
  selesai: 'bg-[#1F2B18] text-[#F3E9D2]',
  dibatalkan: 'bg-[#24301F]/15 text-[#5A6652]',
};

const PAYMENT_BADGE: Record<PaymentStatus, string> = {
  belum_bayar: 'border-[#7A4A2B]/30 bg-[#7A4A2B]/10 text-[#7A4A2B]',
  menunggu_verifikasi: 'border-[#7A4A2B]/30 bg-[#F3E9D2] text-[#7A4A2B]',
  lunas: 'border-[#4C6B32]/30 bg-[#4C6B32]/15 text-[#4C6B32]',
};

const NEXT_STATUS_ACTION: Partial<
  Record<OrderStatus, { next: OrderStatus; label: string }>
> = {
  baru: { next: 'dikonfirmasi', label: 'Konfirmasi pesanan' },
  dikonfirmasi: { next: 'diproses', label: 'Mulai proses' },
  diproses: { next: 'siap', label: 'Siap diambil / antar' },
  siap: { next: 'selesai', label: 'Selesaikan pesanan' },
};

export function OrdersTab({
  orders,
  products,
  role,
  actorName,
  soundEnabled,
  onToggleSound,
  onRefresh,
}: OrdersTabProps) {
  const [statusFilter, setStatusFilter] = useState<
    OrderStatus | 'semua' | 'verifikasi_bayar'
  >('semua');
  const [dateFilter, setDateFilter] = useState('');
  const [queryText, setQueryText] = useState('');
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [loadingProofId, setLoadingProofId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!proofPreviewUrl) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setProofPreviewUrl(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [proofPreviewUrl]);

  const filteredOrders = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter === 'verifikasi_bayar') {
        if (
          order.status_bayar !== 'menunggu_verifikasi' ||
          order.status === 'dibatalkan'
        ) {
          return false;
        }
      } else if (statusFilter !== 'semua' && order.status !== statusFilter) {
        return false;
      }
      if (dateFilter && getWitaDateKey(order.created_at) !== dateFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${order.id} ${order.nama} ${order.whatsapp} ${order.catatan}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusFilter, dateFilter, queryText]);

  const newOrdersCount = orders.filter((o) => o.status === 'baru').length;
  const pendingVerifyCount = orders.filter(
    (o) => o.status_bayar === 'menunggu_verifikasi' && o.status !== 'dibatalkan',
  ).length;

  async function handleStatusChange(order: OrderRow, nextStatus: OrderStatus) {
    setBusyId(order.id);
    setFeedback('');
    try {
      await updateOrder(order, { status: nextStatus }, actorName);
      await onRefresh();
    } catch (err) {
      setFeedback(
        err instanceof Error
          ? err.message
          : 'Gagal memperbarui status pesanan.',
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handlePaymentChange(
    order: OrderRow,
    nextPayment: PaymentStatus,
  ) {
    setBusyId(order.id);
    setFeedback('');
    try {
      await updateOrder(order, { status_bayar: nextPayment }, actorName);
      await onRefresh();
    } catch (err) {
      setFeedback(
        err instanceof Error
          ? err.message
          : 'Gagal memperbarui status pembayaran.',
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleViewProof(order: OrderRow) {
    setLoadingProofId(order.id);
    setFeedback('');
    try {
      const signed = await getPaymentProofSignedUrl(order.bukti_bayar_path);
      setProofPreviewUrl(signed);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Gagal membuka bukti pembayaran.',
      );
    } finally {
      setLoadingProofId(null);
    }
  }

  async function handleDeleteOrder(order: OrderRow) {
    if (role !== 'owner') return;
    if (!window.confirm(`Hapus pesanan atas nama ${order.nama}?`)) return;
    setBusyId(order.id);
    setFeedback('');
    try {
      await deleteOrder(order.id);
      await onRefresh();
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Gagal menghapus pesanan.',
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#24301F] sm:text-2xl">
            Pesanan Masuk ({orders.length})
          </h1>
          <p className="text-xs text-[#5A6652] sm:text-sm">
            Pantau pesanan real-time, perbarui status, cek bukti bayar (signed
            URL), atau ekspor CSV.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setManualModalOpen(true)}
            className="btn-press inline-flex items-center gap-1.5 rounded-full bg-[#1F2B18] px-4 py-2 text-xs font-semibold text-[#FFFDF7] hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Catat pesanan (WA/Kasir)</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className={`btn-press inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold ${
              soundEnabled
                ? 'border-[#4C6B32]/30 bg-[#4C6B32]/10 text-[#4C6B32]'
                : 'border-[#24301F]/15 bg-[#FFFDF7] text-[#5A6652]'
            }`}
          >
            {soundEnabled ? (
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{soundEnabled ? 'Bunyi aktif' : 'Bunyi mati'}</span>
          </button>

          <button
            type="button"
            onClick={() => exportOrdersToCsv(filteredOrders)}
            disabled={filteredOrders.length === 0}
            className="btn-press inline-flex items-center gap-1.5 rounded-full bg-[#4C6B32] px-4 py-2 text-xs font-semibold text-[#FFFDF7] hover:bg-[#3D5727] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ekspor CSV ({filteredOrders.length})</span>
          </button>
        </div>
      </div>

      {newOrdersCount > 0 ? (
        <div className="rounded-2xl border border-[#7A4A2B]/25 bg-[#F3E9D2] px-4 py-3 text-xs font-semibold text-[#7A4A2B]">
          Ada {newOrdersCount} pesanan berstatus &ldquo;baru&rdquo; yang menunggu
          konfirmasi.
        </div>
      ) : null}

      {feedback ? (
        <p className="rounded-2xl bg-[#7A4A2B]/10 px-4 py-2.5 text-xs font-semibold text-[#7A4A2B]">
          {feedback}
        </p>
      ) : null}

      {/* Filter */}
      <div className="editorial-card space-y-3 rounded-3xl p-4">
        <div className="flex flex-wrap gap-1.5">
          {(['semua', ...ORDER_STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`btn-press rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${
                statusFilter === st
                  ? 'bg-[#4C6B32] text-[#FFFDF7]'
                  : 'border border-[#24301F]/15 bg-[#F6F1E6] text-[#24301F]'
              }`}
            >
              {st}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setStatusFilter('verifikasi_bayar')}
            className={`btn-press rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              statusFilter === 'verifikasi_bayar'
                ? 'bg-[#7A4A2B] text-[#FFFDF7]'
                : 'border border-[#7A4A2B]/25 bg-[#F3E9D2]/70 text-[#7A4A2B]'
            }`}
          >
            Perlu verifikasi bayar ({pendingVerifyCount})
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#5A6652]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Cari nama, nomor WA, atau ID pesanan..."
              className="w-full rounded-full border border-[#24301F]/15 bg-[#F6F1E6] py-2 ps-10 pe-4 text-xs text-[#24301F] focus:border-[#4C6B32] focus:bg-[#FFFDF7] focus:outline-none sm:text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="Filter tanggal pesanan"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="flex-1 rounded-full border border-[#24301F]/15 bg-[#F6F1E6] px-4 py-2 text-xs text-[#24301F] focus:border-[#4C6B32] focus:bg-[#FFFDF7] focus:outline-none sm:text-sm"
            />
            {dateFilter ? (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="btn-press rounded-full border border-[#24301F]/15 px-3 py-2 text-xs font-semibold text-[#5A6652] hover:bg-[#F3E9D2]"
              >
                Reset
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Daftar Pesanan */}
      {filteredOrders.length === 0 ? (
        <div className="editorial-card rounded-3xl border-dashed p-8 text-center">
          <p className="text-sm font-bold text-[#24301F]">
            Belum ada pesanan yang cocok
          </p>
          <p className="mt-1 text-xs text-[#5A6652]">
            Pesanan baru dari web pelanggan akan langsung muncul di sini.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const nextAction = NEXT_STATUS_ACTION[order.status];
            return (
              <article
                key={order.id}
                className="editorial-card rounded-3xl p-4 sm:p-5"
              >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tabular-nums text-xs font-bold text-[#5A6652]">
                      #{order.id.slice(0, 8)}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${STATUS_BADGE[order.status]}`}
                    >
                      {order.status}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${PAYMENT_BADGE[order.status_bayar]}`}
                    >
                      {PAYMENT_LABELS[order.status_bayar]}
                    </span>
                    <span className="rounded-full bg-[#F6F1E6] px-2.5 py-0.5 text-xs font-semibold uppercase text-[#24301F]">
                      {order.metode}
                    </span>
                  </div>

                  <p className="mt-2 text-base font-bold text-[#24301F]">
                    {order.nama}
                    {order.whatsapp ? (
                      <span className="tabular-nums ml-2 text-xs font-medium text-[#5A6652]">
                        · {order.whatsapp}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-xs text-[#5A6652]">
                    {formatWitaDateTime(order.created_at)}
                    {order.cara_terima ? ` · ${order.cara_terima}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="tabular-nums text-lg font-extrabold text-[#7A4A2B]">
                    {formatRupiah(order.total)}
                  </span>

                  {hasValidWhatsAppNumber(order.whatsapp) ? (
                    <a
                      href={buildWhatsAppUrl(
                        `Halo Kak ${order.nama}, pesanan Deru #${order.id.slice(0, 8)} saat ini berstatus "${order.status}".`,
                        order.whatsapp,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-press inline-flex items-center gap-1.5 rounded-full bg-[#4C6B32] px-3 py-1.5 text-xs font-semibold text-[#FFFDF7] hover:bg-[#3D5727]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Chat WA</span>
                    </a>
                  ) : null}

                  {role === 'owner' ? (
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleDeleteOrder(order)}
                      aria-label={`Hapus pesanan ${order.nama}`}
                      className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#7A4A2B]/25 text-[#7A4A2B] hover:bg-[#7A4A2B] hover:text-[#FFFDF7]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>

              <ul className="mt-3 space-y-1 rounded-2xl bg-[#F6F1E6] px-3.5 py-2.5 text-xs text-[#24301F]">
                {order.item.map((entry, idx) => (
                  <li
                    key={`${order.id}-${entry.product_id}-${idx}`}
                    className="flex items-center justify-between gap-2"
                  >
                    <span>
                      {entry.jumlah}× {entry.nama}
                      {entry.ukuran_label ? ` (${entry.ukuran_label})` : ''}
                    </span>
                    <span className="tabular-nums font-semibold text-[#7A4A2B]">
                      {formatRupiah(entry.harga * entry.jumlah)}
                    </span>
                  </li>
                ))}
              </ul>

              {order.catatan ? (
                <p className="mt-2.5 text-xs text-[#5A6652]">
                  <strong className="text-[#24301F]">Catatan:</strong>{' '}
                  {order.catatan}
                </p>
              ) : null}

              {order.bukti_bayar_path ? (
                order.bukti_bayar_path.startsWith('simulation://') ? (
                  <p
                    className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                      order.status_bayar === 'lunas'
                        ? 'border-[#4C6B32]/30 bg-[#4C6B32]/12 text-[#4C6B32]'
                        : 'border-[#7A4A2B]/25 bg-[#F3E9D2]/80 text-[#7A4A2B]'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {order.status_bayar === 'lunas'
                        ? 'Pembayaran QR simulasi (prototype) — otomatis lunas'
                        : 'Pembayaran simulasi (prototype) — siap konfirmasi'}
                    </span>
                  </p>
                ) : (
                  <div className="mt-2.5">
                    <button
                      type="button"
                      disabled={loadingProofId === order.id}
                      onClick={() => handleViewProof(order)}
                      className="btn-press inline-flex items-center gap-1.5 rounded-full border border-[#4C6B32]/30 bg-[#4C6B32]/10 px-3 py-1.5 text-xs font-semibold text-[#4C6B32]"
                    >
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {loadingProofId === order.id
                          ? 'Membuka...'
                          : 'Lihat bukti bayar'}
                      </span>
                    </button>
                  </div>
                )
              ) : null}

              {order.status !== 'dibatalkan' &&
              (order.status_bayar !== 'lunas' || nextAction) ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {order.status_bayar !== 'lunas' ? (
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => void handlePaymentChange(order, 'lunas')}
                      className="btn-press inline-flex items-center gap-1.5 rounded-full bg-[#4C6B32] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF7] hover:bg-[#3D5727] disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Konfirmasi bayar (Lunas)</span>
                    </button>
                  ) : null}

                  {nextAction ? (
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() =>
                        void handleStatusChange(order, nextAction.next)
                      }
                      className="btn-press inline-flex items-center gap-1.5 rounded-full border border-[#4C6B32]/35 bg-[#FFFDF7] px-3.5 py-1.5 text-xs font-semibold text-[#4C6B32] hover:bg-[#F3E9D2] disabled:opacity-50"
                    >
                      <span>{nextAction.label}</span>
                    </button>
                  ) : null}
                </div>
              ) : null}

              <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-[#24301F]/10 pt-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#5A6652]">
                    Status pesanan
                  </label>
                  <select
                    disabled={busyId === order.id}
                    value={order.status}
                    onChange={(e) =>
                      handleStatusChange(order, e.target.value as OrderStatus)
                    }
                    className="mt-1 w-full rounded-full border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-xs font-semibold capitalize text-[#24301F] focus:border-[#4C6B32] focus:outline-none"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#5A6652]">
                    Status pembayaran
                  </label>
                  <select
                    disabled={busyId === order.id}
                    value={order.status_bayar}
                    onChange={(e) =>
                      handlePaymentChange(
                        order,
                        e.target.value as PaymentStatus,
                      )
                    }
                    className="mt-1 w-full rounded-full border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-xs font-semibold text-[#24301F] focus:border-[#4C6B32] focus:outline-none"
                  >
                    {PAYMENT_STATUSES.map((pst) => (
                      <option key={pst} value={pst}>
                        {PAYMENT_LABELS[pst]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {order.riwayat_status.length > 0 ? (
                <details className="mt-3 text-xs text-[#5A6652]">
                  <summary className="cursor-pointer font-semibold text-[#24301F]">
                    Riwayat status ({order.riwayat_status.length})
                  </summary>
                  <ul className="mt-1.5 space-y-1 pl-3">
                    {order.riwayat_status.map((hist, i) => (
                      <li key={`${order.id}-hist-${i}`}>
                        <span className="font-semibold capitalize text-[#24301F]">
                          {hist.status}
                        </span>{' '}
                        · {formatWitaDateTime(hist.waktu)} · oleh {hist.oleh}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </article>
            );
          })}
        </div>
      )}

      {proofPreviewUrl ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2B18]/75 p-4"
          onClick={() => setProofPreviewUrl(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-lg overflow-hidden rounded-3xl bg-[#FFFDF7] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#24301F]">
                Bukti Transfer / QRIS
              </h2>
              <div className="flex items-center gap-2">
                <a
                  href={proofPreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-[#24301F]/15 px-3 py-1 text-xs font-semibold text-[#24301F]"
                >
                  <span>Buka tab baru</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => setProofPreviewUrl(null)}
                  aria-label="Tutup pratinjau bukti bayar"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1F2B18] text-[#FFFDF7]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <img
              src={proofPreviewUrl}
              alt="Bukti pembayaran pelanggan"
              className="max-h-[70vh] w-full rounded-2xl object-contain"
            />
          </div>
        </div>
      ) : null}

      {manualModalOpen ? (
        <ManualOrderModal
          products={products}
          actorName={actorName}
          onClose={() => setManualModalOpen(false)}
          onCreated={onRefresh}
        />
      ) : null}
    </div>
  );
}
