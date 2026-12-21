import { formatRupiah } from './formatters';
import type {
  AdditionalFee,
  AdminInternalQuoteItem,
  AdminInternalQuoteResult,
  BudgetStatus,
  DiscountTier,
  EventCalculatorInput,
  EventTypeRow,
  PricingRulesRow,
  ProductPricingRow,
  ProductRow,
  ProductSizeOption,
  PublicQuoteResult,
  QuoteItemEntry,
} from './types';

/**
 * Menghitung harga satuan produk berdasarkan opsi ukuran (selaras dengan RPC create_order).
 */
export function resolveOrderUnitPrice(
  product: Pick<ProductRow, 'harga_min' | 'ukuran'>,
  ukuranLabel?: string,
): { unitPrice: number; normalizedSizeLabel?: string } {
  const cleanLabel = ukuranLabel?.trim();
  if (!cleanLabel || !Array.isArray(product.ukuran)) {
    return { unitPrice: Math.max(0, product.harga_min) };
  }
  const matched = product.ukuran.find(
    (u: ProductSizeOption) =>
      u.label.trim().toLowerCase() === cleanLabel.toLowerCase(),
  );
  if (!matched) {
    return { unitPrice: Math.max(0, product.harga_min) };
  }
  return {
    unitPrice: Math.max(0, product.harga_min + (matched.selisih_harga || 0)),
    normalizedSizeLabel: matched.label,
  };
}

/**
 * Membagi total gelas secara merata ke seluruh varian terpilih agar jumlah total tepat sama.
 */
export function distributeCupQuantities(
  totalCups: number,
  variants: Pick<ProductRow, 'id' | 'nama'>[],
): QuoteItemEntry[] {
  if (variants.length === 0) return [];
  const safeTotal = Math.max(variants.length, Math.floor(totalCups || 0));
  const baseQty = Math.floor(safeTotal / variants.length);
  const remainder = safeTotal % variants.length;

  return variants.map((variant, idx) => ({
    product_id: variant.id,
    nama: variant.nama,
    jumlah: baseQty + (idx < remainder ? 1 : 0),
  }));
}

export interface OverBudgetHintResult {
  affordableQty: number;
  cheaperOutside: ProductRow | undefined;
}

/**
 * Menghitung saran jumlah gelas terjangkau & alternatif varian lebih hemat (dipakai ID & i18n).
 */
export function calculateOverBudgetHints(params: {
  budget: number;
  safeQty: number;
  minUnitPrice: number;
  discountPercent: number;
  additionalFeesTotal: number;
  biayaTambahan: AdditionalFee[];
  allProducts: ProductRow[];
  selectedVariantIds: string[];
}): OverBudgetHintResult {
  const multiplier = 1 - params.discountPercent / 100;
  const discountedMinPrice = params.minUnitPrice * multiplier;
  const fixedFees = calculateAdditionalFeesTotal(0, params.biayaTambahan);
  const perCupFee =
    params.safeQty > 0
      ? (params.additionalFeesTotal - fixedFees) / params.safeQty
      : 0;
  const perCupEffective = discountedMinPrice + perCupFee;
  const affordableQty =
    perCupEffective > 0
      ? Math.floor(Math.max(0, params.budget - fixedFees) / perCupEffective)
      : 0;

  const cheaperOutside = params.allProducts
    .filter(
      (p) =>
        p.tampil &&
        p.tersedia &&
        Math.min(p.harga_min, p.harga_maks) < params.minUnitPrice &&
        !params.selectedVariantIds.includes(p.id),
    )
    .sort(
      (a, b) =>
        Math.min(a.harga_min, a.harga_maks) -
        Math.min(b.harga_min, b.harga_maks),
    )[0];

  return { affordableQty, cheaperOutside };
}

export function roundByUnit(amount: number, pembulatan: number): number {
  const safe = Math.max(0, amount);
  const step = Number.isFinite(pembulatan) && pembulatan > 1 ? pembulatan : 1;
  return Math.round(safe / step) * step;
}

export function resolveDiscountPercent(
  jumlahCup: number,
  tiers: DiscountTier[],
): number {
  let bestPercent = 0;
  let bestMinCup = -1;
  for (const tier of tiers) {
    if (
      jumlahCup >= tier.min_cup &&
      tier.min_cup > bestMinCup &&
      Number.isFinite(tier.persen)
    ) {
      bestMinCup = tier.min_cup;
      bestPercent = Math.max(0, Math.min(90, tier.persen));
    }
  }
  return bestPercent;
}

