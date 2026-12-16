/**
 * Công thức tiền Q13, trùng `PurchaseMoney` của BE: `net = giá × SL − CK` chính xác, đơn giá sau CK và VAT làm tròn
 * HALF_UP về đồng, `Thành tiền = net + VAT`, `CK% = CK / (giá × SL) × 100` làm tròn 2 chữ số.
 */
export interface LineAmounts {
  grossAmount: number | null;
  netAmount: number | null;
  unitPriceAfterDiscount: number | null;
  vatAmount: number | null;
  totalAmount: number | null;
  discountPercent: number | null;
}

const EMPTY: LineAmounts = {
  grossAmount: null,
  netAmount: null,
  unitPriceAfterDiscount: null,
  vatAmount: null,
  totalAmount: null,
  discountPercent: null,
};

/** Chia số nguyên không âm rồi làm tròn HALF_UP, bằng BigInt để không mất chính xác. */
function divideHalfUp(numerator: bigint, denominator: bigint): bigint {
  return (numerator * 2n + denominator) / (denominator * 2n);
}

export function computeLine(
  pricePerLiter: number,
  vatPercent: number,
  quantityLiters: number | null | undefined,
  discountAmount: number | null | undefined,
): LineAmounts {
  if (!quantityLiters || quantityLiters <= 0 || !Number.isInteger(quantityLiters)) return EMPTY;
  const gross = BigInt(pricePerLiter) * BigInt(quantityLiters);
  const discount = BigInt(Math.max(0, Math.trunc(discountAmount ?? 0)));
  const net = gross - discount;
  if (net < 0n) return { ...EMPTY, grossAmount: Number(gross) };
  const unitPrice = divideHalfUp(net, BigInt(quantityLiters));
  const vat = divideHalfUp(net * BigInt(vatPercent), 100n);
  const percent = gross === 0n ? 0 : Number(divideHalfUp(discount * 10_000n, gross)) / 100;
  return {
    grossAmount: Number(gross),
    netAmount: Number(net),
    unitPriceAfterDiscount: Number(unitPrice),
    vatAmount: Number(vat),
    totalAmount: Number(net + vat),
    discountPercent: percent,
  };
}

/** Dòng ƯU ĐÃI NHẤT: `Thành tiền ÷ SL` nhỏ nhất, rồi Thành tiền nhỏ hơn, rồi vị trí trước; `null` khi chưa dòng nào tính được. */
export function bestIndex(
  lines: readonly { totalAmount: number | null; quantity: number | null }[],
): number | null {
  let best: number | null = null;
  lines.forEach((line, index) => {
    if (line.totalAmount === null || !line.quantity) return;
    if (best === null) {
      best = index;
      return;
    }
    const current = lines[best];
    const left = BigInt(line.totalAmount) * BigInt(current.quantity!);
    const right = BigInt(current.totalAmount!) * BigInt(line.quantity);
    if (left < right || (left === right && line.totalAmount < current.totalAmount!)) best = index;
  });
  return best;
}

/** Quy % chiết khấu về đồng trên giá trị hàng `gross`, làm tròn HALF_UP. */
export function percentToAmount(
  percent: number | null | undefined,
  gross: number | null,
): number | null {
  if (percent === null || percent === undefined || gross === null || Number.isNaN(percent))
    return null;
  return Math.round((percent * gross) / 100 + Number.EPSILON);
}
