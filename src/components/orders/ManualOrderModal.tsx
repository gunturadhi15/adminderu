import {
  formatRupiah,
  resolveOrderUnitPrice,
  type DeliveryMethod,
  type OrderMethod,
  type OrderStatus,
  type PaymentStatus,
  type ProductRow,
} from '../../shared';
import { Plus, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createManualAdminOrder } from '../../services/adminSupabase';

interface ManualOrderLine {
  productId: string;
  ukuranLabel: string;
  jumlah: number;
}

interface ManualOrderModalProps {
  products: ProductRow[];
  actorName: string;
  onClose: () => void;
  onCreated: () => Promise<void>;
}

/**
 * Formulir pencatatan pesanan manual untuk order WA langsung atau kasir gerai.
 */
export function ManualOrderModal({
  products,
  actorName,
  onClose,
  onCreated,
}: ManualOrderModalProps) {
  const orderableProducts = useMemo(
    () => products.filter((p) => p.tampil && p.tersedia),
    [products],
  );

  const [nama, setNama] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [metode, setMetode] = useState<OrderMethod>('whatsapp');
  const [caraTerima, setCaraTerima] =
    useState<DeliveryMethod>('Ambil di gerai');
  const [catatan, setCatatan] = useState('');
  const [initialStatus, setInitialStatus] =
    useState<OrderStatus>('dikonfirmasi');
  const [initialPayment, setInitialPayment] =
    useState<PaymentStatus>('belum_bayar');
  const [lines, setLines] = useState<ManualOrderLine[]>(() =>
    orderableProducts[0]
      ? [
          {
            productId: orderableProducts[0].id,
            ukuranLabel: orderableProducts[0].ukuran[0]?.label ?? '',
            jumlah: 1,
          },
        ]
      : [],
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !submitting) onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  const productMap = useMemo(
    () => new Map(orderableProducts.map((p) => [p.id, p])),
    [orderableProducts],
  );

  const estimatedTotal = useMemo(() => {
    let sum = 0;
    for (const line of lines) {
      const prod = productMap.get(line.productId);
      if (!prod || line.jumlah <= 0) continue;
      const { unitPrice } = resolveOrderUnitPrice(prod, line.ukuranLabel);
      sum += unitPrice * line.jumlah;
    }
    return sum;
  }, [lines, productMap]);

  function handleChangeProduct(idx: number, nextProductId: string) {
    const nextProd = productMap.get(nextProductId);
    setLines((prev) =>
      prev.map((row, i) =>
        i === idx
          ? {
              ...row,
              productId: nextProductId,
              ukuranLabel: nextProd?.ukuran[0]?.label ?? '',
            }
          : row,
      ),
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!nama.trim()) {
      setError('Nama pelanggan wajib diisi.');
      return;
    }
    const validLines = lines.filter((l) => l.productId && l.jumlah > 0);
    if (validLines.length === 0) {
      setError('Pilih minimal 1 menu dengan jumlah >= 1.');
      return;
    }
    if (validLines.length > 50) {
      setError('Maksimal 50 baris item per pesanan.');
      return;
    }
    const invalidQtyLine = validLines.find(
      (l) => !Number.isFinite(l.jumlah) || Math.round(l.jumlah) < 1 || Math.round(l.jumlah) > 1000,
    );
    if (invalidQtyLine) {
      setError('Jumlah tiap item harus antara 1 dan 1.000 gelas.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await createManualAdminOrder({
        nama: nama.trim(),
        whatsapp: whatsapp.trim(),
        item: validLines.map((l) => ({
          product_id: l.productId,
          jumlah: Math.max(1, Math.round(l.jumlah)),
          ...(l.ukuranLabel ? { ukuran_label: l.ukuranLabel } : {}),
        })),
        metode,
        cara_terima: caraTerima,
        catatan: catatan.trim(),
        initialStatus,
        initialPayment,
        actorName,
      });
      await onCreated();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal mencatat pesanan manual.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Catat pesanan manual"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2B18]/70 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-[#FFFDF7] p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#24301F]/10 pb-3">
          <div>
            <h2 className="text-base font-bold text-[#24301F]">
              Catat Pesanan Manual (WA / Kasir)
            </h2>
            <p className="text-xs text-[#5A6652]">
              Untuk pelanggan yang chat WA langsung tanpa lewat form web.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form pesanan manual"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1F2B18] text-[#FFFDF7]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {orderableProducts.length === 0 ? (
          <p className="py-6 text-center text-xs font-semibold text-[#7A4A2B]">
            Belum ada produk aktif dan tersedia untuk dicatat.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#24301F]">
                  Nama pelanggan *
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Mis. Kak Budi"
                  className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#24301F]">
                  Nomor WhatsApp (opsional)
                </label>
                <input
                  type="tel"
                  maxLength={30}
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#24301F]">
                  Daftar minuman
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setLines((prev) => [
                      ...prev,
                      {
                        productId: orderableProducts[0].id,
                        ukuranLabel: orderableProducts[0].ukuran[0]?.label ?? '',
                        jumlah: 1,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#4C6B32]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tambah menu</span>
                </button>
              </div>

              {lines.map((line, idx) => {
                const prod = productMap.get(line.productId);
                const sizes = prod?.ukuran ?? [];
                return (
                  <div
                    key={idx}
                    className="grid grid-cols-12 items-center gap-2 rounded-2xl bg-[#F6F1E6] p-2.5"
                  >
                    <select
                      value={line.productId}
                      onChange={(e) => handleChangeProduct(idx, e.target.value)}
                      className="col-span-6 rounded-xl border border-[#24301F]/15 bg-[#FFFDF7] px-2.5 py-1.5 text-xs font-medium"
                    >
                      {orderableProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nama} ({formatRupiah(p.harga_min)})
                        </option>
                      ))}
                    </select>

                    {sizes.length > 0 ? (
                      <select
                        value={line.ukuranLabel}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, ukuranLabel: e.target.value }
                                : row,
                            ),
                          )
                        }
                        className="col-span-3 rounded-xl border border-[#24301F]/15 bg-[#FFFDF7] px-2 py-1.5 text-xs"
                      >
                        {sizes.map((s) => (
                          <option key={s.label} value={s.label}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="col-span-3 text-center text-[11px] text-[#5A6652]">
                        Standar
                      </span>
                    )}

                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={line.jumlah}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, jumlah: Number(e.target.value) || 0 }
                              : row,
                          ),
                        )
                      }
                      className="tabular-nums col-span-2 rounded-xl border border-[#24301F]/15 bg-[#FFFDF7] px-2 py-1.5 text-center text-xs font-semibold"
                    />

                    {lines.length > 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setLines((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Hapus item"
                        className="col-span-1 flex justify-center text-[#7A4A2B]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-[11px] font-semibold text-[#5A6652]">
                  Saluran
                </label>
                <select
                  value={metode}
                  onChange={(e) => setMetode(e.target.value as OrderMethod)}
                  className="mt-1 w-full rounded-xl border border-[#24301F]/15 bg-[#F6F1E6] px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="whatsapp">WhatsApp</option>
                  <option value="web">Kasir / Web</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5A6652]">
                  Cara terima
                </label>
                <select
                  value={caraTerima}
                  onChange={(e) =>
                    setCaraTerima(e.target.value as DeliveryMethod)
                  }
                  className="mt-1 w-full rounded-xl border border-[#24301F]/15 bg-[#F6F1E6] px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="Ambil di gerai">Ambil di gerai</option>
                  <option value="Diantar">Diantar</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5A6652]">
                  Status awal
                </label>
                <select
                  value={initialStatus}
                  onChange={(e) =>
                    setInitialStatus(e.target.value as OrderStatus)
                  }
                  className="mt-1 w-full rounded-xl border border-[#24301F]/15 bg-[#F6F1E6] px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="baru">baru</option>
                  <option value="dikonfirmasi">dikonfirmasi</option>
                  <option value="diproses">diproses</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5A6652]">
                  Pembayaran
                </label>
                <select
                  value={initialPayment}
                  onChange={(e) =>
                    setInitialPayment(e.target.value as PaymentStatus)
                  }
                  className="mt-1 w-full rounded-xl border border-[#24301F]/15 bg-[#F6F1E6] px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="belum_bayar">Belum bayar</option>
                  <option value="lunas">Lunas</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#24301F]">
                Catatan pesanan (opsional)
              </label>
              <input
                type="text"
                maxLength={500}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Mis. Es sedikit, kurang manis"
                className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2 text-xs"
              />
            </div>

            {error ? (
              <p className="text-xs font-semibold text-[#7A4A2B]">{error}</p>
            ) : null}

            <div className="flex items-center justify-between border-t border-[#24301F]/10 pt-3">
              <div>
                <p className="text-[11px] text-[#5A6652]">Estimasi total</p>
                <p className="tabular-nums text-base font-extrabold text-[#7A4A2B]">
                  {formatRupiah(estimatedTotal)}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-press rounded-full border border-[#24301F]/15 px-4 py-2 text-xs font-semibold text-[#24301F]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-press rounded-full bg-[#4C6B32] px-5 py-2 text-xs font-semibold text-[#FFFDF7] hover:bg-[#3D5727] disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan pesanan'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
