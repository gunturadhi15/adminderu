import {
  formatRupiah,
  formatWitaDateTime,
  getWitaDateKey,
  type EventTypeRow,
  type OrderRow,
  type ProductRow,
  type QuoteRow,
} from '../shared';
import { ArrowRight, Banknote, Coffee, FileText, ShoppingBag } from 'lucide-react';
import { useState } from 'react';

interface DashboardTabProps {
  orders: OrderRow[];
  quotes: QuoteRow[];
  products: ProductRow[];
  eventTypes: EventTypeRow[];
  onNavigateTab: (tab: 'orders' | 'quotes' | 'products') => void;
}

export function DashboardTab({
  orders,
  quotes,
  products,
  eventTypes,
  onNavigateTab,
}: DashboardTabProps) {
  const [todayWita] = useState(() => getWitaDateKey());

  const eventMap = Object.fromEntries(eventTypes.map((e) => [e.id, e.nama]));

  const todayOrders = orders.filter(
    (o) => getWitaDateKey(o.created_at) === todayWita,
  );
  const newOrdersTodayCount = todayOrders.filter(
    (o) => o.status === 'baru',
  ).length;
  const pendingVerifyCount = orders.filter(
    (o) => o.status_bayar === 'menunggu_verifikasi' && o.status !== 'dibatalkan',
  ).length;
  const todayPaidRevenue = todayOrders
    .filter((o) => o.status_bayar === 'lunas' && o.status !== 'dibatalkan')
    .reduce((sum, o) => sum + o.total, 0);
  const openQuotesCount = quotes.filter((q) => q.status === 'baru').length;
  const activeProductsCount = products.filter(
    (p) => p.tersedia && p.tampil,
  ).length;

  const latestOrders = orders.slice(0, 5);
  const latestQuotes = quotes.slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#24301F] sm:text-2xl">
          Ringkasan Hari Ini
        </h1>
        <p className="text-xs text-[#5A6652] sm:text-sm">
          Data di bawah diperbarui otomatis lewat Supabase Realtime.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="editorial-card editorial-card-hover rounded-3xl p-5 text-left"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5A6652]">
              Pesanan baru hari ini
            </span>
            <ShoppingBag className="h-4 w-4 text-[#4C6B32]" aria-hidden="true" />
          </div>
          <p className="tabular-nums mt-2 text-3xl font-extrabold text-[#24301F]">
            {newOrdersTodayCount}
          </p>
          <p className="mt-1 text-xs text-[#5A6652]">
            {pendingVerifyCount > 0
              ? `${pendingVerifyCount} menunggu verifikasi bayar`
              : `Total masuk hari ini: ${todayOrders.length} pesanan`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="editorial-card editorial-card-hover rounded-3xl p-5 text-left"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5A6652]">
              Omzet lunas hari ini
            </span>
            <Banknote className="h-4 w-4 text-[#4C6B32]" aria-hidden="true" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-[#4C6B32] sm:text-3xl">
            {formatRupiah(todayPaidRevenue)}
          </p>
          <p className="mt-1 text-xs text-[#5A6652]">
            Dari {todayOrders.length} total pesanan hari ini
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('quotes')}
          className="editorial-card editorial-card-hover rounded-3xl p-5 text-left"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5A6652]">
              Penawaran belum dibalas
            </span>
            <FileText className="h-4 w-4 text-[#7A4A2B]" aria-hidden="true" />
          </div>
          <p className="tabular-nums mt-2 text-3xl font-extrabold text-[#7A4A2B]">
            {openQuotesCount}
          </p>
          <p className="mt-1 text-xs text-[#5A6652]">
            Total permintaan paket: {quotes.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('products')}
          className="editorial-card editorial-card-hover rounded-3xl p-5 text-left"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5A6652]">
              Produk aktif tampil
            </span>
            <Coffee className="h-4 w-4 text-[#4C6B32]" aria-hidden="true" />
          </div>
          <p className="tabular-nums mt-2 text-3xl font-extrabold text-[#24301F]">
            {activeProductsCount}
          </p>
          <p className="mt-1 text-xs text-[#5A6652]">
            Dari total {products.length} varian menu
          </p>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="editorial-card rounded-3xl p-5">
          <div className="flex items-center justify-between border-b border-[#24301F]/10 pb-3">
            <h2 className="text-sm font-bold text-[#24301F]">
              5 Pesanan Terbaru
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4C6B32] hover:underline"
            >
              <span>Kelola semua</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {latestOrders.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#5A6652]">
              Belum ada pesanan masuk.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#24301F]/10">
              {latestOrders.map((order) => (
                <li
                  key={order.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#24301F]">
                      {order.nama}
                    </p>
                    <p className="text-xs text-[#5A6652]">
                      {formatWitaDateTime(order.created_at)} · {order.metode}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="tabular-nums text-sm font-bold text-[#7A4A2B]">
                      {formatRupiah(order.total)}
                    </p>
                    <span className="inline-block rounded-full bg-[#F3E9D2] px-2 py-0.5 text-[11px] font-semibold capitalize text-[#24301F]">
                      {order.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="editorial-card rounded-3xl p-5">
          <div className="flex items-center justify-between border-b border-[#24301F]/10 pb-3">
            <h2 className="text-sm font-bold text-[#24301F]">
              5 Permintaan Penawaran Terbaru
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('quotes')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4C6B32] hover:underline"
            >
              <span>Kelola semua</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {latestQuotes.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#5A6652]">
              Belum ada permintaan penawaran paket acara.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#24301F]/10">
              {latestQuotes.map((quote) => {
                const totalCup = quote.item.reduce(
                  (s, i) => s + (i.jumlah || 0),
                  0,
                );
                return (
                  <li
                    key={quote.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#24301F]">
                        {quote.nama} · {totalCup} gelas
                      </p>
                      <p className="truncate text-xs text-[#5A6652]">
                        {(quote.event_type_id && eventMap[quote.event_type_id]) ||
                          'Acara'}{' '}
                        · {quote.tanggal_acara || 'Tanggal belum diisi'}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="tabular-nums text-xs font-bold text-[#7A4A2B]">
                        {formatRupiah(quote.estimasi_min)} –{' '}
                        {formatRupiah(quote.estimasi_maks)}
                      </p>
                      <span className="inline-block rounded-full bg-[#F3E9D2] px-2 py-0.5 text-[11px] font-semibold capitalize text-[#24301F]">
                        {quote.status}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
