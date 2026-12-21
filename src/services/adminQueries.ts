import type {
  AdminRow,
  BannerRow,
  CategoryRow,
  EventTypeRow,
  OrderRow,
  PackageRow,
  PricingRulesRow,
  ProductPricingRow,
  ProductRow,
  QuoteRow,
  StoreSettingsRow,
} from '../shared';
import {
  normalizeAdmin,
  normalizeBanner,
  normalizeCategory,
  normalizeEventType,
  normalizeOrder,
  normalizePackage,
  normalizePricingRules,
  normalizeProduct,
  normalizeQuote,
  normalizeStoreSettings,
  requireSupabase,
} from './adminClient';

export interface AdminInitialSnapshot {
  categories: CategoryRow[];
  products: ProductRow[];
  pricingMap: Record<string, ProductPricingRow>;
  eventTypes: EventTypeRow[];
  pricingRules: PricingRulesRow;
  packages: PackageRow[];
  quotes: QuoteRow[];
  orders: OrderRow[];
  storeSettings: StoreSettingsRow;
  banners: BannerRow[];
  admins: AdminRow[];
}

export async function fetchAllAdminData(): Promise<AdminInitialSnapshot> {
  const supabase = requireSupabase();

  const [
    catRes,
    prodRes,
    pricingRes,
    evRes,
    rulesRes,
    pkgRes,
    quotesRes,
    ordersRes,
    storeRes,
    bannersRes,
    adminsRes,
  ] = await Promise.all([
    supabase.from('categories').select('*').order('urutan', { ascending: true }),
    supabase.from('products').select('*').order('urutan', { ascending: true }),
    supabase.from('product_pricing').select('*'),
    supabase.from('event_types').select('*').order('nama', { ascending: true }),
    supabase.from('pricing_rules').select('*').eq('id', 1).maybeSingle(),
    supabase.from('packages').select('*').order('created_at', { ascending: true }),
    supabase.from('quotes').select('*').order('created_at', { ascending: false }),
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
    supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
    supabase.from('banners').select('*').order('urutan', { ascending: true }),
    supabase.from('admins').select('*').order('nama', { ascending: true }),
  ]);

  const firstError =
    catRes.error ||
    prodRes.error ||
    pricingRes.error ||
    evRes.error ||
    rulesRes.error ||
    pkgRes.error ||
    quotesRes.error ||
    ordersRes.error ||
    storeRes.error ||
    bannersRes.error ||
    adminsRes.error;

  if (firstError) {
    throw new Error(`Gagal memuat data admin: ${firstError.message}`);
  }

  const pricingMap: Record<string, ProductPricingRow> = {};
  for (const row of pricingRes.data ?? []) {
    pricingMap[row.product_id] = {
      product_id: row.product_id,
      harga_dasar: Number(row.harga_dasar ?? 0),
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  return {
    categories: (catRes.data ?? []).map((c) =>
      normalizeCategory(c as unknown as Record<string, unknown>),
    ),
    products: (prodRes.data ?? []).map((p) =>
      normalizeProduct(p as unknown as Record<string, unknown>),
    ),
    pricingMap,
    eventTypes: (evRes.data ?? []).map((e) =>
      normalizeEventType(e as unknown as Record<string, unknown>),
    ),
    pricingRules: normalizePricingRules(
      rulesRes.data as unknown as Record<string, unknown> | null,
    ),
    packages: (pkgRes.data ?? []).map((pkg) =>
      normalizePackage(pkg as unknown as Record<string, unknown>),
    ),
    quotes: (quotesRes.data ?? []).map((q) =>
      normalizeQuote(q as unknown as Record<string, unknown>),
    ),
    orders: (ordersRes.data ?? []).map((o) =>
      normalizeOrder(o as unknown as Record<string, unknown>),
    ),
    storeSettings: normalizeStoreSettings(
      storeRes.data as unknown as Record<string, unknown> | null,
    ),
    banners: (bannersRes.data ?? []).map((b) =>
      normalizeBanner(b as unknown as Record<string, unknown>),
    ),
    admins: (adminsRes.data ?? []).map((a) =>
      normalizeAdmin(a as unknown as Record<string, unknown>),
    ),
  };
}

export function subscribeOrdersAndQuotesRealtime(callbacks: {
  onOrdersChange: () => Promise<void>;
  onQuotesChange: () => Promise<void>;
  onNewOrderInsert: () => void;
}): () => void {
  const supabase = requireSupabase();

  const channel = supabase
    .channel('deru-admin-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'orders' },
      (payload) => {
        if (payload.eventType === 'INSERT') {
          callbacks.onNewOrderInsert();
        }
        void callbacks.onOrdersChange().catch(() => undefined);
      },
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'quotes' },
      () => {
        void callbacks.onQuotesChange().catch(() => undefined);
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

export async function fetchOrdersList(): Promise<OrderRow[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    throw new Error(`Gagal memuat daftar pesanan: ${error.message}`);
  }
  return (data ?? []).map((o) =>
    normalizeOrder(o as unknown as Record<string, unknown>),
  );
}

export async function fetchQuotesList(): Promise<QuoteRow[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('quotes')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    throw new Error(`Gagal memuat daftar penawaran: ${error.message}`);
  }
  return (data ?? []).map((q) =>
    normalizeQuote(q as unknown as Record<string, unknown>),
  );
}
