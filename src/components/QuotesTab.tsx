import {
  buildAdminQuoteReplyWhatsAppMessage,
  buildWhatsAppUrl,
  calculateAdminInternalQuote,
  formatIndonesianDate,
  formatRupiah,
  formatWitaDateTime,
  hasValidWhatsAppNumber,
  type AdminRole,
  type EventTypeRow,
  type PricingRulesRow,
  type ProductPricingRow,
  type ProductRow,
  type QuoteRow,
  type QuoteStatus,
} from '../shared';
import {
  Calculator,
  Check,
  MessageCircle,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { deleteQuote, updateQuote } from '../services/adminSupabase';

interface QuotesTabProps {
  quotes: QuoteRow[];
  products: ProductRow[];
  pricingMap: Record<string, ProductPricingRow>;
  pricingRules: PricingRulesRow;
  eventTypes: EventTypeRow[];
  role: AdminRole;
  onRefresh: () => Promise<void>;
}

const QUOTE_STATUSES: QuoteStatus[] = ['baru', 'dibalas', 'deal', 'batal'];

const QUOTE_BADGE: Record<QuoteStatus, string> = {
  baru: 'bg-[#F3E9D2] text-[#7A4A2B]',
  dibalas: 'bg-[#4C6B32]/15 text-[#4C6B32]',
  deal: 'bg-[#4C6B32] text-[#FFFDF7]',
  batal: 'bg-[#24301F]/15 text-[#5A6652]',
};

function QuoteCard({
  quote,
  eventTypeName,
  productsPublicMap,
  pricingMap,
  pricingRules,
  role,
  onRefresh,
}: {
  quote: QuoteRow;
  eventTypeName: string;
  productsPublicMap: Record<string, ProductRow>;
  pricingMap: Record<string, ProductPricingRow>;
  pricingRules: PricingRulesRow;
  role: AdminRole;
  onRefresh: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<{
    status?: QuoteStatus;
    hargaFinalText?: string;
    catatanInternal?: string;
  }>({});
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState('');

  const status = draft.status ?? quote.status;
  const hargaFinalText =
    draft.hargaFinalText ??
    (quote.harga_final !== null && quote.harga_final !== undefined
      ? String(quote.harga_final)
      : '');
  const catatanInternal = draft.catatanInternal ?? quote.catatan_internal ?? '';

  const totalCup = useMemo(
    () => quote.item.reduce((sum, i) => sum + (i.jumlah || 0), 0),
    [quote.item],
  );

  const internalCalc = useMemo(
    () =>
      calculateAdminInternalQuote(
        quote.item,
        pricingMap,
        productsPublicMap,
        pricingRules,
      ),
    [quote.item, pricingMap, productsPublicMap, pricingRules],
  );

  const parsedFinalPrice = useMemo(() => {
    const digits = hargaFinalText.replace(/[^0-9]/g, '');
    if (digits.length === 0) return null;
    return Math.min(2_000_000_000, Number(digits));
  }, [hargaFinalText]);

  const hasCustomerWa = hasValidWhatsAppNumber(quote.whatsapp);

  const waReplyUrl = useMemo(() => {
    if (!hasCustomerWa) return '';
    const msg = buildAdminQuoteReplyWhatsAppMessage(
      quote,
      eventTypeName,
      parsedFinalPrice,
    );
    return buildWhatsAppUrl(msg, quote.whatsapp);
  }, [hasCustomerWa, quote, eventTypeName, parsedFinalPrice]);

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      await updateQuote(quote.id, {
        status,
        harga_final: parsedFinalPrice,
        catatan_internal: catatanInternal.trim(),
      });
      setDraft({});
      await onRefresh();
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan penawaran.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (role !== 'owner') return;
    if (!window.confirm(`Hapus permintaan penawaran dari ${quote.nama}?`)) {
      return;
    }
    setSaving(true);
    setError('');
    try {
      await deleteQuote(quote.id);
      await onRefresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menghapus penawaran.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="editorial-card rounded-3xl p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${QUOTE_BADGE[quote.status]}`}
            >
              {quote.status}
            </span>
            <span className="rounded-full bg-[#F6F1E6] px-2.5 py-0.5 text-xs font-semibold text-[#24301F]">
              {eventTypeName}
            </span>
            <span className="tabular-nums text-xs font-semibold text-[#7A4A2B]">
              {totalCup} gelas
            </span>
          </div>

          <h2 className="mt-2 text-base font-bold text-[#24301F]">
            {quote.nama}{' '}
            {quote.whatsapp ? (
              <span className="tabular-nums text-xs font-medium text-[#5A6652]">
                · {quote.whatsapp}
              </span>
            ) : null}
          </h2>

          <p className="text-xs text-[#5A6652]">
            Acara: {formatIndonesianDate(quote.tanggal_acara)} · Masuk:{' '}
            {formatWitaDateTime(quote.created_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="text-left sm:text-right">
            <p className="text-[11px] text-[#5A6652]">Estimasi di web</p>
            <p className="tabular-nums text-sm font-bold text-[#7A4A2B]">
              {formatRupiah(quote.estimasi_min)} –{' '}
              {formatRupiah(quote.estimasi_maks)}
            </p>
            {quote.budget ? (
              <p className="tabular-nums text-[11px] text-[#5A6652]">
                Budget: {formatRupiah(quote.budget)}
              </p>
            ) : null}
          </div>

          {role === 'owner' ? (
            <button
              type="button"
              disabled={saving}
              onClick={handleDelete}
              aria-label={`Hapus penawaran ${quote.nama}`}
              className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#7A4A2B]/25 text-[#7A4A2B] hover:bg-[#7A4A2B] hover:text-[#FFFDF7] disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-3 rounded-2xl bg-[#F6F1E6] p-3 text-xs text-[#24301F]">
        <p className="font-semibold">Varian dipilih:</p>
        <p className="mt-1 leading-relaxed text-[#5A6652]">
          {quote.item
            .map((i) => (i.jumlah > 0 ? `${i.nama} (${i.jumlah}×)` : i.nama))
            .join(', ') || '-'}
        </p>
        {quote.catatan ? (
          <p className="mt-1.5 text-[#24301F]">
            <strong>Catatan pelanggan:</strong> {quote.catatan}
          </p>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#4C6B32]/20 bg-[#4C6B32]/8 px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-[#24301F]">
          <Calculator className="h-4 w-4 text-[#4C6B32]" aria-hidden="true" />
          <span>
            Hitungan dasar internal ({internalCalc.discountPercent}% diskon):{' '}
            <strong className="tabular-nums text-[#4C6B32]">
              {formatRupiah(internalCalc.totalInternal)}
            </strong>
          </span>
        </div>
        <button
          type="button"
          onClick={() =>
            setDraft((prev) => ({
              ...prev,
              hargaFinalText: String(internalCalc.totalInternal),
            }))
          }
          className="btn-press rounded-full bg-[#FFFDF7] px-3 py-1 text-[11px] font-semibold text-[#4C6B32] shadow-2xs hover:bg-[#F3E9D2]"
        >
          Pakai angka ini
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="block text-[11px] font-semibold text-[#5A6652]">
            Status penawaran
          </label>
          <select
            value={status}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                status: e.target.value as QuoteStatus,
              }))
            }
            className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-2 text-xs font-semibold capitalize text-[#24301F] focus:border-[#4C6B32] focus:outline-none"
          >
            {QUOTE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#5A6652]">
            Harga penawaran final (Rp){' '}
            {parsedFinalPrice !== null ? (
              <span className="tabular-nums text-[#4C6B32]">
                · {formatRupiah(parsedFinalPrice)}
              </span>
            ) : null}
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={hargaFinalText}
            onChange={(e) => {
              const digits = e.target.value.replace(/[^0-9]/g, '');
              setDraft((prev) => ({
                ...prev,
                hargaFinalText: digits
                  ? String(Math.min(2_000_000_000, Number(digits)))
                  : '',
              }));
            }}
            placeholder="Contoh: 1750000"
            className="tabular-nums mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-2 text-xs font-semibold text-[#24301F] focus:border-[#4C6B32] focus:bg-[#FFFDF7] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#5A6652]">
            Catatan internal admin
          </label>
          <input
            type="text"
            value={catatanInternal}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                catatanInternal: e.target.value,
              }))
            }
            placeholder="Contoh: Sudah DP 50%"
            className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-2 text-xs text-[#24301F] focus:border-[#4C6B32] focus:bg-[#FFFDF7] focus:outline-none"
          />
        </div>
      </div>

      {error ? (
        <p className="mt-2 text-xs font-semibold text-[#7A4A2B]">{error}</p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="btn-press inline-flex items-center gap-1.5 rounded-full bg-[#4C6B32] px-4 py-2 text-xs font-semibold text-[#FFFDF7] hover:bg-[#3D5727] disabled:opacity-60"
        >
          {savedNotice ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tersimpan</span>
            </>
          ) : (
            <>
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Menyimpan...' : 'Simpan perubahan'}</span>
            </>
          )}
        </button>

        {hasCustomerWa ? (
          <a
            href={waReplyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-press inline-flex items-center gap-1.5 rounded-full border border-[#4C6B32]/30 bg-[#FFFDF7] px-4 py-2 text-xs font-semibold text-[#4C6B32] hover:bg-[#F3E9D2]"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Balas via WhatsApp</span>
          </a>
        ) : (
          <span className="rounded-full border border-[#24301F]/12 bg-[#F6F1E6] px-3.5 py-2 text-[11px] font-medium text-[#5A6652]">
            Nomor WA pelanggan belum diisi
          </span>
        )}
      </div>
    </article>
  );
}

export function QuotesTab({
  quotes,
  products,
  pricingMap,
  pricingRules,
  eventTypes,
  role,
  onRefresh,
}: QuotesTabProps) {
  const [statusFilter, setStatusFilter] = useState<QuoteStatus | 'semua'>(
    'semua',
  );
  const [queryText, setQueryText] = useState('');

  const productsPublicMap = useMemo(() => {
    const map: Record<string, ProductRow> = {};
    for (const p of products) map[p.id] = p;
    return map;
  }, [products]);

  const eventMap = useMemo(
    () => Object.fromEntries(eventTypes.map((e) => [e.id, e.nama])),
    [eventTypes],
  );

  const filteredQuotes = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return quotes.filter((quote) => {
      if (statusFilter !== 'semua' && quote.status !== statusFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${quote.id} ${quote.nama} ${quote.whatsapp} ${quote.catatan} ${quote.catatan_internal}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [quotes, statusFilter, queryText]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#24301F] sm:text-2xl">
          Permintaan Penawaran Paket ({quotes.length})
        </h1>
        <p className="text-xs text-[#5A6652] sm:text-sm">
          Permintaan dari kalkulator paket acara web utama masuk secara
          real-time lewat Supabase.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(['semua', ...QUOTE_STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`btn-press rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${
                statusFilter === st
                  ? 'bg-[#4C6B32] text-[#FFFDF7]'
                  : 'border border-[#24301F]/15 bg-[#FFFDF7] text-[#24301F]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#5A6652]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Cari nama atau nomor WA..."
            className="w-full rounded-full border border-[#24301F]/15 bg-[#FFFDF7] py-2 ps-10 pe-4 text-xs text-[#24301F] focus:border-[#4C6B32] focus:outline-none"
          />
        </div>
      </div>

      {filteredQuotes.length === 0 ? (
        <div className="editorial-card rounded-3xl border-dashed p-8 text-center">
          <p className="text-sm font-bold text-[#24301F]">
            Belum ada permintaan penawaran di status ini
          </p>
          <p className="mt-1 text-xs text-[#5A6652]">
            Pelanggan yang mengisi kalkulator paket acara di web utama akan
            muncul otomatis di sini.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredQuotes.map((quote) => (
            <QuoteCard
              key={quote.id}
              quote={quote}
              eventTypeName={
                (quote.event_type_id && eventMap[quote.event_type_id]) ||
                'Acara khusus'
              }
              productsPublicMap={productsPublicMap}
              pricingMap={pricingMap}
              pricingRules={pricingRules}
              role={role}
              onRefresh={onRefresh}
            />
          ))}
        </div>
      )}
    </div>
  );
}
