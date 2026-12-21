import type {
  BannerRow,
  CategoryRow,
  EventTypeRow,
  PackageRow,
  PricingRulesRow,
  ProductPricingRow,
  ProductRow,
  StoreSettingsRow,
} from './types';

export const ASSETS_PATHS = {
  logo: '/assets/logo.png',
  hero: '/assets/hero.jpg',
  menuPlaceholder: '/assets/menu/placeholder.svg',
} as const;

export const DEFAULT_STORE_SETTINGS: StoreSettingsRow = {
  id: 1,
  nama: 'Gerai Deru Matcha & Coffee',
  tagline: 'Matcha, Coffee, and Joy',
  alamat:
    'Jl. Letda Kajeng No.14, Dangin Puri Klod, Kec. Denpasar Timur, Kota Denpasar, Bali 80232',
  maps_url:
    'https://www.google.com/maps/search/?api=1&query=Jl.+Letda+Kajeng+No.14,+Dangin+Puri+Klod,+Kec.+Denpasar+Timur,+Kota+Denpasar,+Bali+80232',
  jam_buka: '13:00',
  jam_tutup: '21:00',
  tutup_sementara: false,
  pesan_tutup_sementara:
    'Gerai sedang tutup sementara. Pesanan akan diproses saat gerai buka kembali.',
  whatsapp: '087884632336',
  grabfood_name: 'Gerai Deru Matcha & Coffe',
  grabfood_url: '',
  teks_sambutan:
    'Racikan matcha dan kopi segar dari slow bar Deru di Denpasar Timur.',
  sosmed: {
    instagram: '',
    tiktok: '',
  },
};

export const CAT_IDS = {
  MATCHA: '11111111-1111-4111-8111-111111111101',
  COFFEE: '11111111-1111-4111-8111-111111111102',
  NON_COFFEE: '11111111-1111-4111-8111-111111111103',
  SNACK: '11111111-1111-4111-8111-111111111104',
} as const;

export const DEFAULT_CATEGORIES: CategoryRow[] = [
  { id: CAT_IDS.MATCHA, nama: 'Matcha', urutan: 1, aktif: true },
  { id: CAT_IDS.COFFEE, nama: 'Coffee', urutan: 2, aktif: true },
  { id: CAT_IDS.NON_COFFEE, nama: 'Non-Coffee', urutan: 3, aktif: true },
  { id: CAT_IDS.SNACK, nama: 'Snack', urutan: 4, aktif: true },
];

export const DEFAULT_EVENT_TYPES: EventTypeRow[] = [
  {
    id: '33333333-3333-4333-8333-333333333301',
    nama: 'Arisan',
    min_cup: 20,
    catatan: 'Cocok untuk kumpul santai bersama keluarga atau teman.',
    aktif: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333302',
    nama: 'Rapat kantor',
    min_cup: 20,
    catatan: 'Praktis untuk konsumsi rapat, workshop, atau acara tim.',
    aktif: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333303',
    nama: 'Ulang tahun',
    min_cup: 20,
    catatan: 'Bisa pilih campuran menu matcha, coffee, dan non-coffee.',
    aktif: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333304',
    nama: 'Acara kampus/sekolah',
    min_cup: 20,
    catatan: 'Tersedia penyesuaian paket hemat untuk acara mahasiswa/pelajar.',
    aktif: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333305',
    nama: 'Pernikahan',
    min_cup: 50,
    catatan: 'Disarankan konfirmasi minimal H-7 sebelum acara.',
    aktif: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333306',
    nama: 'Lainnya',
    min_cup: 20,
    catatan: 'Acara komunitas, syukuran, atau gathering lainnya.',
    aktif: true,
  },
];

export const DEFAULT_PRICING_RULES: PricingRulesRow = {
  id: 1,
  diskon_bertingkat: [
    { min_cup: 20, persen: 5 },
    { min_cup: 100, persen: 10 },
  ],
  biaya_tambahan: [],
  pembulatan: 500,
};

export interface SeedProductEntry {
  product: ProductRow;
  pricing: ProductPricingRow;
}

