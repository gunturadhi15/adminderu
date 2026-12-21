import {
  ASSETS_PATHS,
  DEFAULT_PRICING_RULES,
  DEFAULT_STORE_SETTINGS,
  type AdminRow,
  type BannerRow,
  type CategoryRow,
  type EventTypeRow,
  type OrderRow,
  type PackageRow,
  type PricingRulesRow,
  type ProductPricingRow,
  type ProductRow,
  type QuoteRow,
  type StoreSettingsRow,
} from './shared';
import {
  FileText,
  LayoutDashboard,
  LogOut,
  Package,
  Percent,
  Settings,
  ShoppingBag,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DashboardTab } from './components/DashboardTab';
import { LoginView } from './components/LoginView';
import { OrdersTab } from './components/OrdersTab';
import { PricingPackagesTab } from './components/PricingPackagesTab';
import { ProductsTab } from './components/ProductsTab';
import { QuotesTab } from './components/QuotesTab';
import { SettingsTab } from './components/SettingsTab';
import {
  fetchAllAdminData,
  fetchOrdersList,
  fetchQuotesList,
  signOutAdmin,
  subscribeAdminSession,
  subscribeOrdersAndQuotesRealtime,
} from './services/adminSupabase';
import { playNewOrderChime } from './utils/soundAlert';

type AdminNavTab =
  | 'dashboard'
  | 'orders'
  | 'quotes'
  | 'products'
  | 'pricing'
  | 'settings';

