import type {
  BannerRow,
  CategoryRow,
  EventTypeRow,
  Json,
  PackageRow,
  PricingRulesRow,
  ProductRow,
} from '../shared';
import { requireSupabase } from './adminClient';

export async function saveProductWithPricing(
  product: Omit<ProductRow, 'id'> & { id?: string },
  hargaDasar: number,
): Promise<void> {
  const supabase = requireSupabase();
  const basePayload = {
    nama: product.nama,
    deskripsi: product.deskripsi,
    category_id: product.category_id,
    foto_url: product.foto_url,
    harga_min: product.harga_min,
    harga_maks: product.harga_maks,
    ukuran: product.ukuran as unknown as Json,
    tersedia: product.tersedia,
    tampil: product.tampil,
    unggulan: product.unggulan,
    urutan: product.urutan,
  };

  let savedId = product.id;

  if (savedId) {
    const { error } = await supabase
      .from('products')
      .update(basePayload)
      .eq('id', savedId);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await supabase
      .from('products')
      .insert(basePayload)
      .select('id')
      .single();
    if (error || !data) throw new Error(error?.message || 'Gagal menambah produk.');
    savedId = data.id;
  }

  const { error: priceErr } = await supabase.from('product_pricing').upsert({
    product_id: savedId,
    harga_dasar: Math.max(0, Math.round(hargaDasar)),
  });
  if (priceErr) {
    throw new Error(
      `Produk tersimpan, namun gagal menyimpan harga dasar internal (${priceErr.message}). Buka kembali produk dan simpan ulang.`,
    );
  }
}

/**
 * Menukar posisi urutan dua produk secara aman tanpa menyentuh tabel product_pricing.
 */
export async function swapProductOrder(
  first: Pick<ProductRow, 'id' | 'urutan'>,
  second: Pick<ProductRow, 'id' | 'urutan'>,
  direction: -1 | 1 = 1,
): Promise<void> {
  const supabase = requireSupabase();
  let nextFirstOrder = second.urutan;
  let nextSecondOrder = first.urutan;

  if (nextFirstOrder === nextSecondOrder) {
    const base = Math.max(1, first.urutan);
    if (direction === -1) {
      nextFirstOrder = base;
      nextSecondOrder = base + 1;
    } else {
      nextFirstOrder = base + 1;
      nextSecondOrder = base;
    }
  }

  const [res1, res2] = await Promise.all([
    supabase
      .from('products')
      .update({ urutan: nextFirstOrder })
      .eq('id', first.id),
    supabase
      .from('products')
      .update({ urutan: nextSecondOrder })
      .eq('id', second.id),
  ]);

  if (res1.error) throw new Error(res1.error.message);
  if (res2.error) throw new Error(res2.error.message);
}

export async function toggleProductAvailability(
  productId: string,
  tersedia: boolean,
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('products')
    .update({ tersedia })
    .eq('id', productId);
  if (error) throw new Error(error.message);
}

export async function toggleProductVisibility(
  productId: string,
  tampil: boolean,
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('products')
    .update({ tampil })
    .eq('id', productId);
  if (error) throw new Error(error.message);
}

export async function deleteProduct(productId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', productId);
  if (error) throw new Error(error.message);
}

export async function saveCategory(
  category: Omit<CategoryRow, 'id'> & { id?: string },
): Promise<void> {
  const supabase = requireSupabase();
  const payload = {
    nama: category.nama,
    urutan: category.urutan,
    aktif: category.aktif,
  };
  if (category.id) {
    const { error } = await supabase
      .from('categories')
      .update(payload)
      .eq('id', category.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('categories').insert(payload);
    if (error) throw new Error(error.message);
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', categoryId);
  if (error) throw new Error(error.message);
}

export async function saveEventType(
  eventType: Omit<EventTypeRow, 'id'> & { id?: string },
): Promise<void> {
  const supabase = requireSupabase();
  const payload = {
    nama: eventType.nama,
    min_cup: eventType.min_cup,
    catatan: eventType.catatan,
    aktif: eventType.aktif,
  };
  if (eventType.id) {
    const { error } = await supabase
      .from('event_types')
      .update(payload)
      .eq('id', eventType.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('event_types').insert(payload);
    if (error) throw new Error(error.message);
  }
}

export async function deleteEventType(eventTypeId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('event_types')
    .delete()
    .eq('id', eventTypeId);
  if (error) throw new Error(error.message);
}

export async function savePricingRules(rules: PricingRulesRow): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('pricing_rules').upsert({
    id: 1,
    diskon_bertingkat: rules.diskon_bertingkat as unknown as Json,
    biaya_tambahan: rules.biaya_tambahan as unknown as Json,
    pembulatan: rules.pembulatan,
  });
  if (error) throw new Error(error.message);
}

export async function savePackage(
  pkg: Omit<PackageRow, 'id'> & { id?: string },
): Promise<void> {
  const supabase = requireSupabase();
  const payload = {
    nama: pkg.nama,
    deskripsi: pkg.deskripsi,
    item: pkg.item as unknown as Json,
    harga_paket: pkg.harga_paket,
    aktif: pkg.aktif,
  };
  if (pkg.id) {
    const { error } = await supabase
      .from('packages')
      .update(payload)
      .eq('id', pkg.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('packages').insert(payload);
    if (error) throw new Error(error.message);
  }
}

export async function deletePackage(pkgId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('packages').delete().eq('id', pkgId);
  if (error) throw new Error(error.message);
}

export async function saveBanner(
  banner: Omit<BannerRow, 'id'> & { id?: string },
): Promise<void> {
  const supabase = requireSupabase();
  const payload = {
    gambar_url: banner.gambar_url,
    judul: banner.judul,
    tautan: banner.tautan,
    mulai: banner.mulai || null,
    selesai: banner.selesai || null,
    aktif: banner.aktif,
    urutan: banner.urutan,
  };
  if (banner.id) {
    const { error } = await supabase
      .from('banners')
      .update(payload)
      .eq('id', banner.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('banners').insert(payload);
    if (error) throw new Error(error.message);
  }
}

export async function deleteBanner(bannerId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('banners').delete().eq('id', bannerId);
  if (error) throw new Error(error.message);
}
