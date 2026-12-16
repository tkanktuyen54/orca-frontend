import { HttpHeaders } from '@angular/common/http';

export const PURCHASE_ZONE = 'Asia/Ho_Chi_Minh';
const EMPTY = '–';
const amount = new Intl.NumberFormat('en-US');
const parts = new Intl.DateTimeFormat('en-GB', {
  timeZone: PURCHASE_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** `1,000,000 đ` như Thanh toán trả sau. */
export function formatMoney(value: number | null | undefined): string {
  return value === null || value === undefined ? EMPTY : amount.format(value) + ' đ';
}

export function formatNumber(value: number | null | undefined): string {
  return value === null || value === undefined ? EMPTY : amount.format(value);
}

export function formatLiters(value: number | null | undefined): string {
  return value === null || value === undefined ? EMPTY : amount.format(value) + ' L';
}

function zoned(value: string): Record<string, string> {
  return Object.fromEntries(
    parts.formatToParts(new Date(value)).map((part) => [part.type, part.value]),
  );
}

/** `dd/MM/yyyy` theo giờ Việt Nam. */
export function formatDate(value: string | null | undefined): string {
  if (!value) return EMPTY;
  const p = zoned(value);
  return `${p['day']}/${p['month']}/${p['year']}`;
}

/** `dd/MM/yyyy HH:mm` theo giờ Việt Nam. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return EMPTY;
  const p = zoned(value);
  return `${p['day']}/${p['month']}/${p['year']} ${p['hour']}:${p['minute']}`;
}

/** `HH:mm dd/MM/yyyy`, cách footer Figma ghi Thời gian cần nhập hàng. */
export function formatTimeDate(value: string | null | undefined): string {
  if (!value) return EMPTY;
  const p = zoned(value);
  return `${p['hour']}:${p['minute']} ${p['day']}/${p['month']}/${p['year']}`;
}

/** Tên file từ `Content-Disposition` (ưu tiên `filename*`). */
export function fileNameOf(headers: HttpHeaders, fallback: string): string {
  const disposition = headers.get('Content-Disposition') ?? '';
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
  if (encoded) return decodeURIComponent(encoded);
  return /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? fallback;
}

/** Tải blob về máy bằng thẻ `a` tạm. */
export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url));
}

/** Chữ cái đầu của tên cuối, dùng làm avatar (`Phan Thị Khánh` → `K`). */
export function initial(name: string | null | undefined): string {
  return (name ?? '').trim().split(/\s+/).pop()?.charAt(0).toUpperCase() ?? '';
}

/** Chữ cái đầu của tên NCC làm logo tạm (`Petrolimex Hà Nội` → `P`). */
export function supplierMark(name: string | null | undefined): string {
  return (name ?? '').trim().charAt(0).toUpperCase();
}

/** Hai chữ cái avatar như Figma: chữ đầu của từ cuối + từ kế cuối, bỏ dấu (`Phan Bảo Tín` → `TB`). */
export function initials(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  const letters = [words.at(-1), words.at(-2)].filter(Boolean).map((word) => word!.charAt(0));
  return letters.join('').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'D').toUpperCase();
}