export function calculateAdditionalFeesTotal(
  jumlahCup: number,
  fees: AdditionalFee[],
): number {
  let total = 0;
  for (const fee of fees) {
    if (!Number.isFinite(fee.nominal) || fee.nominal <= 0) continue;
    total += fee.jenis === 'per_cup' ? fee.nominal * jumlahCup : fee.nominal;
  }
  return Math.round(total);
}

export function calculatePublicEventQuote(
  input: EventCalculatorInput,
  allProducts: ProductRow[],
  eventTypes: EventTypeRow[],
  pricingRules: PricingRulesRow,
): PublicQuoteResult {
  const safeQty = Math.max(0, Math.floor(input.jumlah_cup || 0));
  const selectedEvent = eventTypes.find((e) => e.id === input.event_type_id);
  const minCup = Math.max(1, selectedEvent?.min_cup ?? 20);
  const belowMinimum = safeQty < minCup;

  const selectedVariants = allProducts.filter(
    (p) =>
      p.tampil &&
      p.tersedia &&
      input.selected_variant_ids.includes(p.id),
  );
  const hasSelectedVariants = selectedVariants.length > 0;

  const discountPercent = resolveDiscountPercent(
    safeQty,
    pricingRules.diskon_bertingkat,
  );
  const discountApplied = discountPercent > 0;
  const additionalFeesTotal = calculateAdditionalFeesTotal(
    safeQty,
    pricingRules.biaya_tambahan,
  );

  if (!hasSelectedVariants) {
    return {
      belowMinimum,
      minCup,
      hasSelectedVariants: false,
      discountApplied,
      discountPercent,
      minUnitPrice: 0,
      maxUnitPrice: 0,
      additionalFeesTotal,
      lowerBound: 0,
      upperBound: 0,
      isSinglePrice: true,
      rangeDisplay: 'Belum dihitung',
      budgetStatus: 'no_budget',
      budgetLabel: 'Pilih minimal satu varian',
      budgetAdvice:
        'Centang minimal satu varian minuman di atas untuk melihat kisaran harga.',
    };
  }

  let minUnitPrice = Math.min(
    selectedVariants[0].harga_min,
    selectedVariants[0].harga_maks,
  );
  let maxUnitPrice = Math.max(
    selectedVariants[0].harga_min,
    selectedVariants[0].harga_maks,
  );

  for (const variant of selectedVariants) {
    const low = Math.min(variant.harga_min, variant.harga_maks);
    const high = Math.max(variant.harga_min, variant.harga_maks);
    if (low < minUnitPrice) minUnitPrice = low;
    if (high > maxUnitPrice) maxUnitPrice = high;
  }

  const multiplier = 1 - discountPercent / 100;
  const rawLower = safeQty * minUnitPrice * multiplier + additionalFeesTotal;
  const rawUpper = safeQty * maxUnitPrice * multiplier + additionalFeesTotal;

  const lowerBound = roundByUnit(rawLower, pricingRules.pembulatan);
  const upperBound = roundByUnit(rawUpper, pricingRules.pembulatan);
  const isSinglePrice = lowerBound === upperBound;
  const rangeDisplay = isSinglePrice
    ? `Sekitar ${formatRupiah(lowerBound)}`
    : `${formatRupiah(lowerBound)} – ${formatRupiah(upperBound)}`;

  if (belowMinimum) {
    return {
      belowMinimum: true,
      minCup,
      hasSelectedVariants: true,
      discountApplied,
      discountPercent,
      minUnitPrice,
      maxUnitPrice,
      additionalFeesTotal,
      lowerBound,
      upperBound,
      isSinglePrice,
      rangeDisplay,
      budgetStatus: 'no_budget',
      budgetLabel: `Minimal ${minCup} gelas`,
      budgetAdvice: `Tambahkan jumlah hingga minimal ${minCup} gelas untuk pemesanan paket acara.`,
    };
  }

  const budget =
    input.budget !== null && Number.isFinite(input.budget) && input.budget > 0
      ? input.budget
      : null;

  let budgetStatus: BudgetStatus = 'no_budget';
  let budgetLabel = '';
  let budgetAdvice = '';

  if (budget !== null) {
    if (budget >= upperBound) {
      budgetStatus = 'within_budget';
      budgetLabel = 'Masuk budget';
      const remaining = budget - upperBound;
      budgetAdvice =
        remaining > 0
          ? `Budget mencukupi semua pilihan varian, masih tersisa sekitar ${formatRupiah(remaining)}.`
          : 'Budget pas dengan batas atas pilihan varian saat ini.';
    } else if (budget >= lowerBound) {
      budgetStatus = 'adjustable';
      budgetLabel = 'Bisa disesuaikan';
      const cheaperNames = selectedVariants
        .filter((v) => Math.min(v.harga_min, v.harga_maks) === minUnitPrice)
        .map((v) => v.nama)
        .slice(0, 2)
        .join(', ');
      budgetAdvice = `Pilih porsi lebih banyak ke varian lebih murah (${cheaperNames} · ${formatRupiah(minUnitPrice)}) agar total tetap di dalam budget.`;
    } else {
      budgetStatus = 'over_budget';
      budgetLabel = 'Melebihi budget';
      const { affordableQty, cheaperOutside } = calculateOverBudgetHints({
        budget,
        safeQty,
        minUnitPrice,
        discountPercent,
        additionalFeesTotal,
        biayaTambahan: pricingRules.biaya_tambahan,
        allProducts,
        selectedVariantIds: input.selected_variant_ids,
      });

      const suggestions: string[] = [];
      if (affordableQty >= minCup) {
        suggestions.push(
          `kurangi jumlah menjadi sekitar ${affordableQty} gelas`,
        );
      } else {
        suggestions.push('kurangi jumlah gelas atau sesuaikan budget');
      }
      if (cheaperOutside) {
        suggestions.push(
          `ganti ke varian lebih hemat seperti ${cheaperOutside.nama} (${formatRupiah(Math.min(cheaperOutside.harga_min, cheaperOutside.harga_maks))})`,
        );
      } else {
        suggestions.push('pilih varian dengan harga lebih terjangkau');
      }
      budgetAdvice = `Saran: ${suggestions.join(', atau ')}.`;
    }
  }

  return {
    belowMinimum: false,
    minCup,
    hasSelectedVariants: true,
    discountApplied,
    discountPercent,
    minUnitPrice,
    maxUnitPrice,
    additionalFeesTotal,
    lowerBound,
    upperBound,
    isSinglePrice,
    rangeDisplay,
    budgetStatus,
    budgetLabel,
    budgetAdvice,
  };
}

