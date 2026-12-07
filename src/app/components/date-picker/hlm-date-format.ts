const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DISPLAY_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;

export type HlmDateError = 'format' | 'min' | 'max';

const pad = (value: number) => String(value).padStart(2, '0');

function isRealDate(year: number, month: number, day: number): boolean {
  const date = new Date(year, month - 1, day);
  return (
    year >= 1000 &&
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function isoDate(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function normalizeIsoDate(value: string | null | undefined): string | null {
  const match = value ? ISO_DATE.exec(value) : null;
  return match && isRealDate(+match[1], +match[2], +match[3]) ? match[0] : null;
}

export function parseDisplayDate(text: string): string | null {
  const match = DISPLAY_DATE.exec(text.trim());
  if (!match) return null;
  const [day, month, year] = [+match[1], +match[2], +match[3]];
  return isRealDate(year, month, day) ? isoDate(year, month, day) : null;
}

export function formatDisplayDate(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

export function isoToDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function dateToIso(date: Date): string {
  return isoDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

export function dateRangeError(
  iso: string,
  min: string | null,
  max: string | null,
): HlmDateError | null {
  if (min && iso < min) return 'min';
  if (max && iso > max) return 'max';
  return null;
}
