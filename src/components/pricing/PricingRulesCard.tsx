import type {
  AdditionalFee,
  DiscountTier,
  PricingRulesRow,
} from '../../shared';
import { Check, Plus, Save, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { savePricingRules } from '../../services/adminSupabase';

interface PricingRulesCardProps {
  pricingRules: PricingRulesRow;
  onRefresh: () => Promise<void>;
}

/**
 * Pengaturan diskon bertingkat, biaya tambahan, dan pembulatan kalkulator acara.
 */
export function PricingRulesCard({
  pricingRules,
  onRefresh,
}: PricingRulesCardProps) {
  const [rulesDraft, setRulesDraft] = useState<PricingRulesRow | null>(null);
  const activeRules = rulesDraft ?? pricingRules;
  const tiers = activeRules.diskon_bertingkat;
  const fees = activeRules.biaya_tambahan;
  const pembulatan = String(activeRules.pembulatan);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const setTiers = (updater: (prev: DiscountTier[]) => DiscountTier[]) => {
    setRulesDraft((prev) => {
      const base = prev ?? pricingRules;
      return { ...base, diskon_bertingkat: updater(base.diskon_bertingkat) };
    });
  };

  const setFees = (updater: (prev: AdditionalFee[]) => AdditionalFee[]) => {
    setRulesDraft((prev) => {
      const base = prev ?? pricingRules;
      return { ...base, biaya_tambahan: updater(base.biaya_tambahan) };
    });
  };

  const setPembulatan = (nextVal: string) => {
    setRulesDraft((prev) => {
      const base = prev ?? pricingRules;
      return { ...base, pembulatan: Number(nextVal) || 1 };
    });
  };

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError('');

    const cleanTiers = tiers
      .filter((t) => t.min_cup > 0 && t.persen >= 0)
      .map((t) => ({
        min_cup: Math.round(t.min_cup),
        persen: Math.max(0, Math.min(90, Number(t.persen) || 0)),
      }))
      .sort((a, b) => a.min_cup - b.min_cup);

    const uniqueMinCups = new Set(cleanTiers.map((t) => t.min_cup));
    if (uniqueMinCups.size !== cleanTiers.length) {
      setError('Nilai "Min cup" antar tingkat diskon tidak boleh duplikat.');
      return;
    }

    const cleanFees = fees
      .filter((f) => f.label.trim().length > 0)
      .map((f) => ({
        ...f,
        label: f.label.trim(),
        nominal: Math.max(0, Math.round(Number(f.nominal) || 0)),
      }));

    setSaving(true);
    try {
      await savePricingRules({
        id: 1,
        diskon_bertingkat: cleanTiers,
        biaya_tambahan: cleanFees,
        pembulatan: Math.max(1, Number(pembulatan) || 500),
      });
      await onRefresh();
      setRulesDraft(null);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan aturan harga.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="editorial-card space-y-5 rounded-3xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#24301F]/10 pb-3">
        <h2 className="text-base font-bold text-[#24301F]">
          Aturan Hitung Penawaran (<code>pricing_rules</code>)
        </h2>
        <button
          type="submit"
          disabled={saving}
          className="btn-press inline-flex items-center gap-1.5 rounded-full bg-[#4C6B32] px-4 py-2 text-xs font-semibold text-[#FFFDF7] hover:bg-[#3D5727] disabled:opacity-60"
        >
          {saved ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tersimpan</span>
            </>
          ) : (
            <>
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Menyimpan...' : 'Simpan aturan harga'}</span>
            </>
          )}
        </button>
      </div>

      {error ? (
        <p className="text-xs font-semibold text-[#7A4A2B]">{error}</p>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#24301F]">
              Diskon bertingkat berdasarkan total gelas
            </h3>
            <button
              type="button"
              onClick={() =>
                setTiers((prev) => [...prev, { min_cup: 50, persen: 7 }])
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4C6B32]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tambah tingkat</span>
            </button>
          </div>

          <div className="mt-2.5 space-y-2">
            {tiers.map((tier, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <div className="flex-1">
                  <label className="text-[10px] text-[#5A6652]">Min cup</label>
                  <input
                    type="number"
                    min={1}
                    value={tier.min_cup}
                    onChange={(e) =>
                      setTiers((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, min_cup: Number(e.target.value) || 0 }
                            : item,
                        ),
                      )
                    }
                    className="tabular-nums w-full rounded-xl border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-1.5 text-xs font-semibold"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-[10px] text-[#5A6652]">
                    Diskon (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={tier.persen}
                    onChange={(e) =>
                      setTiers((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, persen: Number(e.target.value) || 0 }
                            : item,
                        ),
                      )
                    }
                    className="tabular-nums w-full rounded-xl border border-[#24301F]/15 bg-[#F6F1E6] px-3 py-1.5 text-xs font-semibold"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTiers((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="mt-4 text-xs font-semibold text-[#7A4A2B]"
                >
                  Hapus
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#24301F]">
                Biaya tambahan opsional (ongkir / kemasan)
              </h3>
              <button
                type="button"
                onClick={() =>
                  setFees((prev) => [
                    ...prev,
                    {
                      label: 'Ongkos antar Denpasar',
                      nominal: 15000,
                      jenis: 'tetap',
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#4C6B32]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tambah biaya</span>
              </button>
            </div>

            {fees.length === 0 ? (
              <p className="mt-2 text-xs text-[#5A6652]">
                Tidak ada biaya tambahan aktif.
              </p>
            ) : (
              <div className="mt-2.5 space-y-2">
                {fees.map((fee, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 items-center gap-2"
                  >
                    <input
                      type="text"
                      value={fee.label}
                      onChange={(e) =>
                        setFees((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, label: e.target.value }
                              : item,
                          ),
                        )
                      }
                      placeholder="Label biaya"
                      className="col-span-5 rounded-xl border border-[#24301F]/15 bg-[#F6F1E6] px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      value={fee.nominal}
                      onChange={(e) =>
                        setFees((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? {
                                  ...item,
                                  nominal: Number(e.target.value) || 0,
                                }
                              : item,
                          ),
                        )
                      }
                      className="tabular-nums col-span-3 rounded-xl border border-[#24301F]/15 bg-[#F6F1E6] px-2.5 py-1.5 text-xs"
                    />
                    <select
                      value={fee.jenis}
                      onChange={(e) =>
                        setFees((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? {
                                  ...item,
                                  jenis: e.target.value as 'tetap' | 'per_cup',
                                }
                              : item,
                          ),
                        )
                      }
                      className="col-span-3 rounded-xl border border-[#24301F]/15 bg-[#F6F1E6] px-2 py-1.5 text-xs"
                    >
                      <option value="tetap">Tetap</option>
                      <option value="per_cup">/ cup</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setFees((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Hapus biaya"
                      className="col-span-1 text-[#7A4A2B]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#24301F]">
              Pembulatan hasil estimasi (Rp)
            </label>
            <select
              value={pembulatan}
              onChange={(e) => setPembulatan(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-xs font-semibold"
            >
              <option value="1">Tanpa pembulatan (Rp1)</option>
              <option value="500">Kelipatan Rp500</option>
              <option value="1000">Kelipatan Rp1.000</option>
              <option value="5000">Kelipatan Rp5.000</option>
            </select>
          </div>
        </div>
      </div>
    </form>
  );
}
