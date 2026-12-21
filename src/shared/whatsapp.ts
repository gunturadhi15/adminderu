import {
  formatIndonesianDate,
  formatRupiah,
  normalizeWhatsAppNumber,
} from './formatters';
import type {
  DeliveryMethod,
  EventCalculatorInput,
  EventTypeRow,
  OrderItemEntry,
  ProductRow,
  PublicQuoteResult,
  QuoteRow,
} from './types';

export interface RegularOrderWhatsAppPayload {
  items: OrderItemEntry[];
  total: number;
  customerName: string;
  deliveryMethod: DeliveryMethod;
  note: string;
}

export function buildRegularOrderWhatsAppMessage(
  payload: RegularOrderWhatsAppPayload,
): string {
  const itemLines = payload.items.map((item) => {
    const sizeText = item.ukuran_label ? ` (${item.ukuran_label})` : '';
    return `- ${item.jumlah}× ${item.nama}${sizeText} (${formatRupiah(item.harga * item.jumlah)})`;
  });

  const cleanName = payload.customerName.trim() || '-';
  const cleanNote = payload.note.trim() || '-';

  return [
    'Halo Deru, saya mau pesan:',
    ...itemLines,
    `Total: ${formatRupiah(payload.total)}`,
    `Nama: ${cleanName}`,
    `Cara terima: ${payload.deliveryMethod}`,
    `Catatan: ${cleanNote}`,
  ].join('\n');
}

export function buildEventQuoteWhatsAppMessage(
  input: EventCalculatorInput,
  result: PublicQuoteResult,
  allProducts: ProductRow[],
  eventTypes: EventTypeRow[],
  customerName?: string,
): string {
  const eventName =
    eventTypes.find((e) => e.id === input.event_type_id)?.nama ??
    (input.event_type_id || 'Belum ditentukan');
  const variantNames = allProducts
    .filter(
      (p) => p.tampil && p.tersedia && input.selected_variant_ids.includes(p.id),
    )
    .map((p) => p.nama);

  const budgetText =
    input.budget && input.budget > 0
      ? formatRupiah(input.budget)
      : 'Belum ditentukan';

  const lines = [
    'Halo Deru, saya ingin menanyakan paket berikut:',
    ...(customerName?.trim() ? [`- Nama: ${customerName.trim()}`] : []),
    `- Acara: ${eventName}`,
    `- Tanggal: ${formatIndonesianDate(input.tanggal_acara)}`,
    `- Jumlah: ${input.jumlah_cup} gelas`,
    `- Varian: ${variantNames.length > 0 ? variantNames.join(', ') : 'Belum dipilih'}`,
    `- Budget: ${budgetText}`,
    `- Kisaran di website: ${result.rangeDisplay}`,
    'Apakah tersedia?',
  ];

  return lines.join('\n');
}

export function buildAdminQuoteReplyWhatsAppMessage(
  quote: QuoteRow,
  eventTypeName: string,
  finalPrice?: number | null,
): string {
  const totalCup = quote.item.reduce((sum, i) => sum + (i.jumlah || 0), 0);
  const itemSummary =
    quote.item.length > 0
      ? quote.item.map((i) => `${i.nama} (${i.jumlah}×)`).join(', ')
      : `${totalCup} gelas`;

  const priceValue = finalPrice ?? quote.harga_final;
  const priceLine =
    priceValue && priceValue > 0
      ? `Harga penawaran final kami: *${formatRupiah(priceValue)}*`
      : `Estimasi kisaran: ${formatRupiah(quote.estimasi_min)} – ${formatRupiah(quote.estimasi_maks)}`;

  return [
    `Halo Kak ${quote.nama || ''}, terima kasih sudah menghubungi Gerai Deru Matcha & Coffee!`.trim(),
    '',
    `Menindaklanjuti permintaan paket ${eventTypeName || 'acara'} untuk tanggal ${formatIndonesianDate(quote.tanggal_acara)} (${totalCup} gelas):`,
    `- Ringkasan varian: ${itemSummary}`,
    `- ${priceLine}`,
    '',
    'Apakah penawaran ini sudah sesuai agar bisa kami jadwalkan?',
  ].join('\n');
}

/**
 * Memastikan nomor WhatsApp memiliki minimal 8 digit agar tautan wa.me valid.
 */
export function hasValidWhatsAppNumber(phone?: string | null): boolean {
  return normalizeWhatsAppNumber(phone ?? '').length >= 8;
}

export function buildWhatsAppUrl(
  message: string,
  phone: string = '6287884632336',
): string {
  const normalized =
    normalizeWhatsAppNumber(phone.trim() || '6287884632336') || '6287884632336';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
