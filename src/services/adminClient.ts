import {
  DEFAULT_PRICING_RULES,
  DEFAULT_STORE_SETTINGS,
  getSupabaseClient,
  type AdditionalFee,
  type AdminRow,
  type BannerRow,
  type CategoryRow,
  type DiscountTier,
  type EventTypeRow,
  type OrderItemEntry,
  type OrderRow,
  type OrderStatus,
  type OrderStatusHistoryEntry,
  type PackageItemEntry,
  type PackageRow,
  type PaymentStatus,
  type PricingRulesRow,
  type ProductRow,
  type ProductSizeOption,
  type QuoteItemEntry,
  type QuoteRow,
  type QuoteStatus,
  type StoreSettingsRow,
  type StoreSocialLinks,
} from '../shared';

export function requireSupabase() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      import.meta.env.PROD
        ? 'Environment Variables Supabase belum diatur di Vercel.'
        : 'Konfigurasi Supabase belum diisi di file .env.',
    );
  }
  return client;
}

export function normalizeProduct(row: Record<string, unknown>): ProductRow {
  return {
    id: String(row.id ?? ''),
    nama: String(row.nama ?? ''),
    deskripsi: String(row.deskripsi ?? ''),
    category_id: String(row.category_id ?? ''),
    foto_url: String(row.foto_url ?? ''),
    harga_min: Number(row.harga_min ?? 0),
    harga_maks: Number(row.harga_maks ?? row.harga_min ?? 0),
    ukuran: Array.isArray(row.ukuran)
      ? (row.ukuran as ProductSizeOption[])
      : [],
    tersedia: Boolean(row.tersedia ?? true),
    tampil: Boolean(row.tampil ?? true),
    unggulan: Boolean(row.unggulan ?? false),
    urutan: Number(row.urutan ?? 1),
    created_at: row.created_at ? String(row.created_at) : undefined,
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export function normalizeQuote(row: Record<string, unknown>): QuoteRow {
  return {
    id: String(row.id ?? ''),
    nama: String(row.nama ?? ''),
    whatsapp: String(row.whatsapp ?? ''),
    event_type_id: row.event_type_id ? String(row.event_type_id) : null,
    tanggal_acara: row.tanggal_acara ? String(row.tanggal_acara) : null,
    item: Array.isArray(row.item) ? (row.item as QuoteItemEntry[]) : [],
    budget:
      row.budget !== null && row.budget !== undefined
        ? Number(row.budget)
        : null,
    estimasi_min: Number(row.estimasi_min ?? 0),
    estimasi_maks: Number(row.estimasi_maks ?? 0),
    catatan: String(row.catatan ?? ''),
    status: (row.status as QuoteStatus) || 'baru',
    harga_final:
      row.harga_final !== null && row.harga_final !== undefined
        ? Number(row.harga_final)
        : null,
    catatan_internal: String(row.catatan_internal ?? ''),
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
  };
}

export function normalizeOrder(row: Record<string, unknown>): OrderRow {
  return {
    id: String(row.id ?? ''),
    nama: String(row.nama ?? ''),
    whatsapp: String(row.whatsapp ?? ''),
    item: Array.isArray(row.item) ? (row.item as OrderItemEntry[]) : [],
    total: Number(row.total ?? 0),
    metode: (row.metode as OrderRow['metode']) || 'whatsapp',
    cara_terima: String(row.cara_terima ?? 'Ambil di gerai'),
    status: (row.status as OrderStatus) || 'baru',
    status_bayar: (row.status_bayar as PaymentStatus) || 'belum_bayar',
    bukti_bayar_path: String(row.bukti_bayar_path ?? ''),
    catatan: String(row.catatan ?? ''),
    riwayat_status: Array.isArray(row.riwayat_status)
      ? (row.riwayat_status as OrderStatusHistoryEntry[])
      : [],
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
  };
}

export function normalizeCategory(row: Record<string, unknown>): CategoryRow {
  return {
    id: String(row.id ?? ''),
    nama: String(row.nama ?? ''),
    urutan: Number(row.urutan ?? 1),
    aktif: Boolean(row.aktif ?? true),
    created_at: row.created_at ? String(row.created_at) : undefined,
  };
}

export function normalizeEventType(row: Record<string, unknown>): EventTypeRow {
  return {
    id: String(row.id ?? ''),
    nama: String(row.nama ?? ''),
    min_cup: Number(row.min_cup ?? 20),
    catatan: String(row.catatan ?? ''),
    aktif: Boolean(row.aktif ?? true),
    created_at: row.created_at ? String(row.created_at) : undefined,
  };
}

export function normalizePackage(row: Record<string, unknown>): PackageRow {
  return {
    id: String(row.id ?? ''),
    nama: String(row.nama ?? ''),
    deskripsi: String(row.deskripsi ?? ''),
    item: Array.isArray(row.item) ? (row.item as PackageItemEntry[]) : [],
    harga_paket: Number(row.harga_paket ?? 0),
    aktif: Boolean(row.aktif ?? true),
  };
}

export function normalizeBanner(row: Record<string, unknown>): BannerRow {
  return {
    id: String(row.id ?? ''),
    gambar_url: String(row.gambar_url ?? ''),
    judul: String(row.judul ?? ''),
    tautan: String(row.tautan ?? ''),
    mulai: row.mulai ? String(row.mulai) : null,
    selesai: row.selesai ? String(row.selesai) : null,
    aktif: Boolean(row.aktif ?? true),
    urutan: Number(row.urutan ?? 1),
  };
}

export function normalizeAdmin(row: Record<string, unknown>): AdminRow {
  return {
    user_id: String(row.user_id ?? ''),
    nama: String(row.nama ?? ''),
    email: String(row.email ?? ''),
    peran: row.peran === 'owner' ? 'owner' : 'staff',
    aktif: Boolean(row.aktif ?? true),
    created_at: String(row.created_at ?? ''),
  };
}

export function normalizePricingRules(
  row: Record<string, unknown> | null | undefined,
): PricingRulesRow {
  if (!row) return DEFAULT_PRICING_RULES;
  return {
    id: 1,
    diskon_bertingkat: Array.isArray(row.diskon_bertingkat)
      ? (row.diskon_bertingkat as DiscountTier[])
      : DEFAULT_PRICING_RULES.diskon_bertingkat,
    biaya_tambahan: Array.isArray(row.biaya_tambahan)
      ? (row.biaya_tambahan as AdditionalFee[])
      : [],
    pembulatan: Number(row.pembulatan ?? 500),
  };
}

export function normalizeStoreSettings(
  row: Record<string, unknown> | null | undefined,
): StoreSettingsRow {
  if (!row) return DEFAULT_STORE_SETTINGS;
  return {
    id: 1,
    nama: String(row.nama ?? DEFAULT_STORE_SETTINGS.nama),
    tagline: String(row.tagline ?? ''),
    alamat: String(row.alamat ?? ''),
    maps_url: String(row.maps_url ?? ''),
    jam_buka: String(row.jam_buka ?? '13:00'),
    jam_tutup: String(row.jam_tutup ?? '21:00'),
    tutup_sementara: Boolean(row.tutup_sementara),
    pesan_tutup_sementara: String(row.pesan_tutup_sementara ?? ''),
    whatsapp: String(row.whatsapp ?? ''),
    grabfood_name: String(row.grabfood_name ?? ''),
    grabfood_url: String(row.grabfood_url ?? ''),
    teks_sambutan: String(row.teks_sambutan ?? ''),
    sosmed:
      row.sosmed && typeof row.sosmed === 'object'
        ? (row.sosmed as StoreSocialLinks)
        : {},
  };
}
