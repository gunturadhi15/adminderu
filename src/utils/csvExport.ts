import { formatWitaDateTime, getWitaDateKey, type OrderRow } from '../shared';

function escapeCsvCell(value: string | number): string {
  const text = String(value ?? '');
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function exportOrdersToCsv(
  orders: OrderRow[],
  filenamePrefix = 'rekap-pesanan-deru',
): void {
  const headers = [
    'ID Pesanan',
    'Waktu (WITA)',
    'Nama Pelanggan',
    'WhatsApp',
    'Metode',
    'Cara Terima',
    'Daftar Item',
    'Total (Rp)',
    'Status Pesanan',
    'Status Bayar',
    'Catatan',
  ];

  const rows = orders.map((o) => {
    const itemsText = o.item
      .map(
        (i) =>
          `${i.jumlah}x ${i.nama}${i.ukuran_label ? ` (${i.ukuran_label})` : ''}`,
      )
      .join('; ');
    return [
      o.id,
      formatWitaDateTime(o.created_at),
      o.nama,
      o.whatsapp,
      o.metode,
      o.cara_terima || '-',
      itemsText,
      o.total,
      o.status,
      o.status_bayar,
      o.catatan,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent =
    '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateTag = getWitaDateKey() || new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `${filenamePrefix}-${dateTag}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
