import { fetcher } from "./fetcher";
import {
  AnalyticsFilterParams,
  DashboardPeriod,
  RevenueOverviewResponse,
  TopProductItem,
  buildAnalyticsQueryString,
} from "./admin-api";

export type {
  AnalyticsFilterParams,
  DashboardPeriod,
  RevenueDataPoint,
  RevenueOverviewResponse,
  TopProductItem,
} from "./admin-api";

export interface TopVendorItem {
  id: string;
  storeName: string;
  slug: string;
  logoUrl: string | null;
  orderCount: number;
  vendorSales: number;
  vendorEarnings: number;
  platformFeeEarned: number;
  /** @deprecated Legacy alias */
  grossSales?: number;
}

export const analyticsApi = {
  getRevenueOverview: (
    filter: AnalyticsFilterParams | DashboardPeriod = "monthly",
  ) =>
    fetcher<RevenueOverviewResponse>(
      `/admin/analytics/revenue-overview${buildAnalyticsQueryString(filter)}`,
    ),

  getTopProducts: (
    limit = 10,
    filter?: AnalyticsFilterParams | DashboardPeriod,
  ) =>
    fetcher<TopProductItem[]>(
      `/admin/analytics/top-products${buildAnalyticsQueryString(filter, { limit })}`,
    ),

  getTopVendors: (
    filter: AnalyticsFilterParams | DashboardPeriod = "monthly",
    limit = 5,
  ) =>
    fetcher<TopVendorItem[]>(
      `/admin/analytics/top-vendors${buildAnalyticsQueryString(filter, { limit })}`,
    ),
};
