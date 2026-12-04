import type { IsoDate } from '@/db/schema';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const DASH = '—';

const parse = (iso: IsoDate): Date | null => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
};

const startOfUtcDay = (date: Date): number =>
  Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());

export const formatFullDate = (iso: IsoDate): string => {
  const date = parse(iso);
  if (date === null) {
    return DASH;
  }
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
};

export const formatDayMonth = (iso: IsoDate): string => {
  const date = parse(iso);
  if (date === null) {
    return DASH;
  }
  return `${date.getUTCDate()} ${MONTHS_SHORT[date.getUTCMonth()]}`;
};

export const formatIsoDay = (iso: IsoDate): string => {
  const date = parse(iso);
  if (date === null) {
    return DASH;
  }
  return date.toISOString().slice(0, 10);
};

export const formatTime = (iso: IsoDate): string => {
  const date = parse(iso);
  if (date === null) {
    return DASH;
  }
  const hours = String(date.getUTCHours()).padStart(2, '0');
  const minutes = String(date.getUTCMinutes()).padStart(2, '0');
  return `${hours}:${minutes} UTC`;
};

export const formatRelativeDay = (iso: IsoDate, now: Date = new Date()): string => {
  const date = parse(iso);
  if (date === null) {
    return DASH;
  }
  const dayDelta = Math.round((startOfUtcDay(now) - startOfUtcDay(date)) / 86_400_000);
  if (dayDelta === 0) {
    return 'Today';
  }
  if (dayDelta === 1) {
    return 'Yesterday';
  }
  return `${date.getUTCDate()} ${MONTHS_SHORT[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
};

export const toIsoString = (date: Date): IsoDate => date.toISOString();

export const addDays = (date: Date, days: number): Date =>
  new Date(date.getTime() + days * 86_400_000);
