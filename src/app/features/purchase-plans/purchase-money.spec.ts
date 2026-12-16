import { describe, expect, it } from 'vitest';
import { bestIndex, computeLine, percentToAmount } from './purchase-money';

// Cùng bảng số với PurchaseMoneyTest của BE (Q13): net chính xác, đơn giá và VAT làm tròn HALF_UP.
describe('purchase money', () => {
  it('computes a line with discount', () => {
    expect(computeLine(19_850, 8, 10_000, 1_500_000)).toEqual({
      grossAmount: 198_500_000,
      netAmount: 197_000_000,
      unitPriceAfterDiscount: 19_700,
      vatAmount: 15_760_000,
      totalAmount: 212_760_000,
      discountPercent: 0.76,
    });
  });

  it('computes a line without discount', () => {
    const line = computeLine(19_850, 8, 3, 0);
    expect(line.netAmount).toBe(59_550);
    expect(line.vatAmount).toBe(4_764);
    expect(line.totalAmount).toBe(64_314);
  });

  it('rounds unit price and VAT half up', () => {
    const line = computeLine(19_850, 8, 7, 1);
    expect(line.netAmount).toBe(138_949);
    expect(line.unitPriceAfterDiscount).toBe(19_850);
    expect(line.vatAmount).toBe(11_116);
    expect(line.totalAmount).toBe(150_065);
  });

  it('has no amounts without quantity', () => {
    expect(computeLine(19_850, 8, null, 0).totalAmount).toBeNull();
    expect(computeLine(19_850, 8, 0, 0).totalAmount).toBeNull();
  });

  it('picks the best line by total per liter, then total, then position', () => {
    const cheap = computeLine(19_850, 8, 10_000, 1_500_000);
    const full = computeLine(19_850, 8, 10_000, 0);
    const small = computeLine(19_850, 8, 5_000, 0);
    const empty = computeLine(19_850, 8, null, 0);
    expect(
      bestIndex(
        [full, empty, cheap].map((line, i) => ({ ...line, quantity: [10_000, null, 10_000][i] })),
      ),
    ).toBe(2);
    expect(
      bestIndex([
        { ...full, quantity: 10_000 },
        { ...small, quantity: 5_000 },
      ]),
    ).toBe(1);
    expect(
      bestIndex([
        { ...full, quantity: 10_000 },
        { ...full, quantity: 10_000 },
      ]),
    ).toBe(0);
    expect(bestIndex([{ ...empty, quantity: null }])).toBeNull();
  });

  it('converts a discount percent to whole đồng', () => {
    expect(percentToAmount(1, 198_500_000)).toBe(1_985_000);
    expect(percentToAmount(0.333, 1_000)).toBe(3);
    expect(percentToAmount(null, 1_000)).toBeNull();
  });
});
