import {
  ASSETS_PATHS,
  formatPriceRange,
  formatRupiah,
  type AdminRole,
  type BannerRow,
  type CategoryRow,
  type ProductPricingRow,
  type ProductRow,
} from '../shared';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  deleteProduct,
  swapProductOrder,
  toggleProductAvailability,
  toggleProductVisibility,
} from '../services/adminSupabase';
import { BannersSubView } from './products/BannersSubView';
import { CategoriesSubView } from './products/CategoriesSubView';
import {
  ProductFormCard,
  type ProductFormState,
} from './products/ProductFormCard';

interface ProductsTabProps {
  products: ProductRow[];
  pricingMap: Record<string, ProductPricingRow>;
  categories: CategoryRow[];
  banners: BannerRow[];
  role: AdminRole;
  onRefresh: () => Promise<void>;
}

type SubView = 'products' | 'categories' | 'banners';

export function ProductsTab({
  products,
  pricingMap,
  categories,
  banners,
  role,
  onRefresh,
}: ProductsTabProps) {
  const [subView, setSubView] = useState<SubView>('products');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('semua');
  const [editingForm, setEditingForm] = useState<ProductFormState | null>(null);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const categoryNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of categories) map[c.id] = c.nama;
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'semua' && p.category_id !== categoryFilter) {
        return false;
      }
      if (q) {
        const hay = `${p.nama} ${p.deskripsi}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, categoryFilter, searchQuery]);

  function openNewProduct() {
    setActionError('');
    setEditingForm({
      id: undefined,
      nama: '',
      deskripsi: '',
      category_id: categories[0]?.id ?? '',
      foto_url: ASSETS_PATHS.menuPlaceholder,
      harga_min: '18000',
      harga_maks: '18000',
      harga_dasar: '18000',
      ukuran: [],
      tersedia: true,
      tampil: true,
      unggulan: false,
      urutan: String(products.length + 1),
    });
  }

  function openEditProduct(product: ProductRow) {
    setActionError('');
    const priv = pricingMap[product.id];
    setEditingForm({
      id: product.id,
      nama: product.nama,
      deskripsi: product.deskripsi,
      category_id: product.category_id,
      foto_url: product.foto_url || ASSETS_PATHS.menuPlaceholder,
      harga_min: String(product.harga_min),
      harga_maks: String(product.harga_maks),
      harga_dasar: String(priv?.harga_dasar ?? product.harga_min),
      ukuran: product.ukuran ?? [],
      tersedia: product.tersedia,
      tampil: product.tampil,
      unggulan: product.unggulan,
      urutan: String(product.urutan),
    });
  }

  async function runProductMutation(
    productId: string,
    task: () => Promise<void>,
    fallbackMessage: string,
  ) {
    setBusyProductId(productId);
    setActionError('');
    try {
      await task();
      await onRefresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : fallbackMessage);
    } finally {
      setBusyProductId(null);
    }
  }

  async function handleMoveOrder(product: ProductRow, delta: -1 | 1) {
    const idx = filteredProducts.findIndex((p) => p.id === product.id);
    const neighbor = filteredProducts[idx + delta];
    if (!neighbor) return;

    await runProductMutation(
      product.id,
      () => swapProductOrder(product, neighbor, delta),
      'Gagal mengubah urutan produk.',
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#24301F] sm:text-2xl">
            Produk, Kategori & Banner
          </h1>
          <p className="text-xs text-[#5A6652] sm:text-sm">
            Foto produk disimpan ke Supabase Storage bucket{' '}
            <code>product-images</code>, harga dasar ke{' '}
            <code>product_pricing</code>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'products', label: `Produk (${products.length})` },
              { id: 'categories', label: `Kategori (${categories.length})` },
              { id: 'banners', label: `Banner (${banners.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubView(item.id)}
              className={`btn-press rounded-full px-4 py-2 text-xs font-semibold ${
                subView === item.id
                  ? 'bg-[#1F2B18] text-[#FFFDF7]'
                  : 'border border-[#24301F]/15 bg-[#FFFDF7] text-[#24301F]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {subView === 'products' ? (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#5A6652]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama atau deskripsi minuman..."
                  className="w-full rounded-full border border-[#24301F]/15 bg-[#FFFDF7] py-2 ps-10 pe-4 text-xs text-[#24301F] focus:border-[#4C6B32] focus:outline-none sm:text-sm"
                />
              </div>

              <select
                aria-label="Filter kategori produk"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-full border border-[#24301F]/15 bg-[#FFFDF7] px-4 py-2 text-xs font-semibold text-[#24301F] focus:border-[#4C6B32] focus:outline-none sm:text-sm"
              >
                <option value="semua">Semua kategori</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nama}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={openNewProduct}
              className="btn-press inline-flex items-center justify-center gap-1.5 rounded-full bg-[#4C6B32] px-4 py-2.5 text-xs font-semibold text-[#FFFDF7] hover:bg-[#3D5727]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tambah produk</span>
            </button>
          </div>

          {actionError ? (
            <p className="rounded-2xl bg-[#7A4A2B]/10 px-4 py-2.5 text-xs font-semibold text-[#7A4A2B]">
              {actionError}
            </p>
          ) : null}

          {editingForm ? (
            <ProductFormCard
              key={editingForm.id ?? 'new'}
              initialState={editingForm}
              categories={categories}
              onSaved={async () => {
                await onRefresh();
                setEditingForm(null);
              }}
              onCancel={() => setEditingForm(null)}
            />
          ) : null}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredProducts.map((product, index) => {
              const priv = pricingMap[product.id];
              const isBusy = busyProductId === product.id;
              return (
                <div
                  key={product.id}
                  className="editorial-card flex flex-col justify-between gap-4 rounded-3xl p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <img
                      src={product.foto_url || ASSETS_PATHS.menuPlaceholder}
                      alt={product.nama}
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (!img.dataset.fallbackApplied) {
                          img.dataset.fallbackApplied = 'true';
                          img.src = ASSETS_PATHS.menuPlaceholder;
                        }
                      }}
                      className={`h-16 w-16 shrink-0 rounded-2xl object-cover ${
                        product.tampil ? '' : 'opacity-45'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-[#24301F]">
                          {product.nama}
                        </span>
                        <span className="rounded-full bg-[#F3E9D2] px-2 py-0.5 text-[11px] font-semibold text-[#7A4A2B]">
                          {categoryNameMap[product.category_id] ?? 'Kategori'}
                        </span>
                        {product.unggulan ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#4C6B32]/15 px-2 py-0.5 text-[10px] font-bold text-[#4C6B32]">
                            <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                            Unggulan
                          </span>
                        ) : null}
                      </div>
                      <p className="tabular-nums mt-0.5 text-sm font-bold text-[#7A4A2B]">
                        {formatPriceRange(product.harga_min, product.harga_maks)}
                      </p>
                      <p className="tabular-nums text-[11px] text-[#5A6652]">
                        Dasar internal:{' '}
                        {formatRupiah(priv?.harga_dasar ?? product.harga_min)} ·
                        Urutan #{product.urutan}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void runProductMutation(
                          product.id,
                          () =>
                            toggleProductAvailability(
                              product.id,
                              !product.tersedia,
                            ),
                          'Gagal mengubah ketersediaan produk.',
                        )
                      }
                      className={`btn-press rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                        product.tersedia
                          ? 'bg-[#4C6B32] text-[#FFFDF7]'
                          : 'bg-[#24301F]/15 text-[#24301F]'
                      }`}
                    >
                      {product.tersedia ? 'Tersedia' : 'Habis'}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void runProductMutation(
                          product.id,
                          () =>
                            toggleProductVisibility(product.id, !product.tampil),
                          'Gagal mengubah visibilitas produk.',
                        )
                      }
                      title={
                        product.tampil
                          ? 'Sembunyikan di web'
                          : 'Tampilkan di web'
                      }
                      aria-label={
                        product.tampil
                          ? `Sembunyikan ${product.nama}`
                          : `Tampilkan ${product.nama}`
                      }
                      className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#24301F]/15 bg-[#F6F1E6] text-[#24301F] disabled:opacity-50"
                    >
                      {product.tampil ? (
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy || index === 0}
                      onClick={() => void handleMoveOrder(product, -1)}
                      aria-label={`Naikkan urutan ${product.nama}`}
                      className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#24301F]/15 bg-[#F6F1E6] text-[#24301F] disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy || index === filteredProducts.length - 1}
                      onClick={() => void handleMoveOrder(product, 1)}
                      aria-label={`Turunkan urutan ${product.nama}`}
                      className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#24301F]/15 bg-[#F6F1E6] text-[#24301F] disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditProduct(product)}
                      aria-label={`Edit ${product.nama}`}
                      className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#24301F]/15 bg-[#F6F1E6] text-[#24301F] disabled:opacity-50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {role === 'owner' ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          if (
                            !window.confirm(
                              `Hapus produk "${product.nama}" secara permanen?`,
                            )
                          ) {
                            return;
                          }
                          void runProductMutation(
                            product.id,
                            () => deleteProduct(product.id),
                            'Gagal menghapus produk.',
                          );
                        }}
                        aria-label={`Hapus ${product.nama}`}
                        className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#7A4A2B]/25 bg-[#F6F1E6] text-[#7A4A2B] hover:bg-[#7A4A2B] hover:text-[#FFFDF7] disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : null}

      {subView === 'categories' ? (
        <CategoriesSubView
          categories={categories}
          products={products}
          role={role}
          onRefresh={onRefresh}
        />
      ) : null}

      {subView === 'banners' ? (
        <BannersSubView
          banners={banners}
          role={role}
          onRefresh={onRefresh}
        />
      ) : null}
    </div>
  );
}
