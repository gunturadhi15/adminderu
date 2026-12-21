import type { AdminRole, EventTypeRow } from '../../shared';
import { Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { deleteEventType, saveEventType } from '../../services/adminSupabase';

interface EventTypesSectionProps {
  eventTypes: EventTypeRow[];
  role: AdminRole;
  onRefresh: () => Promise<void>;
}

/**
 * Manajemen jenis acara (Arisan, Rapat, Pernikahan, dll.) beserta batas minimal cup.
 */
export function EventTypesSection({
  eventTypes,
  role,
  onRefresh,
}: EventTypesSectionProps) {
  const [evId, setEvId] = useState<string | undefined>(undefined);
  const [evName, setEvName] = useState('');
  const [evMinCup, setEvMinCup] = useState('20');
  const [evNote, setEvNote] = useState('');
  const [evActive, setEvActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  function resetForm() {
    setEvId(undefined);
    setEvName('');
    setEvMinCup('20');
    setEvNote('');
    setEvActive(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!evName.trim()) {
      setIsError(true);
      setMessage('Nama jenis acara wajib diisi.');
      return;
    }
    const parsedMinCup = Math.round(Number(evMinCup));
    if (!Number.isFinite(parsedMinCup) || parsedMinCup < 1 || parsedMinCup > 100000) {
      setIsError(true);
      setMessage('Minimal cup harus antara 1 dan 100.000.');
      return;
    }
    setBusy(true);
    setMessage('');
    setIsError(false);
    try {
      await saveEventType({
        id: evId,
        nama: evName.trim(),
        min_cup: parsedMinCup,
        catatan: evNote.trim(),
        aktif: evActive,
      });
      await onRefresh();
      resetForm();
      setMessage('Jenis acara tersimpan.');
    } catch (err) {
      setIsError(true);
      setMessage(
        err instanceof Error ? err.message : 'Gagal menyimpan jenis acara.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(ev: EventTypeRow) {
    if (role !== 'owner') return;
    if (!window.confirm(`Hapus jenis acara "${ev.nama}"?`)) return;
    setBusy(true);
    setMessage('');
    setIsError(false);
    try {
      await deleteEventType(ev.id);
      if (evId === ev.id) resetForm();
      await onRefresh();
      setMessage('Jenis acara dihapus.');
    } catch (err) {
      setIsError(true);
      setMessage(
        err instanceof Error ? err.message : 'Gagal menghapus jenis acara.',
      );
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
          {evId ? 'Ubah Jenis Acara' : 'Tambah Jenis Acara'}
        </h2>
        <input
          type="text"
          required
          value={evName}
          onChange={(e) => setEvName(e.target.value)}
          placeholder="Contoh: Arisan / Rapat kantor"
          className="w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm"
        />
        <input
          type="number"
          min={1}
          value={evMinCup}
          onChange={(e) => setEvMinCup(e.target.value)}
          placeholder="Minimal cup (mis. 20)"
          className="tabular-nums w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm"
        />
        <textarea
          rows={2}
          value={evNote}
          onChange={(e) => setEvNote(e.target.value)}
          placeholder="Catatan singkat"
          className="w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm"
        />
        <label className="inline-flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={evActive}
            onChange={(e) => setEvActive(e.target.checked)}
            className="h-4 w-4 accent-[#4C6B32]"
          />
          <span>Aktif tampil di kalkulator</span>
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
            {busy ? 'Menyimpan...' : 'Simpan jenis acara'}
          </button>
          {evId ? (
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
        {eventTypes.map((ev) => (
          <div
            key={ev.id}
            className="editorial-card flex items-center justify-between gap-3 rounded-3xl p-4"
          >
            <div>
              <p className="text-sm font-bold text-[#24301F]">{ev.nama}</p>
              <p className="text-xs text-[#5A6652]">
                Min. {ev.min_cup} cup · {ev.aktif ? 'Aktif' : 'Nonaktif'}
                {ev.catatan ? ` · ${ev.catatan}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setEvId(ev.id);
                  setEvName(ev.nama);
                  setEvMinCup(String(ev.min_cup));
                  setEvNote(ev.catatan);
                  setEvActive(ev.aktif);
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
                  onClick={() => void handleDelete(ev)}
                  aria-label={`Hapus ${ev.nama}`}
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
