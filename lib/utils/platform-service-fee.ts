import { VendorCartGroup } from "@/lib/utils/cart-grouping";

export const DEFAULT_PLATFORM_FEE_CAP_NAIRA = 5000;
const DEFAULT_COMMISSION_PERCENT = 5;

export function calculatePlatformFee(
  baseSubtotal: number,
  commissionPercent: number,
  feeCapNaira: number | null | undefined = DEFAULT_PLATFORM_FEE_CAP_NAIRA,
): { platformFee: number; rawFee: number; feeCapped: boolean } {
  const subtotal = Number(baseSubtotal) || 0;
  const pct = Number(commissionPercent) || 0;
  const rawFee = Math.round((subtotal * pct) / 100);

  const capNum =
    feeCapNaira === null || feeCapNaira === undefined
      ? DEFAULT_PLATFORM_FEE_CAP_NAIRA
      : Number(feeCapNaira);

  if (!Number.isFinite(capNum) || capNum <= 0) {
    return { platformFee: rawFee, rawFee, feeCapped: false };
  }

  const platformFee = Math.min(rawFee, capNum);
  return { platformFee, rawFee, feeCapped: rawFee > platformFee };
}

export function resolveVendorCommissionPercent(
  commissionPercent?: number | string | null,
): number {
  const pct = Number(commissionPercent);
  return Number.isFinite(pct) && pct >= 0 ? pct : DEFAULT_COMMISSION_PERCENT;
}

export function sumCartPlatformFees(
  groups: VendorCartGroup[],
  feeCapNaira: number | null | undefined,
): number {
  return groups.reduce((sum, group) => {
    if (!group.vendorId) return sum;
    const pct = resolveVendorCommissionPercent(
      group.items[0]?.product.vendor?.platformCommissionPercent,
    );
    const { platformFee } = calculatePlatformFee(
      group.subtotal,
      pct,
      feeCapNaira,
    );
    return sum + platformFee;
  }, 0);
}

/** Short label for cart/checkout line items; amount is shown beside it. */
export function formatServiceFeeSummaryLabel(
  groups: VendorCartGroup[],
): string {
  const vendorStoreCount = groups.filter((g) => g.vendorId).length;
  if (vendorStoreCount > 1) {
    return "Service fees";
  }
  return "Service fee";
}
