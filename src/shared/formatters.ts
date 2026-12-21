export const WITA_TIMEZONE = 'Asia/Makassar';

export function formatRupiah(amount: number): string {
  if (!Number.isFinite(amount)) return 'Rp0';
  const safe = Math.max(0, Math.round(amount));
  const grouped = safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `Rp${grouped}`;
}

/**
 * Memastikan URL aman dipakai di atribut href (mencegah skema javascript:/data: dan menangani tautan relatif/tanpa https).
 */
export function sanitizeSafeUrl(
  rawUrl: string | null | undefined,
  options?: { allowRelative?: boolean; autoHttps?: boolean },
): string {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return '';

  if (options?.allowRelative) {
    if (trimmed.startsWith('#') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
      return trimmed;
    }
  }

  let candidate = trimmed;
  if (
    options?.autoHttps &&
    !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate) &&
    !candidate.startsWith('//') &&
    /^[^\s/]+\.[^\s]+/.test(candidate)
  ) {
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
}

export function formatPriceRange(hargaMin: number, hargaMaks: number): string {
  const low = Math.min(hargaMin, hargaMaks);
  const high = Math.max(hargaMin, hargaMaks);
  if (low === high) return formatRupiah(low);
  return `${formatRupiah(low)} – ${formatRupiah(high)}`;
}

export function formatIndonesianDate(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Belum ditentukan';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function formatWitaDateTime(isoString: string | null | undefined): string {
  if (!isoString) return '-';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return `${new Intl.DateTimeFormat('id-ID', {
    timeZone: WITA_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(parsed)} WITA`;
}

/**
 * Mengembalikan tanggal YYYY-MM-DD sesuai zona waktu WITA (Asia/Makassar).
 */
export function getWitaDateKey(dateOrIso: Date | string = new Date()): string {
  const date = typeof dateOrIso === 'string' ? new Date(dateOrIso) : dateOrIso;
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: WITA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function formatTimeDisplay(timeStr: string | null | undefined): string {
  if (!timeStr) return '13.00';
  const match = /^(\d{1,2})[:.](\d{2})/.exec(timeStr.trim());
  if (!match) return timeStr;
  return `${match[1].padStart(2, '0')}.${match[2]}`;
}

export function normalizeWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function parseTimeToMinutes(timeStr: string, fallbackMinutes: number): number {
  const match = /^(\d{1,2})[:.](\d{2})/.exec(timeStr.trim());
  if (!match) return fallbackMinutes;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return fallbackMinutes;
  return hour * 60 + minute;
}
