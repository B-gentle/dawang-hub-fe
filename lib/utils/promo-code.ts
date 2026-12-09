import {
  VendorPromoCodeRecord,
  VendorPromoDiscountType,
} from "@/lib/api/admin-api";
import { formatShortDateNg } from "@/lib/utils/date";

const PROMO_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Random vendor promo code in GLX-XXXXXX form (no ambiguous 0/O, 1/I). */
export function generateRandomVendorPromoCode(prefix = "GLX"): string {
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix +=
      PROMO_CODE_CHARS[Math.floor(Math.random() * PROMO_CODE_CHARS.length)];
  }
  return `${prefix}-${suffix}`;
}

export function formatVendorPromoDiscount(code: VendorPromoCodeRecord): string {
  const value = Number(code.discountValue);
  if (code.discountType === "percentage") {
    return `${value}% OFF`;
  }
  return `₦${value.toLocaleString()} OFF`;
}

export function formatVendorPromoUsage(code: VendorPromoCodeRecord): string {
  const max =
    code.maxUses === null || code.maxUses === undefined
      ? "∞"
      : String(code.maxUses);
  return `${code.usedCount} / ${max}`;
}

export function formatVendorPromoExpiry(expiresAt?: string | null): string {
  return formatShortDateNg(expiresAt, { emptyLabel: "No expiry" });
}

export type VendorPromoCodeFormState = {
  code: string;
  description: string;
  discountType: VendorPromoDiscountType;
  discountValue: string;
  planIds: string[];
  maxUses: string;
  maxUsesPerUser: string;
  startsAt: string;
  expiresAt: string;
};

export function createEmptyVendorPromoCodeForm(): VendorPromoCodeFormState {
  return {
    code: "",
    description: "",
    discountType: "percentage",
    discountValue: "",
    planIds: [],
    maxUses: "",
    maxUsesPerUser: "1",
    startsAt: "",
    expiresAt: "",
  };
}
