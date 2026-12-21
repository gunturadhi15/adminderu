export type AdminRole = 'owner' | 'staff';

export interface AdminRow {
  user_id: string;
  nama: string;
  email: string;
  peran: AdminRole;
  aktif: boolean;
  created_at: string;
}

export interface CategoryRow {
  id: string;
  nama: string;
  urutan: number;
  aktif: boolean;
  created_at?: string;
}

export interface ProductSizeOption {
  label: string;
  selisih_harga: number;
}

export interface ProductRow {
  id: string;
  nama: string;
  deskripsi: string;
  category_id: string;
  foto_url: string;
  harga_min: number;
  harga_maks: number;
  ukuran: ProductSizeOption[];
  tersedia: boolean;
  tampil: boolean;
  unggulan: boolean;
  urutan: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProductPricingRow {
  product_id: string;
  harga_dasar: number;
  created_at?: string;
  updated_at?: string;
}

export interface EventTypeRow {
  id: string;
  nama: string;
  min_cup: number;
  catatan: string;
  aktif: boolean;
  created_at?: string;
}

export interface DiscountTier {
  min_cup: number;
  persen: number;
}

export type AdditionalFeeKind = 'tetap' | 'per_cup';

export interface AdditionalFee {
  label: string;
  nominal: number;
  jenis: AdditionalFeeKind;
}

export interface PricingRulesRow {
  id: number;
  diskon_bertingkat: DiscountTier[];
  biaya_tambahan: AdditionalFee[];
  pembulatan: number;
}

export interface PackageItemEntry {
  product_id: string;
  jumlah: number;
}

export interface PackageRow {
  id: string;
  nama: string;
  deskripsi: string;
  item: PackageItemEntry[];
  harga_paket: number;
  aktif: boolean;
}

export type QuoteStatus = 'baru' | 'dibalas' | 'deal' | 'batal';

export interface QuoteItemEntry {
  product_id: string;
  nama: string;
  jumlah: number;
}

export interface QuoteRow {
  id: string;
  nama: string;
  whatsapp: string;
  event_type_id: string | null;
  tanggal_acara: string | null;
  item: QuoteItemEntry[];
  budget: number | null;
  estimasi_min: number;
  estimasi_maks: number;
  catatan: string;
  status: QuoteStatus;
  harga_final: number | null;
  catatan_internal: string;
  created_at: string;
  updated_at: string;
}

export type OrderMethod = 'whatsapp' | 'grabfood' | 'web';

export type OrderStatus =
  | 'baru'
  | 'dikonfirmasi'
  | 'diproses'
  | 'siap'
  | 'selesai'
  | 'dibatalkan';

export type PaymentStatus = 'belum_bayar' | 'menunggu_verifikasi' | 'lunas';

export type DeliveryMethod = 'Ambil di gerai' | 'Diantar';

export interface OrderItemEntry {
  product_id: string;
  nama: string;
  jumlah: number;
  harga: number;
  ukuran_label?: string;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  waktu: string;
  oleh: string;
}

export interface OrderRow {
  id: string;
  nama: string;
  whatsapp: string;
  item: OrderItemEntry[];
  total: number;
  metode: OrderMethod;
  cara_terima: string;
  status: OrderStatus;
  status_bayar: PaymentStatus;
  bukti_bayar_path: string;
  catatan: string;
  riwayat_status: OrderStatusHistoryEntry[];
  created_at: string;
  updated_at: string;
}

export interface StoreSocialLinks {
  instagram?: string;
  tiktok?: string;
  facebook?: string;
}

export interface StoreSettingsRow {
  id: number;
  nama: string;
  tagline: string;
  alamat: string;
  maps_url: string;
  jam_buka: string;
  jam_tutup: string;
  tutup_sementara: boolean;
  pesan_tutup_sementara: string;
  whatsapp: string;
  grabfood_name: string;
  grabfood_url: string;
  teks_sambutan: string;
  sosmed: StoreSocialLinks;
}

export interface BannerRow {
  id: string;
  gambar_url: string;
  judul: string;
  tautan: string;
  mulai: string | null;
  selesai: string | null;
  aktif: boolean;
  urutan: number;
}

export interface EventCalculatorInput {
  event_type_id: string;
  tanggal_acara: string;
  jumlah_cup: number;
  budget: number | null;
  selected_variant_ids: string[];
}

export type BudgetStatus =
  | 'no_budget'
  | 'within_budget'
  | 'adjustable'
  | 'over_budget';

export interface PublicQuoteResult {
  belowMinimum: boolean;
  minCup: number;
  hasSelectedVariants: boolean;
  discountApplied: boolean;
  discountPercent: number;
  minUnitPrice: number;
  maxUnitPrice: number;
  additionalFeesTotal: number;
  lowerBound: number;
  upperBound: number;
  isSinglePrice: boolean;
  rangeDisplay: string;
  budgetStatus: BudgetStatus;
  budgetLabel: string;
  budgetAdvice: string;
}

export interface AdminInternalQuoteItem {
  product_id: string;
  nama: string;
  jumlah: number;
  harga_dasar: number;
  subtotal: number;
}

export interface AdminInternalQuoteResult {
  totalCup: number;
  subtotalDasar: number;
  discountPercent: number;
  discountAmount: number;
  additionalFeesTotal: number;
  totalInternal: number;
  items: AdminInternalQuoteItem[];
}
