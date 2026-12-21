import {
  hasValidWhatsAppNumber,
  sanitizeSafeUrl,
  type StoreSettingsRow,
} from '../../shared';
import { Check, Store } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { saveStoreSettings } from '../../services/adminSupabase';

interface StoreSettingsFormProps {
  storeSettings: StoreSettingsRow;
  isOwner: boolean;
  onRefresh: () => Promise<void>;
}

/**
 * Formulir pengaturan profil, jam buka, dan mode tutup sementara gerai.
 */
export function StoreSettingsForm({
  storeSettings,
  isOwner,
  onRefresh,
}: StoreSettingsFormProps) {
  const [draft, setDraft] = useState<StoreSettingsRow | null>(null);
  const form = draft ?? storeSettings;
  const setForm = (updater: (prev: StoreSettingsRow) => StoreSettingsRow) => {
    setDraft((prev) => updater(prev ?? storeSettings));
  };

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!isOwner) return;
    if (form.whatsapp.trim() && !hasValidWhatsAppNumber(form.whatsapp)) {
      setError('Nomor WhatsApp usaha minimal 8 digit.');
      return;
    }

    const urlChecks: { label: string; value: string }[] = [
      { label: 'Google Maps', value: form.maps_url },
      { label: 'GrabFood', value: form.grabfood_url },
      { label: 'Instagram', value: form.sosmed.instagram ?? '' },
      { label: 'TikTok', value: form.sosmed.tiktok ?? '' },
    ];
    for (const check of urlChecks) {
      if (
        check.value.trim() &&
        !sanitizeSafeUrl(check.value, { autoHttps: true })
      ) {
        setError(`Tautan ${check.label} tidak valid (gunakan URL http/https).`);
        return;
      }
    }

    const normalizedForm: StoreSettingsRow = {
      ...form,
      maps_url: sanitizeSafeUrl(form.maps_url, { autoHttps: true }),
      grabfood_url: sanitizeSafeUrl(form.grabfood_url, { autoHttps: true }),
      sosmed: {
        ...form.sosmed,
        instagram: sanitizeSafeUrl(form.sosmed.instagram, { autoHttps: true }),
        tiktok: sanitizeSafeUrl(form.sosmed.tiktok, { autoHttps: true }),
      },
    };

    setSaving(true);
    setError('');
    try {
      await saveStoreSettings(normalizedForm);
      await onRefresh();
      setDraft(null);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan pengaturan gerai.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="editorial-card space-y-4 rounded-3xl p-5 sm:p-6"
    >
      <div className="flex items-center gap-2 border-b border-[#24301F]/10 pb-3">
        <Store className="h-4 w-4 text-[#4C6B32]" aria-hidden="true" />
        <h2 className="text-base font-bold text-[#24301F]">
          Pengaturan Gerai (<code>store_settings</code>)
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-[#24301F]">
            Nama gerai
          </label>
          <input
            type="text"
            disabled={!isOwner}
            value={form.nama}
            onChange={(e) => setForm((p) => ({ ...p, nama: e.target.value }))}
            className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm disabled:opacity-70"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#24301F]">
            Tagline
          </label>
          <input
            type="text"
            disabled={!isOwner}
            value={form.tagline}
            onChange={(e) =>
              setForm((p) => ({ ...p, tagline: e.target.value }))
            }
            className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm disabled:opacity-70"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[#24301F]">
            Alamat gerai
          </label>
          <textarea
            rows={2}
            disabled={!isOwner}
            value={form.alamat}
            onChange={(e) => setForm((p) => ({ ...p, alamat: e.target.value }))}
            className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm disabled:opacity-70"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#24301F]">
            Jam buka (WITA)
          </label>
          <input
            type="time"
            disabled={!isOwner}
            value={form.jam_buka.slice(0, 5)}
            onChange={(e) =>
              setForm((p) => ({ ...p, jam_buka: e.target.value }))
            }
            className="tabular-nums mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm disabled:opacity-70"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#24301F]">
            Jam tutup (WITA)
          </label>
          <input
            type="time"
            disabled={!isOwner}
            value={form.jam_tutup.slice(0, 5)}
            onChange={(e) =>
              setForm((p) => ({ ...p, jam_tutup: e.target.value }))
            }
            className="tabular-nums mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm disabled:opacity-70"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#24301F]">
            Nomor WhatsApp usaha
          </label>
          <input
            type="text"
            disabled={!isOwner}
            value={form.whatsapp}
            onChange={(e) =>
              setForm((p) => ({ ...p, whatsapp: e.target.value }))
            }
            placeholder="087884632336"
            className="tabular-nums mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm disabled:opacity-70"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#24301F]">
            Tautan Google Maps
          </label>
          <input
            type="url"
            disabled={!isOwner}
            value={form.maps_url}
            onChange={(e) =>
              setForm((p) => ({ ...p, maps_url: e.target.value }))
            }
            className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm disabled:opacity-70"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#24301F]">
            Nama di GrabFood
          </label>
          <input
            type="text"
            disabled={!isOwner}
            value={form.grabfood_name}
            onChange={(e) =>
              setForm((p) => ({ ...p, grabfood_name: e.target.value }))
            }
            className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm disabled:opacity-70"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#24301F]">
            Tautan GrabFood (opsional)
          </label>
          <input
            type="url"
            disabled={!isOwner}
            value={form.grabfood_url}
            onChange={(e) =>
              setForm((p) => ({ ...p, grabfood_url: e.target.value }))
            }
            placeholder="https://food.grab.com/..."
            className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm disabled:opacity-70"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[#24301F]">
            Teks sambutan
          </label>
          <input
            type="text"
            disabled={!isOwner}
            value={form.teks_sambutan}
            onChange={(e) =>
              setForm((p) => ({ ...p, teks_sambutan: e.target.value }))
            }
            className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm disabled:opacity-70"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#24301F]">
            Tautan Instagram (opsional)
          </label>
          <input
            type="text"
            disabled={!isOwner}
            value={form.sosmed.instagram ?? ''}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                sosmed: { ...p.sosmed, instagram: e.target.value },
              }))
            }
            placeholder="https://instagram.com/..."
            className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm disabled:opacity-70"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#24301F]">
            Tautan TikTok (opsional)
          </label>
          <input
            type="text"
            disabled={!isOwner}
            value={form.sosmed.tiktok ?? ''}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                sosmed: { ...p.sosmed, tiktok: e.target.value },
              }))
            }
            placeholder="https://tiktok.com/@..."
            className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm disabled:opacity-70"
          />
        </div>

        <div className="rounded-2xl border border-[#7A4A2B]/20 bg-[#F3E9D2]/60 p-4 sm:col-span-2">
          <label className="inline-flex items-center gap-2.5 text-sm font-bold text-[#24301F]">
            <input
              type="checkbox"
              disabled={!isOwner}
              checked={form.tutup_sementara}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  tutup_sementara: e.target.checked,
                }))
              }
              className="h-4 w-4 accent-[#7A4A2B]"
            />
            <span>Aktifkan mode &ldquo;Tutup Sementara&rdquo;</span>
          </label>
          <input
            type="text"
            disabled={!isOwner}
            value={form.pesan_tutup_sementara}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                pesan_tutup_sementara: e.target.value,
              }))
            }
            placeholder="Pesan banner yang tampil di web utama saat tutup sementara"
            className="mt-2 w-full rounded-xl border border-[#24301F]/15 bg-[#FFFDF7] px-3 py-2 text-xs disabled:opacity-70"
          />
        </div>
      </div>

      {error ? (
        <p className="text-xs font-semibold text-[#7A4A2B]">{error}</p>
      ) : null}

      {isOwner ? (
        <button
          type="submit"
          disabled={saving}
          className="btn-press inline-flex items-center gap-1.5 rounded-full bg-[#4C6B32] px-5 py-2.5 text-xs font-semibold text-[#FFFDF7] hover:bg-[#3D5727] disabled:opacity-60"
        >
          {saved ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pengaturan tersimpan</span>
            </>
          ) : (
            <span>{saving ? 'Menyimpan...' : 'Simpan pengaturan gerai'}</span>
          )}
        </button>
      ) : null}
    </form>
  );
}
