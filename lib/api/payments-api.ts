import { fetcher } from "./fetcher";

export type PaymentReason = "ORDER_CHECKOUT" | "VENDOR_SETUP";

export interface BankItem {
  name: string;
  code: string;
}

export interface ResolvedBankAccount {
  accountNumber: string;
  accountName: string;
  bankCode: string;
}

export interface InitializeMonnifyPayload {
  reason: PaymentReason;
  orderId?: string;
  checkoutGroupId?: string;
  planId?: string;
  draftId?: string;
  promoCode?: string;
}

export interface InitializeMonnifyResponse {
  checkoutUrl?: string;
  transactionReference?: string;
  paymentReference?: string;
  bypassedGateway?: boolean;
  message?: string;
  vendor?: Record<string, unknown>;
}

export interface VerifyMonnifyResponse {
  status: string;
  reason: PaymentReason;
  transactionReference: string;
  paymentReference: string;
  amountPaid: number;
  orderId?: string;
  checkoutGroupId?: string;
  isMultiVendor?: boolean;
  storeCount?: number;
  storeName?: string;
}

export const paymentsApi = {
  getBanks: () => fetcher<BankItem[]>("/payments/banks"),

  resolveAccount: (accountNumber: string, bankCode: string) =>
    fetcher<ResolvedBankAccount>(
      `/payments/resolve-account?accountNumber=${encodeURIComponent(accountNumber)}&bankCode=${encodeURIComponent(bankCode)}`,
    ),

  initializeMonnify: (payload: InitializeMonnifyPayload) => {
    if (payload.reason === "ORDER_CHECKOUT" && payload.orderId) {
      return fetcher<InitializeMonnifyResponse>(
        `/payments/monnify/initialize/${encodeURIComponent(payload.orderId)}`,
        {
          method: "POST",
        },
      );
    }

    return fetcher<InitializeMonnifyResponse>("/payments/monnify/initialize", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  verifyMonnify: (params: {
    paymentReference?: string;
    transactionReference?: string;
  }) => {
    const query = new URLSearchParams();
    if (params.paymentReference) {
      query.set("paymentReference", params.paymentReference);
    }
    if (params.transactionReference) {
      query.set("transactionReference", params.transactionReference);
    }
    return fetcher<VerifyMonnifyResponse>(
      `/payments/monnify/verify?${query.toString()}`,
    );
  },
};
