import type { AdminRole, CategoryRow, ProductRow } from '../../shared';
import { FolderOpen, Pencil, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { deleteCategory, saveCategory } from '../../services/adminSupabase';

interface CategoriesSubViewProps {
  categories: CategoryRow[];
  products: ProductRow[];
  role: AdminRole;
  onRefresh: () => Promise<void>;
}

/**
 * Manajemen daftar kategori menu beserta proteksi hapus jika masih dipakai produk.
 */
export function CategoriesSubView({
  categories,
  products,
  role,
  onRefresh,
}: CategoriesSubViewProps) {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [order, setOrder] = useState(String(categories.length + 1));
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  function resetForm() {
    setEditingId(undefined);
    setName('');
    setOrder(String(categories.length + 1));
    setActive(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setIsError(true);
      setMessage('Nama kategori wajib diisi.');
      return;
    }
    setBusy(true);
    setMessage('');
    setIsError(false);
    try {
      await saveCategory({
        id: editingId,
        nama: name.trim(),
        urutan: Math.max(1, Math.round(Number(order) || 1)),
        aktif: active,
      });
      await onRefresh();
      resetForm();
      setMessage('Kategori tersimpan.');
    } catch (err) {
      setIsError(true);
      setMessage(
        err instanceof Error ? err.message : 'Gagal menyimpan kategori.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(cat: CategoryRow) {
    if (role !== 'owner') return;
    const stillUsed = products.some((p) => p.category_id === cat.id);
    if (stillUsed) {
      setIsError(true);
      setMessage(
        `Kategori "${cat.nama}" masih dipakai oleh produk. Pindahkan atau hapus produknya dulu.`,
      );
      return;
    }
    if (!window.confirm(`Hapus kategori "${cat.nama}"?`)) return;

    setBusy(true);
    setMessage('');
    setIsError(false);
    try {
      await deleteCategory(cat.id);
      if (editingId === cat.id) resetForm();
      await onRefresh();
      setMessage('Kategori dihapus.');
    } catch (err) {
      setIsError(true);
      setMessage(
        err instanceof Error ? err.message : 'Gagal menghapus kategori.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="editorial-card rounded-3xl p-5 lg:col-span-5"
      >
        <div className="flex items-center gap-2">
          <FolderOpen className="h-4 w-4 text-[#4C6B32]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#24301F]">
            {editingId ? 'Ubah Kategori' : 'Tambah Kategori'}
          </h2>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-[#24301F]">
              Nama kategori
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Non-Coffee"
              className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#24301F]">
              Urutan
            </label>
            <input
              type="number"
              min={1}
              value={order}
              onChange={(e) => setOrder(e.target.value)}
              className="tabular-nums mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#24301F]">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="h-4 w-4 accent-[#4C6B32]"
            />
            <span>Kategori aktif</span>
          </label>

          {message ? (
            <p
              className={`text-xs font-semibold ${
                isError ? 'text-[#7A4A2B]' : 'text-[#4C6B32]'
              }`}
            >
              {message}
            </p>
          ) : null}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="btn-press rounded-full bg-[#4C6B32] px-4 py-2 text-xs font-semibold text-[#FFFDF7] disabled:opacity-60"
            >
              {busy ? 'Menyimpan...' : 'Simpan kategori'}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="btn-press rounded-full border border-[#24301F]/15 px-4 py-2 text-xs font-semibold"
              >
                Batal
              </button>
            ) : null}
          </div>
        </div>
      </form>

      <div className="space-y-3 lg:col-span-7">
        {categories.map((cat) => {
          const count = products.filter((p) => p.category_id === cat.id).length;
          return (
            <div
              key={cat.id}
              className="editorial-card flex items-center justify-between gap-3 rounded-3xl p-4"
            >
              <div>
                <p className="text-sm font-bold text-[#24301F]">{cat.nama}</p>
                <p className="text-xs text-[#5A6652]">
                  Urutan #{cat.urutan} · {count} produk ·{' '}
                  {cat.aktif ? 'Aktif' : 'Nonaktif'}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setEditingId(cat.id);
                    setName(cat.nama);
                    setOrder(String(cat.urutan));
                    setActive(cat.aktif);
                    setMessage('');
                    setIsError(false);
                  }}
                  aria-label={`Edit ${cat.nama}`}
                  className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#24301F]/15 bg-[#F6F1E6]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {role === 'owner' ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDelete(cat)}
                    aria-label={`Hapus ${cat.nama}`}
                    className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#7A4A2B]/25 bg-[#F6F1E6] text-[#7A4A2B]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
