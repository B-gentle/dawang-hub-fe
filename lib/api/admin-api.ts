import { fetcher } from "./fetcher";

export type DashboardPeriod = "weekly" | "monthly" | "yearly" | "all";

export interface AnalyticsFilterParams {
  period?: DashboardPeriod;
  startDate?: string;
  endDate?: string;
}

export interface AdminFinancialSummary {
  platformFeeCapNaira: number | null;
  vendorSales: number;
  shippingCollected: number;
  totalCustomerPaid: number;
  orderServiceFees: number;
  cappedOrdersCount: number;
  subscriptionRevenue: number;
  subscriptionGrossValue: number;
  subscriptionDiscounts: number;
  freePromoActivations: number;
  totalPlatformRevenue: number;
  gatewayProcessingFees: number;
  netPlatformProfit: number;
  escrowHeldTotal: number;
}

export interface DashboardKPIs {
  platformRevenue: number;
  platformRevenueGrowthPercentage: number;
  vendorSales: number;
  vendorSalesGrowthPercentage: number;
  /** @deprecated Alias kept for backward compatibility */
  totalRevenue?: number;
  /** @deprecated Alias kept for backward compatibility */
  revenueGrowthPercentage?: number;
  totalOrders: number;
  ordersGrowthPercentage: number;
  paidOrders: number;
  paidOrdersGrowthPercentage: number;
  totalCustomers: number;
  customersGrowthPercentage: number;
  avgOrderValue: number;
  avgOrderValueGrowthPercentage: number;
}

export interface InventoryAlertItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  discountPrice: string | null;
  stockQuantity: number;
  sku: string;
  images: string[];
  isActive: boolean;
  isFeatured: boolean;
  isPopular: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryAlerts {
  itemsNeedingAttention: number;
  affectedPercentage: number;
  items: InventoryAlertItem[];
}

export interface DashboardAnalyticsResponse {
  period: DashboardPeriod | "custom";
  startDate?: string | null;
  endDate?: string | null;
  financial: AdminFinancialSummary;
  kpis: DashboardKPIs;
  inventoryAlerts: InventoryAlerts;
}

export interface RevenueDataPoint {
  label: string;
  vendorSales: number;
  serviceFees: number;
  customerVolume: number;
  /** @deprecated Legacy alias */
  revenue?: number;
}

export interface RevenueOverviewResponse {
  period: DashboardPeriod | "custom";
  financial: AdminFinancialSummary;
  comparedToPreviousPeriodPercentage: number;
  data: RevenueDataPoint[];
}

export interface TopProductItem {
  id: string;
  name: string;
  category: string;
  price: number;
  unitsSold: number;
  totalSales: number;
}

export type VendorPromoDiscountType = "percentage" | "fixed";

export interface VendorPromoCodeRecord {
  id: string;
  code: string;
  description?: string | null;
  discountType: VendorPromoDiscountType;
  discountValue: string | number;
  applicablePlanIds?: string[] | null;
  maxUses?: number | null;
  usedCount: number;
  maxUsesPerUser: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VendorPromoCodesListResponse {
  codes: VendorPromoCodeRecord[];
  summary: {
    totalCodes: number;
    activeCodes: number;
    totalRedemptions: number;
  };
}

export interface CreateVendorPromoCodePayload {
  code: string;
  description?: string;
  discountType: VendorPromoDiscountType;
  discountValue: number;
  applicablePlanIds?: string[] | null;
  maxUses?: number | null;
  maxUsesPerUser?: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  isActive?: boolean;
}

export function buildAnalyticsQueryString(
  filter?: AnalyticsFilterParams | DashboardPeriod,
  extra?: Record<string, string | number | undefined>,
): string {
  const params = new URLSearchParams();

  if (typeof filter === "string") {
    params.set("period", filter);
  } else if (filter) {
    if (filter.startDate || filter.endDate) {
      if (filter.startDate) params.set("startDate", filter.startDate);
      if (filter.endDate) params.set("endDate", filter.endDate);
    } else if (filter.period) {
      params.set("period", filter.period);
    }
  }

  if (extra) {
    Object.entries(extra).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        params.set(key, String(val));
      }
    });
  }

  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export const adminApi = {
  getDashboardAnalytics: (
    filter: AnalyticsFilterParams | DashboardPeriod = "monthly",
  ) =>
    fetcher<DashboardAnalyticsResponse>(
      `/admin/analytics/dashboard${buildAnalyticsQueryString(filter)}`,
    ),

  getRevenueOverview: (
    filter: AnalyticsFilterParams | DashboardPeriod = "monthly",
  ) =>
    fetcher<RevenueOverviewResponse>(
      `/admin/analytics/revenue-overview${buildAnalyticsQueryString(filter)}`,
    ),

  getTopProducts: (
    limit = 4,
    filter?: AnalyticsFilterParams | DashboardPeriod,
  ) =>
    fetcher<TopProductItem[]>(
      `/admin/analytics/top-products${buildAnalyticsQueryString(filter, { limit })}`,
    ),

  getVendorPromoCodes: () =>
    fetcher<VendorPromoCodesListResponse>("/admin/vendor-promo-codes"),

  createVendorPromoCode: (payload: CreateVendorPromoCodePayload) =>
    fetcher<VendorPromoCodeRecord>("/admin/vendor-promo-codes", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateVendorPromoCode: (
    id: string,
    payload: Partial<CreateVendorPromoCodePayload>,
  ) =>
    fetcher<VendorPromoCodeRecord>(`/admin/vendor-promo-codes/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteVendorPromoCode: (id: string) =>
    fetcher<{ success: boolean }>(`/admin/vendor-promo-codes/${id}`, {
      method: "DELETE",
    }),
};
