import {
  ASSETS_PATHS,
  sanitizeSafeUrl,
  uploadProductImageToSupabase,
  type AdminRole,
  type BannerRow,
} from '../../shared';
import { Image as ImageIcon, Pencil, Trash2, Upload } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { deleteBanner, saveBanner } from '../../services/adminSupabase';

interface BannersSubViewProps {
  banners: BannerRow[];
  role: AdminRole;
  onRefresh: () => Promise<void>;
}

/**
 * Manajemen banner promo beranda yang tampil di web utama.
 */
export function BannersSubView({
  banners,
  role,
  onRefresh,
}: BannersSubViewProps) {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [judul, setJudul] = useState('');
  const [gambarUrl, setGambarUrl] = useState('');
  const [tautan, setTautan] = useState('');
  const [mulai, setMulai] = useState('');
  const [selesai, setSelesai] = useState('');
  const [aktif, setAktif] = useState(true);
  const [urutan, setUrutan] = useState(String(banners.length + 1));
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  function resetForm() {
    setEditingId(undefined);
    setJudul('');
    setGambarUrl('');
    setTautan('');
    setMulai('');
    setSelesai('');
    setAktif(true);
    setUrutan(String(banners.length + 1));
  }

  async function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setMessage('');
    setIsError(false);
    try {
      const res = await uploadProductImageToSupabase(file, 'banners');
      setGambarUrl(res.publicUrl);
      setMessage('Gambar banner diunggah.');
    } catch (err) {
      setIsError(true);
      setMessage(
        err instanceof Error ? err.message : 'Gagal mengunggah gambar banner.',
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!judul.trim() || !gambarUrl.trim()) {
      setIsError(true);
      setMessage('Judul dan gambar banner wajib diisi.');
      return;
    }
    if (mulai && selesai && mulai > selesai) {
      setIsError(true);
      setMessage('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.');
      return;
    }
    const rawLink = tautan.trim();
    const safeLink = rawLink
      ? sanitizeSafeUrl(rawLink, { allowRelative: true, autoHttps: true })
      : '';
    if (rawLink && !safeLink) {
      setIsError(true);
      setMessage('Tautan banner harus berupa URL http/https atau anchor (#menu).');
      return;
    }
    setBusy(true);
    setMessage('');
    setIsError(false);
    try {
      await saveBanner({
        id: editingId,
        judul: judul.trim(),
        gambar_url: gambarUrl.trim(),
        tautan: safeLink,
        mulai: mulai || null,
        selesai: selesai || null,
        aktif,
        urutan: Math.max(1, Math.round(Number(urutan) || 1)),
      });
      await onRefresh();
      resetForm();
      setMessage('Banner tersimpan.');
    } catch (err) {
      setIsError(true);
      setMessage(
        err instanceof Error ? err.message : 'Gagal menyimpan banner.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(b: BannerRow) {
    if (role !== 'owner') return;
    if (!window.confirm(`Hapus banner "${b.judul}"?`)) return;
    setBusy(true);
    setMessage('');
    setIsError(false);
    try {
      await deleteBanner(b.id);
      if (editingId === b.id) resetForm();
      await onRefresh();
      setMessage('Banner dihapus.');
    } catch (err) {
      setIsError(true);
      setMessage(
        err instanceof Error ? err.message : 'Gagal menghapus banner.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="editorial-card space-y-3 rounded-3xl p-5 lg:col-span-5"
      >
        <div className="flex items-center gap-2">
          <ImageIcon className="h-4 w-4 text-[#4C6B32]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#24301F]">
            {editingId ? 'Ubah Banner Promo' : 'Tambah Banner Promo'}
          </h2>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#24301F]">
            Judul banner
          </label>
          <input
            type="text"
            required
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            placeholder="Contoh: Promo Gathering Akhir Tahun"
            className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#24301F]">
            Gambar banner (URL atau unggah)
          </label>
          <div className="mt-1 flex gap-2">
            <label className="btn-press inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#24301F]/20 bg-[#F6F1E6] px-3 py-2 text-xs font-semibold">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{uploading ? 'Mengunggah...' : 'Unggah'}</span>
              <input
                type="file"
                accept="image/*"
                disabled={uploading || busy}
                onChange={(e) => void handleUpload(e)}
                className="sr-only"
              />
            </label>
            <input
              type="text"
              required
              value={gambarUrl}
              onChange={(e) => setGambarUrl(e.target.value)}
              placeholder="https://..."
              className="flex-1 rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#24301F]">
            Tautan (opsional)
          </label>
          <input
            type="text"
            value={tautan}
            onChange={(e) => setTautan(e.target.value)}
            placeholder="#paket-acara"
            className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#24301F]">
              Mulai
            </label>
            <input
              type="date"
              value={mulai}
              onChange={(e) => setMulai(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#24301F]">
              Selesai
            </label>
            <input
              type="date"
              value={selesai}
              onChange={(e) => setSelesai(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={aktif}
              onChange={(e) => setAktif(e.target.checked)}
              className="h-4 w-4 accent-[#4C6B32]"
            />
            <span>Aktif tampil</span>
          </label>
          <input
            type="number"
            min={1}
            value={urutan}
            onChange={(e) => setUrutan(e.target.value)}
            aria-label="Urutan banner"
            className="tabular-nums w-20 rounded-xl border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-1.5 text-xs"
          />
        </div>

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
            disabled={busy || uploading}
            className="btn-press rounded-full bg-[#4C6B32] px-4 py-2 text-xs font-semibold text-[#FFFDF7] disabled:opacity-60"
          >
            {busy ? 'Menyimpan...' : 'Simpan banner'}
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
      </form>

      <div className="space-y-3 lg:col-span-7">
        {banners.length === 0 ? (
          <div className="editorial-card rounded-3xl border-dashed p-8 text-center text-xs text-[#5A6652]">
            Belum ada banner promo. Tambahkan dari formulir di samping.
          </div>
        ) : (
          banners.map((b) => (
            <div
              key={b.id}
              className="editorial-card flex items-center justify-between gap-3 rounded-3xl p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={b.gambar_url || ASSETS_PATHS.menuPlaceholder}
                  alt={b.judul}
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (!img.dataset.fallbackApplied) {
                      img.dataset.fallbackApplied = 'true';
                      img.src = ASSETS_PATHS.menuPlaceholder;
                    }
                  }}
                  className="h-14 w-24 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#24301F]">
                    {b.judul}
                  </p>
                  <p className="text-xs text-[#5A6652]">
                    {b.aktif ? 'Aktif' : 'Nonaktif'} · Urutan #{b.urutan}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setEditingId(b.id);
                    setJudul(b.judul);
                    setGambarUrl(b.gambar_url);
                    setTautan(b.tautan);
                    setMulai(b.mulai ?? '');
                    setSelesai(b.selesai ?? '');
                    setAktif(b.aktif);
                    setUrutan(String(b.urutan));
                    setMessage('');
                    setIsError(false);
                  }}
                  aria-label={`Edit ${b.judul}`}
                  className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#24301F]/15 bg-[#F6F1E6]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {role === 'owner' ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDelete(b)}
                    aria-label={`Hapus ${b.judul}`}
                    className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#7A4A2B]/25 bg-[#F6F1E6] text-[#7A4A2B]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
