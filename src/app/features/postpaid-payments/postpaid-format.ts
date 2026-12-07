import { HttpHeaders, HttpResponse } from '@angular/common/http';
import { IsoDate, IsoInstant, IsoMonth } from './postpaid.model';

export const POSTPAID_ZONE = 'Asia/Ho_Chi_Minh';

const amount = new Intl.NumberFormat('en-US');
const zoned = new Intl.DateTimeFormat('en-GB', {
  timeZone: POSTPAID_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

type DateRange = { startDate: IsoDate; endDate: IsoDate };

export function money(value: number): string {
  return amount.format(value) + ' đ';
}

/** '2026-04-01' → '01/04'. Ngày nghiệp vụ chỉ tách chuỗi, không qua `new Date()`. */
export function shortDate(date: IsoDate): string {
  const [, month, day] = date.split('-');
  return day + '/' + month;
}

/** '2026-04-01' → '01/04/2026'. */
export function businessDate(date: IsoDate): string {
  const [year, month, day] = date.split('-');
  return day + '/' + month + '/' + year;
}

/** Ngày giờ của một thời điểm theo giờ Asia/Ho_Chi_Minh: `{date:'yyyy-MM-dd', time:'HH:mm'}`. */
export function zonedParts(instant: IsoInstant): { date: IsoDate; time: string } {
  const parts = Object.fromEntries(
    zoned.formatToParts(new Date(instant)).map((part) => [part.type, part.value]),
  );
  return {
    date: parts['year'] + '-' + parts['month'] + '-' + parts['day'],
    time: parts['hour'] + ':' + parts['minute'],
  };
}

/** Thời điểm → 'dd/MM/yyyy' theo giờ Asia/Ho_Chi_Minh. */
export function localDate(instant: IsoInstant): string {
  return businessDate(zonedParts(instant).date);
}

/** Thời điểm → 'dd/MM/yyyy HH:mm' theo giờ Asia/Ho_Chi_Minh. */
export function localDateTime(instant: IsoInstant): string {
  const { date, time } = zonedParts(instant);
  return businessDate(date) + ' ' + time;
}

/** Ghép ngày và giờ chọn theo giờ Asia/Ho_Chi_Minh (+07:00) thành ISO 8601 UTC 'Z' để gửi `paidAt`. */
export function paidAtFromLocal(date: IsoDate, time: string): IsoInstant {
  return new Date(date + 'T' + time + ':00+07:00').toISOString();
}

/** Header thẻ kỳ: 'DD/MM - DD/MM'. */
export function periodRange(period: DateRange): string {
  return shortDate(period.startDate) + ' - ' + shortDate(period.endDate);
}

/** Subtext modal Thanh toán: 'DD/MM – DD/MM' (gạch dài, K14). */
export function periodRangeDash(period: DateRange): string {
  return shortDate(period.startDate) + ' – ' + shortDate(period.endDate);
}

/** '2026-04' → 'Tháng 04/2026'. */
export function monthLabel(month: IsoMonth): string {
  const [year, number] = month.split('-');
  return 'Tháng ' + number + '/' + year;
}

export function initials(name: string | null | undefined): string {
  return (
    name
      ?.trim()
      .split(/\s+/)
      .slice(-2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || '—'
  );
}

/** Đọc tên tệp từ `Content-Disposition`: `filename*=UTF-8''…` trước, rồi `filename="…"`, cuối cùng `fallback`. */
export function fileNameFrom(
  source: HttpResponse<unknown> | HttpHeaders | string | null | undefined,
  fallback: string,
): string {
  const header =
    typeof source === 'string' || source == null
      ? source
      : (source instanceof HttpHeaders ? source : source.headers).get('Content-Disposition');
  if (!header) return fallback;
  const encoded = /filename\*\s*=\s*([^']*)'[^']*'([^;]+)/i.exec(header);
  if (encoded) {
    try {
      const name = decodeURIComponent(encoded[2].trim().replace(/^"|"$/g, ''));
      if (name) return name;
    } catch {
      /* Rơi xuống `filename` khi phần mã hoá hỏng. */
    }
  }
  const plain = /filename\s*=\s*(?:"((?:\\.|[^"\\])*)"|([^;]+))/i.exec(header);
  const name = (plain?.[1]?.replace(/\\(.)/g, '$1') ?? plain?.[2])?.trim();
  return name || fallback;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
