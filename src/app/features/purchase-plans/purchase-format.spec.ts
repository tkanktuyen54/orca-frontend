import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, formatLiters, formatMoney } from './purchase-format';

describe('purchase format', () => {
  it('formats money like postpaid', () => {
    expect(formatMoney(212_760_000)).toBe('212,760,000 đ');
    expect(formatMoney(null)).toBe('–');
  });

  it('formats liters', () => {
    expect(formatLiters(10_000)).toBe('10,000 L');
  });

  it('formats instants in Viet Nam time', () => {
    expect(formatDateTime('2026-12-16T03:00:00Z')).toBe('16/12/2026 10:00');
    expect(formatDate('2026-12-16T18:00:00Z')).toBe('17/12/2026');
    expect(formatDateTime(null)).toBe('–');
  });
});
