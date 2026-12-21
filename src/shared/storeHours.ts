import { WITA_TIMEZONE, parseTimeToMinutes } from './formatters';
import type { StoreSettingsRow } from './types';

export interface StoreWitaStatus {
  isOpen: boolean;
  temporarilyClosed: boolean;
  label: 'Sedang buka' | 'Sedang tutup' | 'Tutup sementara';
  currentWitaTime: string;
}

export function getStoreWitaStatus(
  settings?: Pick<
    StoreSettingsRow,
    'jam_buka' | 'jam_tutup' | 'tutup_sementara'
  >,
  now: Date = new Date(),
): StoreWitaStatus {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: WITA_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const hourPart = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minutePart = parts.find((p) => p.type === 'minute')?.value ?? '00';
  const currentMinutes = Number(hourPart) * 60 + Number(minutePart);
  const currentWitaTime = `${hourPart}.${minutePart} WITA`;

  if (settings?.tutup_sementara) {
    return {
      isOpen: false,
      temporarilyClosed: true,
      label: 'Tutup sementara',
      currentWitaTime,
    };
  }

  const openMinutes = parseTimeToMinutes(settings?.jam_buka ?? '13:00', 13 * 60);
  const closeMinutes = parseTimeToMinutes(
    settings?.jam_tutup ?? '21:00',
    21 * 60,
  );

  const isOpen =
    openMinutes <= closeMinutes
      ? currentMinutes >= openMinutes && currentMinutes < closeMinutes
      : currentMinutes >= openMinutes || currentMinutes < closeMinutes;

  return {
    isOpen,
    temporarilyClosed: false,
    label: isOpen ? 'Sedang buka' : 'Sedang tutup',
    currentWitaTime,
  };
}
