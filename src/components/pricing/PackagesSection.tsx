import {
  formatRupiah,
  type AdminRole,
  type PackageItemEntry,
  type PackageRow,
  type ProductRow,
} from '../../shared';
import { Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { deletePackage, savePackage } from '../../services/adminSupabase';

interface PackagesSectionProps {
  packages: PackageRow[];
  products: ProductRow[];
  role: AdminRole;
  onRefresh: () => Promise<void>;
}

/**
 * Manajemen paket acara siap pakai dengan harga tetap.
 */
export function PackagesSection({
  packages,
  products,
  role,
  onRefresh,
}: PackagesSectionProps) {
  const defaultProductId = products[0]?.id ?? '';
  const [pkgId, setPkgId] = useState<string | undefined>(undefined);
  const [pkgName, setPkgName] = useState('');
  const [pkgDesc, setPkgDesc] = useState('');
  const [pkgPrice, setPkgPrice] = useState('300000');
  const [pkgActive, setPkgActive] = useState(true);
  const [pkgItems, setPkgItems] = useState<PackageItemEntry[]>([
    { product_id: defaultProductId, jumlah: 20 },
  ]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  function resetForm() {
    setPkgId(undefined);
    setPkgName('');
    setPkgDesc('');
    setPkgPrice('300000');
    setPkgActive(true);
    setPkgItems([{ product_id: products[0]?.id ?? '', jumlah: 20 }]);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!pkgName.trim()) {
      setIsError(true);
      setMessage('Nama paket wajib diisi.');
      return;
    }
    const validItems = pkgItems.filter((i) => i.product_id && i.jumlah > 0);
    if (validItems.length === 0) {
      setIsError(true);
      setMessage('Minimal harus ada 1 varian item dengan jumlah > 0.');
      return;
    }

    setBusy(true);
    setMessage('');
    setIsError(false);
    try {
      await savePackage({
        id: pkgId,
        nama: pkgName.trim(),
        deskripsi: pkgDesc.trim(),
        item: validItems,
        harga_paket: Math.max(0, Math.round(Number(pkgPrice) || 0)),
        aktif: pkgActive,
      });
      await onRefresh();
      resetForm();
      setMessage('Paket tersimpan.');
    } catch (err) {
      setIsError(true);
      setMessage(err instanceof Error ? err.message : 'Gagal menyimpan paket.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(pkg: PackageRow) {
    if (role !== 'owner') return;
    if (!window.confirm(`Hapus paket "${pkg.nama}"?`)) return;
    setBusy(true);
    setMessage('');
    setIsError(false);
    try {
      await deletePackage(pkg.id);
      if (pkgId === pkg.id) resetForm();
      await onRefresh();
      setMessage('Paket dihapus.');
    } catch (err) {
      setIsError(true);
      setMessage(err instanceof Error ? err.message : 'Gagal menghapus paket.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSave}
        className="editorial-card space-y-3 rounded-3xl p-5 lg:col-span-5"
      >
        <h2 className="text-sm font-bold text-[#24301F]">
          {pkgId
            ? 'Ubah Paket Siap Pakai'
            : 'Tambah Paket Siap Pakai (Opsional)'}
        </h2>
        <input
          type="text"
          required
          value={pkgName}
          onChange={(e) => setPkgName(e.target.value)}
          placeholder="Nama paket (mis. Paket Hemat 20 Cup)"
          className="w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm"
        />
        <textarea
          rows={2}
          value={pkgDesc}
          onChange={(e) => setPkgDesc(e.target.value)}
          placeholder="Deskripsi paket"
          className="w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm"
        />
        <input
          type="number"
          min={0}
          value={pkgPrice}
          onChange={(e) => setPkgPrice(e.target.value)}
          placeholder="Harga paket tetap (Rp)"
          className="tabular-nums w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm"
        />

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Kombinasi varian:</span>
            <button
              type="button"
              onClick={() =>
                setPkgItems((prev) => [
                  ...prev,
                  { product_id: products[0]?.id ?? '', jumlah: 10 },
                ])
              }
              className="text-xs font-semibold text-[#4C6B32]"
            >
              + Item
            </button>
          </div>
          {pkgItems.map((it, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <select
                value={it.product_id}
                onChange={(e) =>
                  setPkgItems((prev) =>
                    prev.map((row, i) =>
                      i === idx ? { ...row, product_id: e.target.value } : row,
                    ),
                  )
                }
                className="flex-1 rounded-xl border border-[#24301F]/15 bg-[#F6F1E6] px-2.5 py-1.5 text-xs"
              >
                {it.product_id &&
                !products.some((p) => p.id === it.product_id) ? (
                  <option value={it.product_id}>(Produk sudah dihapus)</option>
                ) : null}
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={it.jumlah}
                onChange={(e) =>
                  setPkgItems((prev) =>
                    prev.map((row, i) =>
                      i === idx
                        ? { ...row, jumlah: Number(e.target.value) || 0 }
                        : row,
                    ),
                  )
                }
                className="tabular-nums w-20 rounded-xl border border-[#24301F]/15 bg-[#F6F1E6] px-2.5 py-1.5 text-xs"
              />
              {pkgItems.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setPkgItems((prev) => prev.filter((_, i) => i !== idx))
                  }
                  aria-label="Hapus varian dari paket"
                  className="text-[#7A4A2B]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={pkgActive}
            onChange={(e) => setPkgActive(e.target.checked)}
            className="h-4 w-4 accent-[#4C6B32]"
          />
          <span>Aktif</span>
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
            {busy ? 'Menyimpan...' : 'Simpan paket'}
          </button>
          {pkgId ? (
            <button
              type="button"
              onClick={resetForm}
              className="btn-press rounded-full border border-[#24301F]/15 px-4 py-2 text-xs font-semibold"
            >
              Batal
            </button>
          ) : null}
        </div>
      </form>

      <div className="space-y-2.5 lg:col-span-7">
        {packages.map((pkg) => (
          <div
            key={pkg.id}
            className="editorial-card flex items-center justify-between gap-3 rounded-3xl p-4"
          >
            <div>
              <p className="text-sm font-bold text-[#24301F]">{pkg.nama}</p>
              <p className="tabular-nums text-xs font-semibold text-[#7A4A2B]">
                {formatRupiah(pkg.harga_paket)} ·{' '}
                {pkg.aktif ? 'Aktif' : 'Nonaktif'}
              </p>
              <p className="text-xs text-[#5A6652]">{pkg.deskripsi}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setPkgId(pkg.id);
                  setPkgName(pkg.nama);
                  setPkgDesc(pkg.deskripsi);
                  setPkgPrice(String(pkg.harga_paket));
                  setPkgActive(pkg.aktif);
                  setPkgItems(
                    pkg.item.length > 0
                      ? pkg.item
                      : [{ product_id: products[0]?.id ?? '', jumlah: 20 }],
                  );
                  setMessage('');
                  setIsError(false);
                }}
                className="btn-press rounded-full border border-[#24301F]/15 px-3 py-1.5 text-xs font-semibold"
              >
                Edit
              </button>
              {role === 'owner' ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDelete(pkg)}
                  aria-label={`Hapus ${pkg.nama}`}
                  className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#7A4A2B]/25 text-[#7A4A2B]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
