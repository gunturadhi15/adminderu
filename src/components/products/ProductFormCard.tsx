import {
  ASSETS_PATHS,
  formatRupiah,
  uploadProductImageToSupabase,
  type CategoryRow,
  type ProductRow,
  type ProductSizeOption,
} from '../../shared';
import { Upload } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { saveProductWithPricing } from '../../services/adminSupabase';

export interface ProductFormState {
  id: string | undefined;
  nama: string;
  deskripsi: string;
  category_id: string;
  foto_url: string;
  harga_min: string;
  harga_maks: string;
  harga_dasar: string;
  ukuran: ProductSizeOption[];
  tersedia: boolean;
  tampil: boolean;
  unggulan: boolean;
  urutan: string;
}

interface ProductFormCardProps {
  initialState: ProductFormState;
  categories: CategoryRow[];
  onSaved: () => Promise<void>;
  onCancel: () => void;
}

/**
 * Formulir tambah/ubah produk beserta harga dasar privat dan opsi ukuran.
 */
export function ProductFormCard({
  initialState,
  categories,
  onSaved,
  onCancel,
}: ProductFormCardProps) {
  const [form, setForm] = useState<ProductFormState>(initialState);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadNote, setUploadNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const minVal = Number(form.harga_min);
  const maxVal = Number(form.harga_maks || form.harga_min);
  const maxDelta = form.ukuran.reduce(
    (max, u) => Math.max(max, Number(u.selisih_harga) || 0),
    0,
  );
  const suggestedMaxFromSizes =
    Number.isFinite(minVal) && maxDelta > 0 ? minVal + maxDelta : null;
  const maxSmallerThanSizes =
    suggestedMaxFromSizes !== null &&
    Number.isFinite(maxVal) &&
    maxVal < suggestedMaxFromSizes;

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    setError('');
    setUploadNote('');
    try {
      const result = await uploadProductImageToSupabase(file, 'products');
      setForm((prev) => ({ ...prev, foto_url: result.publicUrl }));
      const kb = Math.round(result.compressedBytes / 1024);
      setUploadNote(
        `Foto dikompres (${kb} KB) dan tersimpan di bucket product-images.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal mengunggah foto produk.',
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const min = Number(form.harga_min);
    const max = Number(form.harga_maks || form.harga_min);
    const base = Number(form.harga_dasar || form.harga_min);
    const orderNum = Number(form.urutan || 99);

    if (!form.nama.trim()) {
      setError('Nama produk wajib diisi.');
      return;
    }
    if (!form.category_id) {
      setError('Pilih kategori produk terlebih dahulu.');
      return;
    }
    if (
      !Number.isFinite(min) ||
      min < 0 ||
      !Number.isFinite(max) ||
      max < min
    ) {
      setError(
        'Pastikan harga minimal >= 0 dan harga maksimal >= harga minimal.',
      );
      return;
    }
    if (!Number.isFinite(base) || base < 0) {
      setError('Harga dasar internal tidak boleh negatif.');
      return;
    }

    const cleanSizes = form.ukuran
      .map((u) => ({
        label: u.label.trim(),
        selisih_harga: Math.round(Number(u.selisih_harga) || 0),
      }))
      .filter((u) => u.label.length > 0);

    const uniqueSizeLabels = new Set(
      cleanSizes.map((u) => u.label.toLowerCase()),
    );
    if (uniqueSizeLabels.size !== cleanSizes.length) {
      setError('Label ukuran produk tidak boleh duplikat.');
      return;
    }
    const negativeSize = cleanSizes.find((u) => min + u.selisih_harga < 0);
    if (negativeSize) {
      setError(
        `Harga akhir untuk ukuran "${negativeSize.label}" tidak boleh negatif.`,
      );
      return;
    }

    setSaving(true);
    setError('');
    try {
      await saveProductWithPricing(
        {
          id: form.id,
          nama: form.nama.trim(),
          deskripsi: form.deskripsi.trim(),
          category_id: form.category_id,
          foto_url: form.foto_url.trim() || ASSETS_PATHS.menuPlaceholder,
          harga_min: Math.round(min),
          harga_maks: Math.round(max),
          ukuran: cleanSizes,
          tersedia: form.tersedia,
          tampil: form.tampil,
          unggulan: form.unggulan,
          urutan: Number.isFinite(orderNum) ? Math.max(1, Math.round(orderNum)) : 99,
        } satisfies Omit<ProductRow, 'id'> & { id?: string },
        Math.round(base),
      );
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan produk.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="editorial-card rounded-3xl border-[#4C6B32]/30 p-5 sm:p-6"
    >
      <h2 className="text-base font-bold text-[#24301F]">
        {form.id ? 'Ubah produk' : 'Tambah produk baru'}
      </h2>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-[#24301F]">
            Nama produk
          </label>
          <input
            type="text"
            required
            value={form.nama}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, nama: e.target.value }))
            }
            placeholder="Contoh: Matcha Pistachio"
            className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm text-[#24301F] focus:border-[#4C6B32] focus:bg-[#FFFDF7] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#24301F]">
              Kategori
            </label>
            <select
              value={form.category_id}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, category_id: e.target.value }))
              }
              className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-2 text-sm text-[#24301F] focus:border-[#4C6B32] focus:outline-none"
            >
              {categories.length === 0 ? (
                <option value="">Belum ada kategori</option>
              ) : (
                categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nama}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#24301F]">
              Urutan tampil
            </label>
            <input
              type="number"
              min={1}
              value={form.urutan}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, urutan: e.target.value }))
              }
              className="tabular-nums mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-2 text-sm text-[#24301F] focus:border-[#4C6B32] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:col-span-2 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#24301F]">
              Harga min publik (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={500}
              value={form.harga_min}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, harga_min: e.target.value }))
              }
              className="tabular-nums mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-2 text-sm text-[#24301F] focus:border-[#4C6B32] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#24301F]">
              Harga maks publik (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={500}
              value={form.harga_maks}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, harga_maks: e.target.value }))
              }
              className="tabular-nums mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-2 text-sm text-[#24301F] focus:border-[#4C6B32] focus:outline-none"
            />
            {maxSmallerThanSizes && suggestedMaxFromSizes !== null ? (
              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    harga_maks: String(suggestedMaxFromSizes),
                  }))
                }
                className="mt-1 text-left text-[10px] font-semibold text-[#7A4A2B] underline"
              >
                Sesuaikan ke {formatRupiah(suggestedMaxFromSizes)} (ikut opsi
                ukuran)
              </button>
            ) : null}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4C6B32]">
              Harga dasar privat (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={500}
              value={form.harga_dasar}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, harga_dasar: e.target.value }))
              }
              className="tabular-nums mt-1 w-full rounded-2xl border border-[#4C6B32]/30 bg-[#4C6B32]/8 px-3 py-2 text-sm font-semibold text-[#24301F] focus:border-[#4C6B32] focus:outline-none"
            />
            <p className="mt-0.5 text-[10px] text-[#5A6652]">
              Disimpan di <code>product_pricing</code> (hanya admin).
            </p>
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[#24301F]">
            Deskripsi singkat
          </label>
          <textarea
            rows={2}
            value={form.deskripsi}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, deskripsi: e.target.value }))
            }
            className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm text-[#24301F] focus:border-[#4C6B32] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <span className="block text-xs font-semibold text-[#24301F]">
            Foto produk (Supabase bucket <code>product-images</code>)
          </span>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <img
              src={form.foto_url || ASSETS_PATHS.menuPlaceholder}
              alt="Pratinjau foto"
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.fallbackApplied) {
                  img.dataset.fallbackApplied = 'true';
                  img.src = ASSETS_PATHS.menuPlaceholder;
                }
              }}
              className="h-14 w-14 rounded-2xl border border-[#24301F]/10 object-cover"
            />
            <label className="btn-press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#24301F]/20 bg-[#F6F1E6] px-4 py-2 text-xs font-semibold text-[#24301F] hover:bg-[#F3E9D2]">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{uploadingPhoto ? 'Mengompres...' : 'Unggah & kompres'}</span>
              <input
                type="file"
                accept="image/*"
                disabled={uploadingPhoto || saving}
                onChange={(e) => void handlePhotoUpload(e)}
                className="sr-only"
              />
            </label>
            <input
              type="text"
              value={form.foto_url}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, foto_url: e.target.value }))
              }
              aria-label="URL Foto Produk"
              placeholder="https://... atau /assets/menu/..."
              className="min-w-48 flex-1 rounded-full border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-xs text-[#24301F] focus:border-[#4C6B32] focus:outline-none"
            />
          </div>
          {uploadNote ? (
            <p className="mt-1 text-[11px] text-[#4C6B32]">{uploadNote}</p>
          ) : null}
        </div>

        <div className="sm:col-span-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#24301F]">
              Ukuran / varian harga opsional
            </span>
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  ukuran: [
                    ...prev.ukuran,
                    { label: 'Large', selisih_harga: 4000 },
                  ],
                }))
              }
              className="text-xs font-semibold text-[#4C6B32] hover:underline"
            >
              + Tambah ukuran
            </button>
          </div>

          {form.ukuran.length > 0 ? (
            <div className="mt-2 space-y-2">
              {form.ukuran.map((u, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={u.label}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        ukuran: prev.ukuran.map((item, i) =>
                          i === idx ? { ...item, label: e.target.value } : item,
                        ),
                      }))
                    }
                    placeholder="Label (mis. Regular)"
                    className="flex-1 rounded-xl border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    value={u.selisih_harga}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        ukuran: prev.ukuran.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                selisih_harga: Number(e.target.value) || 0,
                              }
                            : item,
                        ),
                      }))
                    }
                    placeholder="Selisih Rp"
                    className="tabular-nums w-28 rounded-xl border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        ukuran: prev.ukuran.filter((_, i) => i !== idx),
                      }))
                    }
                    className="text-xs font-semibold text-[#7A4A2B]"
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-5 sm:col-span-2">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#24301F]">
            <input
              type="checkbox"
              checked={form.tersedia}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, tersedia: e.target.checked }))
              }
              className="h-4 w-4 accent-[#4C6B32]"
            />
            <span>Tersedia (stok ada)</span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#24301F]">
            <input
              type="checkbox"
              checked={form.tampil}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, tampil: e.target.checked }))
              }
              className="h-4 w-4 accent-[#4C6B32]"
            />
            <span>Tampilkan di web utama</span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#24301F]">
            <input
              type="checkbox"
              checked={form.unggulan}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, unggulan: e.target.checked }))
              }
              className="h-4 w-4 accent-[#4C6B32]"
            />
            <span>Produk unggulan beranda</span>
          </label>
        </div>
      </div>

      {error ? (
        <p className="mt-3 text-xs font-semibold text-[#7A4A2B]">{error}</p>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={saving || uploadingPhoto}
          className="btn-press rounded-full bg-[#4C6B32] px-5 py-2.5 text-xs font-semibold text-[#FFFDF7] hover:bg-[#3D5727] disabled:opacity-60"
        >
          {saving ? 'Menyimpan...' : 'Simpan produk'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="btn-press rounded-full border border-[#24301F]/15 bg-[#F6F1E6] px-5 py-2.5 text-xs font-semibold text-[#24301F]"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
