import { fetcher } from "./fetcher";

export interface CouponItem {
  id: string;
  code: string;
  userId?: string | null;
  recipientEmail?: string | null;
  sourceOrderId?: string | null;
  initialAmount: number;
  remainingBalance: number;
  status: "ACTIVE" | "DEPLETED" | "REVOKED";
  reason?: string | null;
  createdAt: string;
}

export interface MyCouponsResponse {
  totalAvailableBalance: number;
  coupons: CouponItem[];
}

export interface ValidateCouponResponse {
  code: string;
  remainingBalance: number;
  applicableAmount: number;
  payableAfterCoupon: number;
}

export const couponsApi = {
  getMyCoupons: () => fetcher<MyCouponsResponse>("/coupons/me"),

  validateCoupon: (payload: {
    code: string;
    email?: string;
    orderTotal: number;
  }) =>
    fetcher<ValidateCouponResponse>("/coupons/validate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