export function calculateAdminInternalQuote(
  quoteItems: { product_id: string; nama: string; jumlah: number }[],
  pricingMap: Record<string, ProductPricingRow>,
  productsPublicMap: Record<string, ProductRow>,
  pricingRules: PricingRulesRow,
): AdminInternalQuoteResult {
  const items: AdminInternalQuoteItem[] = [];
  let totalCup = 0;
  let subtotalDasar = 0;

  for (const entry of quoteItems) {
    const qty = Math.max(0, Math.floor(entry.jumlah || 0));
    if (qty === 0) continue;
    const priv = pricingMap[entry.product_id];
    const pub = productsPublicMap[entry.product_id];
    const hargaDasar = priv?.harga_dasar ?? pub?.harga_min ?? 0;
    const subtotal = qty * hargaDasar;

    totalCup += qty;
    subtotalDasar += subtotal;
    items.push({
      product_id: entry.product_id,
      nama: entry.nama || pub?.nama || entry.product_id,
      jumlah: qty,
      harga_dasar: hargaDasar,
      subtotal,
    });
  }

  const discountPercent = resolveDiscountPercent(
    totalCup,
    pricingRules.diskon_bertingkat,
  );
  const discountAmount = Math.round(subtotalDasar * (discountPercent / 100));
  const additionalFeesTotal = calculateAdditionalFeesTotal(
    totalCup,
    pricingRules.biaya_tambahan,
  );
  const rawTotal = subtotalDasar - discountAmount + additionalFeesTotal;
  const totalInternal = roundByUnit(rawTotal, pricingRules.pembulatan);

  return {
    totalCup,
    subtotalDasar,
    discountPercent,
    discountAmount,
    additionalFeesTotal,
    totalInternal,
    items,
  };
}