function makeSeedProduct(params: {
  id: string;
  nama: string;
  category_id: string;
  harga: number;
  harga_maks?: number;
  harga_dasar?: number;
  deskripsi: string;
  foto_url: string;
  urutan: number;
  unggulan?: boolean;
}): SeedProductEntry {
  return {
    product: {
      id: params.id,
      nama: params.nama,
      deskripsi: params.deskripsi,
      category_id: params.category_id,
      foto_url: params.foto_url,
      harga_min: params.harga,
      harga_maks: params.harga_maks ?? params.harga,
      ukuran: [],
      tersedia: true,
      tampil: true,
      unggulan: Boolean(params.unggulan),
      urutan: params.urutan,
    },
    pricing: {
      product_id: params.id,
      harga_dasar: params.harga_dasar ?? params.harga,
    },
  };
}

export const DEFAULT_PRODUCTS_SEED: SeedProductEntry[] = [
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222201',
    nama: 'Signature Matchatime',
    category_id: CAT_IDS.MATCHA,
    harga: 16000,
    deskripsi: 'Matcha creamy dengan racikan seimbang khas Deru.',
    foto_url: '/assets/menu/signature-matchatime.jpg',
    urutan: 1,
    unggulan: true,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222202',
    nama: 'Matcha Latte',
    category_id: CAT_IDS.MATCHA,
    harga: 16000,
    deskripsi: 'Matcha latte klasik yang lembut dan creamy.',
    foto_url: '/assets/menu/matcha-latte.jpg',
    urutan: 2,
    unggulan: true,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222203',
    nama: 'Clear Matcha',
    category_id: CAT_IDS.MATCHA,
    harga: 12000,
    deskripsi: 'Bubuk matcha murni dengan air dingin yang bersih dan ringan.',
    foto_url: '/assets/menu/clear-matcha.jpg',
    urutan: 3,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222204',
    nama: 'Orange Matcha',
    category_id: CAT_IDS.MATCHA,
    harga: 18000,
    deskripsi: 'Perpaduan jeruk segar dan matcha yang halus.',
    foto_url: '/assets/menu/orange-matcha.jpg',
    urutan: 4,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222205',
    nama: 'Coconut Matcha',
    category_id: CAT_IDS.MATCHA,
    harga: 18000,
    deskripsi: 'Matcha dengan air kelapa segar bernuansa tropis.',
    foto_url: '/assets/menu/coconut-matcha.jpg',
    urutan: 5,
    unggulan: true,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222206',
    nama: 'Cloud Matcha',
    category_id: CAT_IDS.MATCHA,
    harga: 20000,
    deskripsi: 'Matcha ringan dan creamy dengan lapisan foam lembut.',
    foto_url: '/assets/menu/cloud-matcha.jpg',
    urutan: 6,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222207',
    nama: 'Cold Whisk Matchalatte',
    category_id: CAT_IDS.MATCHA,
    harga: 20000,
    deskripsi: 'Matcha latte pekat dan halus dari kocokan dingin.',
    foto_url: '/assets/menu/cold-whisk-matchalatte.jpg',
    urutan: 7,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222208',
    nama: 'Strawberry Matcha',
    category_id: CAT_IDS.MATCHA,
    harga: 20000,
    deskripsi: 'Manis stroberi dan matcha pekat dalam satu gelas.',
    foto_url: '/assets/menu/strawberry-matcha.jpg',
    urutan: 8,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222209',
    nama: 'Chocolate Matcha',
    category_id: CAT_IDS.MATCHA,
    harga: 20000,
    deskripsi: 'Perpaduan harmonis cokelat dan matcha.',
    foto_url: '/assets/menu/chocolate-matcha.jpg',
    urutan: 9,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222210',
    nama: 'Milky Mango Matcha',
    category_id: CAT_IDS.MATCHA,
    harga: 20000,
    deskripsi: 'Susu mangga lembut berpadu dengan matcha creamy.',
    foto_url: '/assets/menu/milky-mango-matcha.jpg',
    urutan: 10,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222211',
    nama: 'Matcha Coffee',
    category_id: CAT_IDS.MATCHA,
    harga: 20000,
    deskripsi: 'Perpaduan matcha creamy dan kopi dalam satu gelas.',
    foto_url: '/assets/menu/matcha-coffee.jpg',
    urutan: 11,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222212',
    nama: 'Blackcurrant Matcha',
    category_id: CAT_IDS.MATCHA,
    harga: 20000,
    deskripsi: 'Asam segar blackcurrant bertemu lembutnya matcha.',
    foto_url: '/assets/menu/blackcurrant-matcha.jpg',
    urutan: 12,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222213',
    nama: 'Matcha Pistachio',
    category_id: CAT_IDS.MATCHA,
    harga: 20000,
    deskripsi: 'Matcha creamy berpadu dengan gurih kacang pistachio.',
    foto_url: '/assets/menu/matcha-pistachio.jpg',
    urutan: 13,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222214',
    nama: 'Butterscotch Matcha',
    category_id: CAT_IDS.MATCHA,
    harga: 22000,
    deskripsi: 'Matcha creamy dengan sirup butterscotch dan remahan renyah.',
    foto_url: '/assets/menu/butterscotch-matcha.jpg',
    urutan: 14,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222215',
    nama: 'Blue Matcha',
    category_id: CAT_IDS.MATCHA,
    harga: 23000,
    deskripsi: 'Bunga telang biru yang unik dengan matcha creamy.',
    foto_url: '/assets/menu/blue-matcha.jpg',
    urutan: 15,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222216',
    nama: 'Black Coffee',
    category_id: CAT_IDS.COFFEE,
    harga: 12000,
    deskripsi: 'Manual brew kopi hitam dingin dari slow bar Deru.',
    foto_url: '/assets/menu/black-coffee.jpg',
    urutan: 16,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222217',
    nama: 'Coffee Latte',
    category_id: CAT_IDS.COFFEE,
    harga: 15000,
    deskripsi: 'Espresso dan susu segar berpadu lembut dan seimbang.',
    foto_url: '/assets/menu/coffee-latte.jpg',
    urutan: 17,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222218',
    nama: 'Signature Kopi Deru',
    category_id: CAT_IDS.COFFEE,
    harga: 17000,
    deskripsi: 'Racikan kopi susu signature dari slow bar Deru.',
    foto_url: '/assets/menu/signature-kopi-deru.jpg',
    urutan: 18,
    unggulan: true,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222219',
    nama: 'Kopi Gula Aren',
    category_id: CAT_IDS.COFFEE,
    harga: 18000,
    deskripsi: 'Espresso, susu segar, dan manis legit gula aren.',
    foto_url: '/assets/menu/kopi-gula-aren.jpg',
    urutan: 19,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222220',
    nama: 'Vanila Latte',
    category_id: CAT_IDS.COFFEE,
    harga: 20000,
    deskripsi: 'Coffee latte lembut dengan aroma vanila yang harum.',
    foto_url: '/assets/menu/vanila-latte.jpg',
    urutan: 20,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222221',
    nama: 'Butterscotch Latte',
    category_id: CAT_IDS.COFFEE,
    harga: 20000,
    deskripsi: 'Kopi susu creamy dengan sirup butterscotch manis gurih.',
    foto_url: '/assets/menu/butterscotch-latte.jpg',
    urutan: 21,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222222',
    nama: 'Kopi Pistachio',
    category_id: CAT_IDS.COFFEE,
    harga: 20000,
    deskripsi: 'Kopi susu creamy dengan sentuhan gurih pistachio.',
    foto_url: '/assets/menu/kopi-pistachio.jpg',
    urutan: 22,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222223',
    nama: 'Authentic Thai Tea',
    category_id: CAT_IDS.NON_COFFEE,
    harga: 15000,
    deskripsi: 'Thai tea lembut dari teh Chatramue Thailand yang seimbang.',
    foto_url: '/assets/menu/authentic-thai-tea.jpg',
    urutan: 23,
  }),
  makeSeedProduct({
    id: '22222222-2222-4222-8222-222222222224',
    nama: 'Susu Pistachio',
    category_id: CAT_IDS.NON_COFFEE,
    harga: 13000,
    deskripsi: 'Susu segar creamy dengan rasa kacang pistachio yang ringan.',
    foto_url: '/assets/menu/susu-pistachio.jpg',
    urutan: 24,
  }),
];

export const DEFAULT_PRODUCTS_PUBLIC: ProductRow[] = DEFAULT_PRODUCTS_SEED.map(
  (entry) => entry.product,
);

export const DEFAULT_READY_PACKAGES: PackageRow[] = [
  {
    id: '44444444-4444-4444-8444-444444444401',
    nama: 'Paket Gathering Hemat 20 Cup',
    deskripsi: 'Kombinasi Signature Matchatime & Signature Kopi Deru siap saji.',
    item: [
      { product_id: '22222222-2222-4222-8222-222222222201', jumlah: 10 },
      { product_id: '22222222-2222-4222-8222-222222222218', jumlah: 10 },
    ],
    harga_paket: 315000,
    aktif: true,
  },
];

export const DEFAULT_BANNERS: BannerRow[] = [];