export default function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [adminUser, setAdminUser] = useState<AdminRow | null>(null);
  const [authError, setAuthError] = useState('');
  const [dataError, setDataError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminNavTab>('dashboard');
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [pricingMap, setPricingMap] = useState<Record<string, ProductPricingRow>>(
    {},
  );
  const [eventTypes, setEventTypes] = useState<EventTypeRow[]>([]);
  const [pricingRules, setPricingRules] = useState<PricingRulesRow>(
    DEFAULT_PRICING_RULES,
  );
  const [packages, setPackages] = useState<PackageRow[]>([]);
  const [quotes, setQuotes] = useState<QuoteRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettingsRow>(
    DEFAULT_STORE_SETTINGS,
  );
  const [banners, setBanners] = useState<BannerRow[]>([]);
  const [admins, setAdmins] = useState<AdminRow[]>([]);

  const soundEnabledRef = useRef(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const applySnapshot = useCallback(
    (snap: Awaited<ReturnType<typeof fetchAllAdminData>>) => {
      setCategories(snap.categories);
      setProducts(snap.products);
      setPricingMap(snap.pricingMap);
      setEventTypes(snap.eventTypes);
      setPricingRules(snap.pricingRules);
      setPackages(snap.packages);
      setQuotes(snap.quotes);
      setOrders(snap.orders);
      setStoreSettings(snap.storeSettings);
      setBanners(snap.banners);
      setAdmins(snap.admins);
      setDataError('');
    },
    [],
  );

  const refreshAll = useCallback(async () => {
    try {
      const snap = await fetchAllAdminData();
      applySnapshot(snap);
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Gagal memuat ulang data admin.',
      );
      throw err;
    }
  }, [applySnapshot]);

  useEffect(() => {
    return subscribeAdminSession(({ loading, admin, error }) => {
      setAuthLoading(loading);
      setAdminUser(admin);
      setAuthError(error);
    });
  }, []);

  const adminUserId = adminUser?.user_id;

  useEffect(() => {
    if (!adminUserId) return;

    let cancelled = false;
    void fetchAllAdminData()
      .then((snap) => {
        if (cancelled) return;
        applySnapshot(snap);
      })
      .catch((err) => {
        if (cancelled) return;
        setDataError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat data dari Supabase.',
        );
      });

    const unsubscribeRealtime = subscribeOrdersAndQuotesRealtime({
      onOrdersChange: async () => {
        const list = await fetchOrdersList();
        if (!cancelled) setOrders(list);
      },
      onQuotesChange: async () => {
        const list = await fetchQuotesList();
        if (!cancelled) setQuotes(list);
      },
      onNewOrderInsert: () => {
        if (soundEnabledRef.current) {
          playNewOrderChime();
        }
      },
    });

    function handleVisibilityChange() {
      if (document.visibilityState !== 'visible' || cancelled) return;
      void Promise.all([fetchOrdersList(), fetchQuotesList()])
        .then(([nextOrders, nextQuotes]) => {
          if (cancelled) return;
          setOrders(nextOrders);
          setQuotes(nextQuotes);
        })
        .catch(() => undefined);
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      unsubscribeRealtime();
    };
  }, [adminUserId, applySnapshot]);

  const newOrdersBadge = useMemo(
    () => orders.filter((o) => o.status === 'baru').length,
    [orders],
  );
  const newQuotesBadge = useMemo(
    () => quotes.filter((q) => q.status === 'baru').length,
    [quotes],
  );

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#1F2B18] text-sm font-semibold text-[#F3E9D2]">
        Memeriksa sesi admin...
      </div>
    );
  }

  if (!adminUser) {
    return <LoginView externalError={authError} />;
  }

  const navItems: {
    id: AdminNavTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'Pesanan', icon: ShoppingBag, badge: newOrdersBadge },
    { id: 'quotes', label: 'Penawaran', icon: FileText, badge: newQuotesBadge },
    { id: 'products', label: 'Produk', icon: Package },
    { id: 'pricing', label: 'Paket & Harga', icon: Percent },
    { id: 'settings', label: 'Pengaturan', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F6F1E6] pb-20 text-[#24301F] lg:pb-10">
      <header className="sticky top-0 z-40 border-b border-[#F3E9D2]/15 bg-[#1F2B18] text-[#F3E9D2]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={ASSETS_PATHS.logo}
              alt="Logo Deru"
              className="h-8 w-8 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#FFFDF7]">
                Deru Admin
              </p>
              <p className="truncate text-[11px] text-[#F3E9D2]/75">
                {adminUser.nama} ·{' '}
                <span className="uppercase">{adminUser.peran}</span>
              </p>
            </div>
          </div>

          <nav
            aria-label="Navigasi admin desktop"
            className="hidden items-center gap-1 lg:flex"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#4C6B32] text-[#FFFDF7]'
                      : 'text-[#F3E9D2]/80 hover:bg-[#F3E9D2]/10 hover:text-[#FFFDF7]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.badge && item.badge > 0 ? (
                    <span className="tabular-nums rounded-full bg-[#F3E9D2] px-1.5 py-0.5 text-[10px] font-bold text-[#7A4A2B]">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => signOutAdmin()}
            className="btn-press inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#7A4A2B] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF7] hover:opacity-90"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {dataError ? (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#7A4A2B]/30 bg-[#F3E9D2] px-4 py-3 text-xs font-semibold text-[#7A4A2B]"
          >
            <span>{dataError}</span>
            <button
              type="button"
              onClick={() => void refreshAll().catch(() => undefined)}
              className="btn-press rounded-full bg-[#7A4A2B] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF7]"
            >
              Muat ulang
            </button>
          </div>
        ) : null}

        {activeTab === 'dashboard' ? (
          <DashboardTab
            orders={orders}
            quotes={quotes}
            products={products}
            eventTypes={eventTypes}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        ) : null}

        {activeTab === 'orders' ? (
          <OrdersTab
            orders={orders}
            products={products}
            role={adminUser.peran}
            actorName={adminUser.nama}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((prev) => !prev)}
            onRefresh={async () => setOrders(await fetchOrdersList())}
          />
        ) : null}

        {activeTab === 'quotes' ? (
          <QuotesTab
            quotes={quotes}
            products={products}
            pricingMap={pricingMap}
            pricingRules={pricingRules}
            eventTypes={eventTypes}
            role={adminUser.peran}
            onRefresh={async () => setQuotes(await fetchQuotesList())}
          />
        ) : null}

        {activeTab === 'products' ? (
          <ProductsTab
            products={products}
            pricingMap={pricingMap}
            categories={categories}
            banners={banners}
            role={adminUser.peran}
            onRefresh={refreshAll}
          />
        ) : null}

        {activeTab === 'pricing' ? (
          <PricingPackagesTab
            pricingRules={pricingRules}
            eventTypes={eventTypes}
            packages={packages}
            products={products}
            role={adminUser.peran}
            onRefresh={refreshAll}
          />
        ) : null}

        {activeTab === 'settings' ? (
          <SettingsTab
            storeSettings={storeSettings}
            admins={admins}
            currentAdmin={adminUser}
            onRefresh={refreshAll}
          />
        ) : null}
      </main>

      <nav
        aria-label="Navigasi admin ponsel"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#24301F]/12 bg-[#FFFDF7]/95 backdrop-blur-md lg:hidden"
      >
        <div className="grid grid-cols-6">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
                  active ? 'text-[#4C6B32]' : 'text-[#5A6652]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="max-w-full truncate px-0.5">
                  {item.label === 'Paket & Harga' ? 'Paket' : item.label}
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="tabular-nums absolute top-1 right-2 rounded-full bg-[#7A4A2B] px-1 text-[9px] font-bold text-[#FFFDF7]">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
