import {
  DEFAULT_PRICING_RULES,
  DEFAULT_PRODUCTS_PUBLIC,
  DEFAULT_PRODUCTS_SEED,
  calculateAdminInternalQuote,
  type ProductPricingRow,
  type ProductRow,
} from '../shared';
import { describe, expect, it } from 'vitest';

describe('Admin Deru (Supabase): kalkulasi harga internal & keamanan produk', () => {
  it('menghitung saran harga final menggunakan harga_dasar dari product_pricing', () => {
    const pricingMap: Record<string, ProductPricingRow> = {};
    const publicMap: Record<string, ProductRow> = {};

    for (const entry of DEFAULT_PRODUCTS_SEED) {
      pricingMap[entry.product.id] = {
        ...entry.pricing,
        harga_dasar: entry.product.harga_min - 2000,
      };
      publicMap[entry.product.id] = entry.product;
    }

    const res = calculateAdminInternalQuote(
      [
        {
          product_id: '22222222-2222-4222-8222-222222222202', // Matcha Latte 16k -> dasar 14k * 50 = 700k
          nama: 'Matcha Latte',
          jumlah: 50,
        },
        {
          product_id: '22222222-2222-4222-8222-222222222219', // Kopi Gula Aren 18k -> dasar 16k * 50 = 800k
          nama: 'Kopi Gula Aren',
          jumlah: 50,
        },
      ],
      pricingMap,
      publicMap,
      DEFAULT_PRICING_RULES, // 100 cup -> 10%
    );

    expect(res.totalCup).toBe(100);
    expect(res.subtotalDasar).toBe(1500000);
    expect(res.discountPercent).toBe(10);
    expect(res.discountAmount).toBe(150000);
    expect(res.totalInternal).toBe(1350000);
  });

  it('memastikan produk publik tidak mengekspos harga_dasar', () => {
    for (const p of DEFAULT_PRODUCTS_PUBLIC) {
      expect('harga_dasar' in p).toBe(false);
    }
  });
});
