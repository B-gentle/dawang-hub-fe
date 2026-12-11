import { API_BASE_URL, fetcher, getAuthToken } from "./fetcher";

export type VendorStatus = "PENDING" | "APPROVED" | "SUSPENDED" | "EXPIRED";

export interface StateShippingRate {
  state: string;
  enabled: boolean;
  fee: number;
}

export interface VendorShippingOptionsResponse {
  isDefaultFlatRate: boolean;
  defaultFlatRate: number;
  states: Array<{
    state: string;
    fee: number;
  }>;
}

export interface VendorKycStatus {
  bvnVerified: boolean;
  bvnLast4: string | null;
  bvnVerifiedAt: string | null;
  ninVerified: boolean;
  ninLast4: string | null;
  ninVerifiedAt: string | null;
  ninThresholdAmount: number;
  kycPolicyVersion: string;
}

export interface KycAuditRecord {
  id: string;
  vendorId: string;
  adminUserId: string;
  adminEmail: string;
  action: string;
  reason?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}

export interface AdminRevealedKycResponse {
  vendorId: string;
  storeName: string;
  accountName?: string;
  bvnVerified: boolean;
  bvn: string | null;
  bvnVerifiedAt?: string | null;
  ninVerified: boolean;
  nin: string | null;
  ninVerifiedAt?: string | null;
  kycConsentAccepted: boolean;
  kycConsentAcceptedAt?: string | null;
  kycPolicyVersion: string;
  auditTrail: KycAuditRecord[];
}

/** Postgres `decimal` and `bigint` columns are JSON strings from the driver. */
export type DbNumeric = string | number;

export interface VendorThemeConfig {
  primaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  heroType?: "IMAGE" | "VIDEO";
  heroImages?: string[];
  heroVideoId?: string;
  tagline?: string;
  subtitle?: string;
  location?: string;
  contactAddress?: string;
  minFreeDeliveryFare?: number;
}

