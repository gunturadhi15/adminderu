import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EVENT_TYPES,
  DEFAULT_PRICING_RULES,
  DEFAULT_PRODUCTS_PUBLIC,
  DEFAULT_PRODUCTS_SEED,
  DEFAULT_STORE_SETTINGS,
  buildAdminQuoteReplyWhatsAppMessage,
  buildEventQuoteWhatsAppMessage,
  buildRegularOrderWhatsAppMessage,
  buildWhatsAppUrl,
  calculateAdminInternalQuote,
  calculateOverBudgetHints,
  calculatePublicEventQuote,
  distributeCupQuantities,
  formatPriceRange,
  formatRupiah,
  getStoreWitaStatus,
  getWitaDateKey,
  hasValidWhatsAppNumber,
  normalizeWhatsAppNumber,
  resolveOrderUnitPrice,
  sanitizeSafeUrl,
} from './index';
import type { PricingRulesRow, ProductPricingRow, QuoteRow } from './types';

describe('Shared Supabase Schema, Kalkulator, Jam WITA, dan WhatsApp', () => {
  it('tidak memasukkan harga_dasar ke dalam baris produk publik', () => {
    for (const prod of DEFAULT_PRODUCTS_PUBLIC) {
      expect('harga_dasar' in prod).toBe(false);
    }
    expect(DEFAULT_PRODUCTS_SEED.length).toBe(24);
  });

  it('memformat Rupiah, rentang harga, dan nomor WhatsApp dengan benar', () => {
    expect(formatRupiah(18000)).toBe('Rp18.000');
    expect(formatRupiah(Number.NaN)).toBe('Rp0');
    expect(formatPriceRange(16000, 16000)).toBe('Rp16.000');
    expect(formatPriceRange(16000, 20000)).toBe('Rp16.000 – Rp20.000');
    expect(normalizeWhatsAppNumber('0878-8463-2336')).toBe('6287884632336');
    expect(sanitizeSafeUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeSafeUrl('data:text/html,hi')).toBe('');
    expect(sanitizeSafeUrl('#paket-acara', { allowRelative: true })).toBe(
      '#paket-acara',
    );
    expect(sanitizeSafeUrl('instagram.com/deru', { autoHttps: true })).toBe(
      'https://instagram.com/deru',
    );
  });

  it('membaca status buka/tutup WITA dan opsi tutup_sementara dari store_settings', () => {
    expect(
      getStoreWitaStatus(
        DEFAULT_STORE_SETTINGS,
        new Date('2026-12-15T05:00:00Z'), // 13.00 WITA
      ).label,
    ).toBe('Sedang buka');

    expect(
      getStoreWitaStatus(
        DEFAULT_STORE_SETTINGS,
        new Date('2026-12-15T13:00:00Z'), // 21.00 WITA
      ).label,
    ).toBe('Sedang tutup');

    expect(
      getStoreWitaStatus(
        { ...DEFAULT_STORE_SETTINGS, tutup_sementara: true },
        new Date('2026-12-15T05:00:00Z'),
      ).label,
    ).toBe('Tutup sementara');
  });

  it('menghitung kisaran penawaran publik dari pricing_rules (diskon bertingkat + biaya tambahan + pembulatan)', () => {
    const customRules: PricingRulesRow = {
      id: 1,
      diskon_bertingkat: [
        { min_cup: 20, persen: 5 },
        { min_cup: 100, persen: 10 },
      ],
      biaya_tambahan: [{ label: 'Ongkir Denpasar', nominal: 15000, jenis: 'tetap' }],
      pembulatan: 500,
    };

    const result = calculatePublicEventQuote(
      {
        event_type_id: '33333333-3333-4333-8333-333333333303',
        tanggal_acara: '2026-12-28',
        jumlah_cup: 100,
        budget: 2000000,
        selected_variant_ids: [
          '22222222-2222-4222-8222-222222222205', // Coconut Matcha 18.000
          '22222222-2222-4222-8222-222222222214', // Butterscotch Matcha 22.000
        ],
      },
      DEFAULT_PRODUCTS_PUBLIC,
      DEFAULT_EVENT_TYPES,
      customRules,
    );

    expect(result.belowMinimum).toBe(false);
    expect(result.discountApplied).toBe(true);
    expect(result.discountPercent).toBe(10);
    expect(result.lowerBound).toBe(1635000);
    expect(result.upperBound).toBe(1995000);
    expect(result.budgetStatus).toBe('within_budget');
  });

  it('menghitung total internal admin dari product_pricing (harga_dasar)', () => {
    const pricingMap: Record<string, ProductPricingRow> = {};
    const publicMap: Record<string, (typeof DEFAULT_PRODUCTS_PUBLIC)[number]> = {};
    for (const entry of DEFAULT_PRODUCTS_SEED) {
      pricingMap[entry.product.id] = entry.pricing;
      publicMap[entry.product.id] = entry.product;
    }

    const internal = calculateAdminInternalQuote(
      [
        {
          product_id: '22222222-2222-4222-8222-222222222202',
          nama: 'Matcha Latte',
          jumlah: 10,
        },
        {
          product_id: '22222222-2222-4222-8222-222222222214',
          nama: 'Butterscotch Matcha',
          jumlah: 10,
        },
      ],
      pricingMap,
      publicMap,
      DEFAULT_PRICING_RULES,
    );

    expect(internal.totalCup).toBe(20);
    expect(internal.subtotalDasar).toBe(380000);
    expect(internal.discountPercent).toBe(5);
    expect(internal.totalInternal).toBe(361000);
  });

  it('menyusun pesan WhatsApp untuk order, tanya paket, dan balasan admin', () => {
    const orderMsg = buildRegularOrderWhatsAppMessage({
      items: [
        {
          product_id: '22222222-2222-4222-8222-222222222202',
          nama: 'Matcha Latte',
          jumlah: 2,
          harga: 16000,
        },
      ],
      total: 32000,
      customerName: 'Putri',
      deliveryMethod: 'Ambil di gerai',
      note: 'Es sedang',
    });
    expect(orderMsg).toContain('Halo Deru, saya mau pesan:');
    expect(orderMsg).toContain('- 2× Matcha Latte (Rp32.000)');

    const quoteInput = {
      event_type_id: '33333333-3333-4333-8333-333333333303',
      tanggal_acara: '2026-12-28',
      jumlah_cup: 50,
      budget: 900000,
      selected_variant_ids: ['22222222-2222-4222-8222-222222222202'],
    };
    const quoteRes = calculatePublicEventQuote(
      quoteInput,
      DEFAULT_PRODUCTS_PUBLIC,
      DEFAULT_EVENT_TYPES,
      DEFAULT_PRICING_RULES,
    );
    const quoteWa = buildEventQuoteWhatsAppMessage(
      quoteInput,
      quoteRes,
      DEFAULT_PRODUCTS_PUBLIC,
      DEFAULT_EVENT_TYPES,
      'Putri',
    );
    expect(quoteWa).toContain('Halo Deru, saya ingin menanyakan paket berikut:');
    expect(quoteWa).toContain('- Jumlah: 50 gelas');

    const sampleQuote: QuoteRow = {
      id: 'q1',
      nama: 'Putri',
      whatsapp: '087884632336',
      event_type_id: '33333333-3333-4333-8333-333333333303',
      tanggal_acara: '2026-12-28',
      item: [
        {
          product_id: '22222222-2222-4222-8222-222222222202',
          nama: 'Matcha Latte',
          jumlah: 50,
        },
      ],
      budget: 900000,
      estimasi_min: 760000,
      estimasi_maks: 760000,
      catatan: '',
      status: 'baru',
      harga_final: 750000,
      catatan_internal: '',
      created_at: '2026-12-17T10:00:00.000Z',
      updated_at: '2026-12-17T10:00:00.000Z',
    };
    const reply = buildAdminQuoteReplyWhatsAppMessage(sampleQuote, 'Ulang tahun');
    expect(reply).toContain('Halo Kak Putri');
    expect(reply).toContain('Rp750.000');
    expect(buildWhatsAppUrl(reply, '087884632336')).toContain(
      'https://wa.me/6287884632336',
    );
    expect(buildWhatsAppUrl('Halo', '')).toContain('https://wa.me/6287884632336');
    expect(hasValidWhatsAppNumber('')).toBe(false);
    expect(hasValidWhatsAppNumber('087884632336')).toBe(true);
  });

  it('membagi jumlah gelas secara tepat, menghitung harga ukuran, tanggal WITA, dan saran over-budget', () => {
    const selected = DEFAULT_PRODUCTS_PUBLIC.slice(0, 15);
    const distributed = distributeCupQuantities(20, selected);
    const totalDistributed = distributed.reduce((sum, item) => sum + item.jumlah, 0);
    expect(totalDistributed).toBe(20);
    expect(distributed.every((item) => item.jumlah >= 1)).toBe(true);

    const sizedProduct = {
      harga_min: 16000,
      ukuran: [{ label: 'Large', selisih_harga: 4000 }],
    };
    expect(resolveOrderUnitPrice(sizedProduct, 'large')).toEqual({
      unitPrice: 20000,
      normalizedSizeLabel: 'Large',
    });

    // 17:00 UTC = 01:00 hari berikutnya di WITA (UTC+8)
    expect(getWitaDateKey('2026-12-15T17:00:00.000Z')).toBe('2026-12-16');

    const hints = calculateOverBudgetHints({
      budget: 500000,
      safeQty: 50,
      minUnitPrice: 20000,
      discountPercent: 0,
      additionalFeesTotal: 100000,
      biayaTambahan: [{ label: 'Ongkir', nominal: 100000, jenis: 'tetap' }],
      allProducts: DEFAULT_PRODUCTS_PUBLIC,
      selectedVariantIds: ['22222222-2222-4222-8222-222222222206'],
    });
    expect(hints.affordableQty).toBe(20);
    expect(hints.cheaperOutside?.harga_min).toBe(12000);
  });
});
