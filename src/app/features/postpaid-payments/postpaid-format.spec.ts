import { HttpHeaders } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import {
  businessDate,
  fileNameFrom,
  initials,
  localDate,
  localDateTime,
  money,
  monthLabel,
  paidAtFromLocal,
  periodRange,
  periodRangeDash,
  shortDate,
  zonedParts,
} from './postpaid-format';

describe('postpaid format', () => {
  it('formats money like Figma', () => {
    expect(money(25000000)).toBe('25,000,000 đ');
    expect(money(0)).toBe('0 đ');
  });

  it('formats business dates by splitting the string', () => {
    expect(shortDate('2026-04-01')).toBe('01/04');
    expect(businessDate('2026-04-01')).toBe('01/04/2026');
    expect(monthLabel('2026-04')).toBe('Tháng 04/2026');
    const period = { startDate: '2026-04-01', endDate: '2026-04-10' };
    expect(periodRange(period)).toBe('01/04 - 10/04');
    expect(periodRangeDash(period)).toBe('01/04 – 10/04');
  });

  it('shows UTC instants in Asia/Ho_Chi_Minh regardless of the machine time zone', () => {
    expect(localDateTime('2026-04-11T02:15:00Z')).toBe('11/04/2026 09:15');
    expect(localDateTime('2026-04-10T17:30:00.123456Z')).toBe('11/04/2026 00:30');
    expect(localDate('2026-04-10T17:30:00Z')).toBe('11/04/2026');
    expect(zonedParts('2026-04-10T16:59:00Z')).toEqual({ date: '2026-04-10', time: '23:59' });
  });

  it('sends paidAt chosen in Vietnam time as an ISO instant with Z', () => {
    expect(paidAtFromLocal('2026-04-11', '09:15')).toBe('2026-04-11T02:15:00.000Z');
    expect(paidAtFromLocal('2026-04-11', '00:30')).toBe('2026-04-10T17:30:00.000Z');
  });

  it('reads file names from Content-Disposition with filename* first', () => {
    expect(
      fileNameFrom(
        'attachment; filename="Bang_ke.pdf"; filename*=UTF-8\'\'B%E1%BA%A3ng%20k%C3%AA.pdf',
        'x',
      ),
    ).toBe('Bảng kê.pdf');
    expect(fileNameFrom('attachment; filename="cong-no.xlsx"', 'x')).toBe('cong-no.xlsx');
    expect(fileNameFrom('attachment; filename=plain.pdf', 'x')).toBe('plain.pdf');
    expect(fileNameFrom('attachment; filename*=UTF-8\'\'%E0%A4%A; filename="safe.pdf"', 'x')).toBe(
      'safe.pdf',
    );
    expect(fileNameFrom('attachment', 'fallback.pdf')).toBe('fallback.pdf');
    expect(fileNameFrom(new HttpHeaders(), 'fallback.pdf')).toBe('fallback.pdf');
    expect(fileNameFrom(null, 'fallback.pdf')).toBe('fallback.pdf');
  });

  it('builds initials', () => {
    expect(initials('Phan Bảo Tín')).toBe('BT');
    expect(initials('')).toBe('—');
  });
});