/** Row returned by GET /vendors/me, onboard, and the public storefront lookup. */
export interface VendorProfile {
  id: string;
  userId: string;
  storeName: string;
  slug: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  whatsappNumber?: string;
  planId?: string | null;
  planExpiresAt?: string | null;
  maxProducts?: number | null;
  maxStorageBytes?: DbNumeric | null;
  pendingBalance?: DbNumeric;
  withdrawableBalance?: DbNumeric;
  totalWithdrawn?: DbNumeric;
  shippingRates?: StateShippingRate[];
  bvnVerified?: boolean;
  bvnLast4?: string | null;
  bvnVerifiedAt?: string | null;
  ninVerified?: boolean;
  ninLast4?: string | null;
  ninVerifiedAt?: string | null;
  kycConsentAccepted?: boolean;
  kycConsentAcceptedAt?: string | null;
  kycPolicyVersion?: string;
  themeConfig?: VendorThemeConfig;
  businessHours?: Record<string, unknown> | string;
  bankCode?: string;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
  monnifySubAccountCode?: string;
  platformCommissionPercent: DbNumeric;
  status: VendorStatus;
  termsAccepted?: boolean;
  termsAcceptedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface VendorPromoValidationResult {
  valid: true;
  promoCodeId: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
}

export interface OnboardVendorPayload {
  storeName: string;
  slug: string;
  description?: string;
  logoUrl?: string;
  whatsappNumber?: string;
  themeConfig?: Record<string, unknown>;
  businessHours?: Record<string, unknown>;
  bankCode: string;
  bankName: string;
  accountNumber: string;
  termsAccepted: boolean;
}

export interface VendorDashboardStats {
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  pendingBalance?: number;
  withdrawableBalance?: number;
  totalWithdrawn?: number;
  planId?: string | null;
  planName?: string | null;
  planExpiresAt?: string | null;
  maxProducts?: number | null;
  storageUsedBytes?: number;
  maxStorageBytes?: number | null;
  recentOrders: Array<{
    id: string;
    totalAmount: number;
    vendorPayoutAmount?: number;
    status: string;
    createdAt: string;
    user?: { firstName: string; lastName: string; email: string };
  }>;
}

export interface VendorWithdrawalRecord {
  id: string;
  amount: number;
  reference: string;
  status: "PENDING" | "SUCCESS" | "FAILED";
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  sessionId?: string;
  failureReason?: string;
  createdAt: string;
}

export interface LedgerPageMeta {
  page: number;
  total: number;
  totalPages: number;
}

export interface WalletLedgerPagination {
  limit: number;
  pending: LedgerPageMeta;
  released: LedgerPageMeta;
  withdrawals: LedgerPageMeta;
}

export interface VendorWalletLedgerQuery {
  pendingPage?: number;
  releasedPage?: number;
  withdrawalsPage?: number;
  limit?: number;
}

export interface VendorWalletResponse {
  vendor?: {
    id: string;
    storeName: string;
    slug: string;
    status: VendorStatus;
    ownerEmail: string | null;
    ownerName: string | null;
  };
  pendingBalance: number;
  withdrawableBalance: number;
  totalWithdrawn: number;
  kycStatus?: VendorKycStatus;
  bankAccount: {
    bankCode?: string;
    bankName?: string;
    accountNumber?: string;
    accountName?: string;
  };
  pendingTransactions: Array<{
    id: string;
    totalAmount: number;
    vendorPayoutAmount: number;
    shippingFee: number;
    status: string;
    currentLocation?: string;
    deliveredAt?: string;
    createdAt: string;
  }>;
  releasedTransactions: Array<{
    id: string;
    totalAmount: number;
    vendorPayoutAmount: number;
    shippingFee: number;
    status: string;
    confirmedAt?: string;
    createdAt: string;
  }>;
  withdrawals: VendorWithdrawalRecord[];
  pagination?: WalletLedgerPagination;
}

export type PlatformTransactionTab =
  "ALL" | "ESCROW" | "RELEASED" | "DISPUTED" | "SUBSCRIPTIONS" | "WITHDRAWALS";

export interface PlatformOrderLedgerItem {
  type: "ORDER";
  id: string;
  vendorId: string | null;
  vendorStoreName: string;
  vendorSlug: string | null;
  customerEmail: string | null;
  subtotal: number;
  totalAmount: number;
  shippingFee: number;
  vendorPayoutAmount: number;
  platformFee: number;
  platformFeeCapped: boolean;
  monnifyGatewayFee: number;
  netPlatformProfit: number;
  netProfit?: number;
  /** @deprecated Legacy alias */
  grossCommission2Percent?: number;
  /** @deprecated Legacy alias */
  monnifyFee15Percent?: number;
  /** @deprecated Legacy alias */
  netProfit05Percent?: number;
  status: string;
  escrowReleased: boolean;
  confirmedAt: string | null;
  createdAt: string;
}

export interface PlatformWithdrawalLedgerItem {
  type: "WITHDRAWAL";
  id: string;
  reference: string;
  vendorId: string;
  vendorStoreName: string;
  vendorSlug: string | null;
  amount: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  status: "PENDING" | "SUCCESS" | "FAILED";
  failureReason: string | null;
  createdAt: string;
}

export interface PlatformSubscriptionLedgerItem {
  type: "SUBSCRIPTION";
  id: string;
  reference: string;
  vendorId?: string | null;
  vendorStoreName: string;
  customerEmail?: string | null;
  planId: string;
  planName?: string;
  originalAmount: number;
  discountAmount: number;
  totalAmount: number;
  promoCode?: string | null;
  monnifyGatewayFee: number;
  netProfit: number;
  status: string;
  createdAt: string;
}

export type PlatformLedgerItem =
  | PlatformOrderLedgerItem
  | PlatformWithdrawalLedgerItem
  | PlatformSubscriptionLedgerItem;

export interface PlatformTransactionsResponse {
  summary: {
    platformFeeCapNaira: number | null;
    paidOrdersCount: number;
    cappedOrdersCount: number;
    grossCustomerVolume: number;
    vendorSales: number;
    totalShippingCollected: number;
    totalVendorEarnings: number;
    orderServiceFees: number;
    subscriptionRevenue: number;
    subscriptionDiscounts: number;
    totalPlatformRevenue: number;
    monnifyGatewayFees: number;
    netPlatformProfit: number;
    escrowHeldTotal: number;
    releasedToVendorsTotal: number;
    totalDisbursedWithdrawals: number;
    disbursedWithdrawalsCount: number;
    /** @deprecated Legacy aliases */
    productBaseGmv?: number;
    grossCommission2Percent?: number;
    monnifyFee15Percent?: number;
    netProfit05Percent?: number;
  };
  topVendorsByProfit: Array<{
    vendorId: string | null;
    storeName: string;
    slug: string | null;
    orderCount: number;
    vendorSales: number;
    platformFeeEarned: number;
    monnifyGatewayFee: number;
    netPlatformProfit: number;
    /** @deprecated Legacy aliases */
    grossVolume?: number;
    grossCommission2Percent?: number;
    monnifyFee15Percent?: number;
    netProfit05Percent?: number;
  }>;
  monthlyBreakdown: Array<{
    month: string;
    orderCount: number;
    vendorSales: number;
    platformFeeEarned: number;
    monnifyGatewayFee: number;
    netPlatformProfit: number;
    /** @deprecated Legacy aliases */
    grossVolume?: number;
    grossCommission2Percent?: number;
    monnifyFee15Percent?: number;
    netProfit05Percent?: number;
  }>;
  items: PlatformLedgerItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminVendorSummary extends VendorProfile {
  planName?: string | null;
  isExpired?: boolean;
  daysRemaining?: number | null;
  productCount?: number;
  orderCount?: number;
  storageUsedBytes?: number;
  owner?: {
    id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
}

export interface PlatformStorageStats {
  totalVendorStorageBytes: number;
  totalPlatformStorageBytes: number;
  accountLimitBytes: number;
  topHeavyVendors: Array<{
    id: string;
    storeName: string;
    slug: string;
    logoUrl: string | null;
    status: VendorStatus;
    ownerEmail: string | null;
    storageUsedBytes: number;
  }>;
}

function buildWalletQueryString(query?: VendorWalletLedgerQuery): string {
  if (!query) return "";
  const params = new URLSearchParams();
  if (query.pendingPage) params.set("pendingPage", String(query.pendingPage));
  if (query.releasedPage)
    params.set("releasedPage", String(query.releasedPage));
  if (query.withdrawalsPage)
    params.set("withdrawalsPage", String(query.withdrawalsPage));
  if (query.limit) params.set("limit", String(query.limit));
  const str = params.toString();
  return str ? `?${str}` : "";
}

export const vendorApi = {
  stageSetup: async (
    payload: OnboardVendorPayload,
    logoFile: File | null,
    heroFiles: File[],
  ): Promise<{ draftId: string }> => {
    const formData = new FormData();
    formData.append("payload", JSON.stringify(payload));
    if (logoFile) {
      formData.append("logo", logoFile);
    }
    heroFiles.forEach((file) => {
      formData.append("heroImages", file);
    });

    const token = getAuthToken();
    const res = await fetch(`${API_BASE_URL}/vendors/setup/stage`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });

    if (!res.ok) {
      const error = await res
        .json()
        .catch(() => ({ message: "Failed to stage storefront setup" }));
      throw new Error(
        Array.isArray(error.message)
          ? error.message.join(", ")
          : error.message || `Request failed with status ${res.status}`,
      );
    }

    return res.json();
  },

  onboardVendor: (payload: OnboardVendorPayload) =>
    fetcher<VendorProfile>("/vendors/onboard", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  validatePromo: (code: string, planId: string) =>
    fetcher<VendorPromoValidationResult>("/vendors/validate-promo", {
      method: "POST",
      body: JSON.stringify({ code, planId }),
    }),

  getMyStore: () => fetcher<VendorProfile>("/vendors/me"),

  getMyDashboard: () => fetcher<VendorDashboardStats>("/vendors/me/dashboard"),

  getMyWallet: (query?: VendorWalletLedgerQuery) =>
    fetcher<VendorWalletResponse>(
      `/vendors/me/wallet${buildWalletQueryString(query)}`,
    ),

  getVendorWalletAdmin: (vendorId: string, query?: VendorWalletLedgerQuery) =>
    fetcher<VendorWalletResponse>(
      `/vendors/admin/${vendorId}/wallet${buildWalletQueryString(query)}`,
    ),

  syncVendorWithdrawalAdmin: (
    withdrawalId: string,
  ): Promise<VendorWithdrawalRecord> =>
    fetcher<VendorWithdrawalRecord>(
      `/vendors/admin/withdrawals/${withdrawalId}/sync`,
      {
        method: "POST",
      },
    ),

  getPlatformTransactionsAdmin: (query?: {
    page?: number;
    limit?: number;
    tab?: PlatformTransactionTab;
    vendorId?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
  }) => {
    const params = new URLSearchParams();
    if (query?.page) params.set("page", String(query.page));
    if (query?.limit) params.set("limit", String(query.limit));
    if (query?.tab) params.set("tab", query.tab);
    if (query?.vendorId) params.set("vendorId", query.vendorId);
    if (query?.search?.trim()) params.set("search", query.search.trim());
    if (query?.startDate) params.set("startDate", query.startDate);
    if (query?.endDate) params.set("endDate", query.endDate);
    const qs = params.toString();
    return fetcher<PlatformTransactionsResponse>(
      `/vendors/admin/platform-transactions${qs ? `?${qs}` : ""}`,
    );
  },

  verifyMyBvn: (bvn: string, consentAccepted: boolean) =>
    fetcher<VendorKycStatus>("/vendors/me/kyc/bvn", {
      method: "POST",
      body: JSON.stringify({ bvn, consentAccepted }),
    }),

  verifyMyNin: (nin: string, consentAccepted: boolean) =>
    fetcher<VendorKycStatus>("/vendors/me/kyc/nin", {
      method: "POST",
      body: JSON.stringify({ nin, consentAccepted }),
    }),

  requestWithdrawal: (amount: number) =>
    fetcher<VendorWithdrawalRecord>("/vendors/me/withdraw", {
      method: "POST",
      body: JSON.stringify({ amount }),
    }),

  updateShippingRates: (shippingRates: StateShippingRate[]) =>
    fetcher<StateShippingRate[]>("/vendors/me/shipping-rates", {
      method: "PATCH",
      body: JSON.stringify({ shippingRates }),
    }),

  getShippingOptions: (vendorId: string) =>
    fetcher<VendorShippingOptionsResponse>(
      `/vendors/${vendorId}/shipping-options`,
    ),

  getShippingFeeForState: (vendorId: string, state: string) =>
    fetcher<{ supported: boolean; fee: number; isDefaultFlatRate?: boolean }>(
      `/vendors/${vendorId}/shipping-fee?state=${encodeURIComponent(state)}`,
    ),

  getStorefrontBySlug: (slug: string) =>
    fetcher<VendorProfile>(`/vendors/storefront/${slug}`),

  getAllVendorsAdmin: (): Promise<AdminVendorSummary[]> =>
    fetcher<AdminVendorSummary[]>("/vendors/admin/all"),

  getPlatformStorageStatsAdmin: (): Promise<PlatformStorageStats> =>
    fetcher<PlatformStorageStats>("/vendors/admin/storage"),

  revealVendorKycAdmin: (
    vendorId: string,
    masterKey: string,
    reason: string,
  ): Promise<AdminRevealedKycResponse> =>
    fetcher<AdminRevealedKycResponse>(`/vendors/admin/${vendorId}/kyc/reveal`, {
      method: "POST",
      headers: {
        "x-kyc-master-key": masterKey,
      },
      body: JSON.stringify({ reason }),
    }),

  updateVendorStatusAdmin: (
    vendorId: string,
    status: VendorStatus,
  ): Promise<AdminVendorSummary> =>
    fetcher<AdminVendorSummary>(`/vendors/${vendorId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  deleteMyAccount: (confirmationText: string) =>
    fetcher<{ deleted: true; message: string }>("/vendors/me", {
      method: "DELETE",
      body: JSON.stringify({ confirmationText }),
    }),
};
