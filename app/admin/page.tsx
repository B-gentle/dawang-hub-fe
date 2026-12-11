"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import Cookies from "js-cookie";
import {
  LuPlus,
  LuDownload,
  LuTrendingUp,
  LuShoppingBag,
  LuUsers,
  LuDollarSign,
  LuRefreshCw,
  LuHardDrive,
  LuShieldCheck,
} from "react-icons/lu";
import Loading from "@/app/loading";
import { apiClient } from "@/lib/api-client";
import { UserProfile } from "@/lib/api/auth-api";
import {
  adminApi,
  AnalyticsFilterParams,
  DashboardAnalyticsResponse,
  DashboardKPIs,
} from "@/lib/api/admin-api";
import { vendorApi, PlatformStorageStats } from "@/lib/api/vendor-api";
import { formatBytes } from "@/lib/utils/format-bytes";
import { getTimeGreeting } from "@/lib/utils/date";
import {
  AdminDateFilterState,
  DEFAULT_ADMIN_DATE_FILTER,
  buildAnalyticsFilterParams,
  getActiveFilterBadge,
  hasCustomDateRange,
} from "@/lib/utils/admin-date-filter";
import AdminDateFilterBar from "@/components/admin/AdminDateFilterBar";
import RevenueOverviewChart from "@/components/admin/RevenueOverviewChart";
import TopProductsCard from "@/components/admin/TopProductsCard";
import RecentOrdersTable from "@/components/admin/RecentOrdersTable";
import InventoryAlertsCard from "@/components/admin/InventoryAlertsCard";

const TOKEN_COOKIE_NAME =
  process.env.NEXT_PUBLIC_AUTH_TOKEN_COOKIE_NAME || "dawang_token";

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [kpiLoading, setKpiLoading] = useState(false);
  const [filterState, setFilterState] = useState<AdminDateFilterState>(
    DEFAULT_ADMIN_DATE_FILTER,
  );

  const [adminUser, setAdminUser] = useState<UserProfile | null>(null);
  const [analyticsData, setAnalyticsData] =
    useState<DashboardAnalyticsResponse | null>(null);
  const [greeting, setGreeting] = useState<string>("Good day");
  const [storageStats, setStorageStats] = useState<PlatformStorageStats | null>(
    null,
  );

  const isCustom = hasCustomDateRange(filterState);
  const activeFilter = useMemo(
    () => buildAnalyticsFilterParams(filterState),
    [filterState],
  );
  const activeBadge = getActiveFilterBadge(filterState);

  const fetchKpisForFilter = useCallback(
    async (filter: AnalyticsFilterParams) => {
      try {
        setKpiLoading(true);
        const res = await adminApi.getDashboardAnalytics(filter);
        setAnalyticsData(res);
      } catch (err) {
        console.error("Failed to filter dashboard KPIs:", err);
      } finally {
        setKpiLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;

    const fetchDashboardData = async () => {
      const token = Cookies.get(TOKEN_COOKIE_NAME);
      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const [meRes, analyticsRes, storageRes] = await Promise.allSettled([
          apiClient.getMe(),
          adminApi.getDashboardAnalytics(
            buildAnalyticsFilterParams(DEFAULT_ADMIN_DATE_FILTER),
          ),
          vendorApi.getPlatformStorageStatsAdmin(),
        ]);

        if (!active) return;

        if (meRes.status === "fulfilled" && meRes.value) {
          setAdminUser(meRes.value as UserProfile);
        }

        if (analyticsRes.status === "fulfilled" && analyticsRes.value) {
          setAnalyticsData(analyticsRes.value);
        }

        if (storageRes.status === "fulfilled" && storageRes.value) {
          setStorageStats(storageRes.value);
        }
      } catch (err) {
        console.error("Failed to load admin dashboard analytics:", err);
      } finally {
        if (active) setLoading(false);
      }
    };

    queueMicrotask(() => {
      if (active) {
        setGreeting(getTimeGreeting());
        fetchDashboardData();
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const handleFilterChange = (next: AdminDateFilterState) => {
    setFilterState(next);
    fetchKpisForFilter(buildAnalyticsFilterParams(next));
  };

  const kpis: DashboardKPIs | undefined = analyticsData?.kpis;
  const financial = analyticsData?.financial;
  const adminName = adminUser?.firstName ? adminUser.firstName : "Admin";

  const renderGrowthBadge = (percentage?: number) => {
    if (!isCustom && filterState.period === "all") {
      return (
        <span className="text-[11px] font-semibold text-[#76726E]">
          Lifetime
        </span>
      );
    }
    if (isCustom && (!filterState.startDate || !filterState.endDate)) {
      return (
        <span className="text-[11px] font-semibold text-[#76726E]">Range</span>
      );
    }
    const value = percentage ?? 0;
    const isPositive = value >= 0;
    return (
      <span
        className={`text-xs font-semibold ${
          isPositive ? "text-emerald-600" : "text-rose-600"
        }`}
      >
        {isPositive ? "↑" : "↓"} {Math.abs(value)}%
      </span>
    );
  };

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="flex flex-col gap-8 font-sans">
      {/* Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold tracking-[0.15em] uppercase text-[#C4956A]">
            OVERVIEW
          </span>
          <h1 className="font-heading text-3xl font-bold text-[#1A1A1A] mt-1">
            {greeting}, {adminName}.
          </h1>
          <p className="text-sm text-[#76726E] mt-1">
            Here’s what’s happening across GlobexMall today.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/transactions"
            className="px-4 py-2 bg-white border border-[#EAE8E4] text-[#1A1A1A] text-xs font-bold tracking-wider uppercase rounded-md hover:bg-[#FAF9F6] transition-colors flex items-center gap-2"
          >
            <LuDownload className="w-4 h-4" /> Financial Ledger
          </Link>
          <Link
            href="/admin/products?action=add"
            className="px-4 py-2 bg-[#171514] text-white text-xs font-bold tracking-wider uppercase rounded-md hover:bg-[#2A2725] transition-colors flex items-center gap-2"
          >
            <LuPlus className="w-4 h-4" /> Add Product
          </Link>
        </div>
      </div>

      {/* Summary Period & Custom Date Range Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white px-4 py-3 rounded-lg border border-[#EAE8E4]">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#76726E]">
            Analytics Window:
          </span>
          {kpiLoading && (
            <LuRefreshCw className="w-3.5 h-3.5 animate-spin text-[#C4956A]" />
          )}
        </div>

        <AdminDateFilterBar
          value={filterState}
          onChange={handleFilterChange}
          presetLabelMode="overview"
          disabled={kpiLoading}
        />
      </div>

      {/* Primary KPI Metrics Grid */}
      <div
        className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 transition-opacity ${
          kpiLoading ? "opacity-60" : "opacity-100"
        }`}
      >
        {/* 1. Platform Revenue (Service Fees + Subscriptions) */}
        <div className="bg-[#171514] text-white p-6 rounded-lg border border-[#2A2725] flex flex-col justify-between min-h-38 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="p-2 bg-[#2A2725] text-[#C4956A] rounded-md">
              <LuTrendingUp className="w-5 h-5" />
            </div>
            {renderGrowthBadge(
              kpis?.platformRevenueGrowthPercentage ??
                kpis?.revenueGrowthPercentage,
            )}
          </div>
          <div>
            <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#A39E98]">
              PLATFORM REVENUE ({activeBadge})
            </span>
            <p className="font-heading text-2xl font-bold text-[#C4956A]">
              ₦
              {Number(
                kpis?.platformRevenue ?? kpis?.totalRevenue ?? 0,
              ).toLocaleString()}
            </p>
            <p className="text-[11px] text-[#A39E98] mt-0.5">
              Net Profit: ₦
              {Number(financial?.netPlatformProfit ?? 0).toLocaleString()} after
              gateway fees
            </p>
          </div>
        </div>

        {/* 2. Vendor Sales GMV */}
        <div className="bg-white p-6 rounded-lg border border-[#EAE8E4] flex flex-col justify-between min-h-38 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="p-2 bg-[#FAF5EF] text-[#C4956A] rounded-md">
              <LuDollarSign className="w-5 h-5" />
            </div>
            {renderGrowthBadge(kpis?.vendorSalesGrowthPercentage)}
          </div>
          <div>
            <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#76726E]">
              VENDOR SALES ({activeBadge})
            </span>
            <p className="font-heading text-2xl font-bold text-[#1A1A1A]">
              ₦{Number(kpis?.vendorSales ?? 0).toLocaleString()}
            </p>
            <p className="text-[11px] text-[#76726E] mt-0.5">
              Avg Order: ₦{Number(kpis?.avgOrderValue ?? 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* 3. Total Orders */}
        <div className="bg-white p-6 rounded-lg border border-[#EAE8E4] flex flex-col justify-between min-h-38 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="p-2 bg-[#FAF5EF] text-[#C4956A] rounded-md">
              <LuShoppingBag className="w-5 h-5" />
            </div>
            {renderGrowthBadge(kpis?.ordersGrowthPercentage)}
          </div>
          <div>
            <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#76726E]">
              ORDERS ({activeBadge})
            </span>
            <div className="flex items-baseline gap-2">
              <p className="font-heading text-2xl font-bold text-[#1A1A1A]">
                {kpis?.totalOrders ?? 0}
              </p>
              <span className="text-xs font-semibold text-emerald-700">
                ({kpis?.paidOrders ?? 0} paid)
              </span>
            </div>
            <p className="text-[11px] text-[#76726E] mt-0.5">
              {Math.max(0, (kpis?.totalOrders ?? 0) - (kpis?.paidOrders ?? 0))}{" "}
              other / unpaid
            </p>
          </div>
        </div>

        {/* 4. Total Customers */}
        <div className="bg-white p-6 rounded-lg border border-[#EAE8E4] flex flex-col justify-between min-h-38 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="p-2 bg-[#FAF5EF] text-[#C4956A] rounded-md">
              <LuUsers className="w-5 h-5" />
            </div>
            {renderGrowthBadge(kpis?.customersGrowthPercentage)}
          </div>
          <div>
            <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#76726E]">
              CUSTOMERS ({activeBadge})
            </span>
            <p className="font-heading text-2xl font-bold text-[#1A1A1A]">
              {kpis?.totalCustomers ?? 0}
            </p>
          </div>
        </div>
      </div>

      {/* Financial Breakdown & Platform Storage Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-lg border border-[#EAE8E4] flex flex-col justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#76726E]">
            Order Service Fees
          </span>
          <p className="font-heading text-lg font-bold text-[#1A1A1A] mt-1">
            ₦{Number(financial?.orderServiceFees ?? 0).toLocaleString()}
          </p>
          <span className="text-[11px] text-[#76726E] mt-0.5">
            {financial?.platformFeeCapNaira
              ? `Cap: ₦${financial.platformFeeCapNaira.toLocaleString()} (${financial.cappedOrdersCount} capped)`
              : "Uncapped"}
          </span>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#EAE8E4] flex flex-col justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#76726E]">
            Storefront Subscriptions
          </span>
          <p className="font-heading text-lg font-bold text-[#1A1A1A] mt-1">
            ₦{Number(financial?.subscriptionRevenue ?? 0).toLocaleString()}
          </p>
          <span className="text-[11px] text-[#76726E] mt-0.5">
            {financial?.subscriptionDiscounts
              ? `₦${financial.subscriptionDiscounts.toLocaleString()} promo discounts`
              : `${financial?.freePromoActivations ?? 0} free promo activations`}
          </span>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#EAE8E4] flex flex-col justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#76726E]">
            Monnify Gateway Fees
          </span>
          <p className="font-heading text-lg font-bold text-amber-700 mt-1">
            -₦{Number(financial?.gatewayProcessingFees ?? 0).toLocaleString()}
          </p>
          <span className="text-[11px] text-[#76726E] mt-0.5">
            1.5% (capped ₦2,000) + 7.5% VAT
          </span>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#EAE8E4] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#76726E]">
              Live Escrow Held
            </span>
            <LuShieldCheck className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <p className="font-heading text-lg font-bold text-emerald-700 mt-1">
            ₦{Number(financial?.escrowHeldTotal ?? 0).toLocaleString()}
          </p>
          <span className="text-[11px] text-[#76726E] mt-0.5">
            Pending buyer delivery confirmation
          </span>
        </div>

        <Link
          href="/admin/vendors?sort=storage_desc"
          className="bg-white p-4 rounded-lg border border-[#EAE8E4] hover:border-[#C4956A] transition-colors flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#76726E]">
              Platform Storage
            </span>
            <LuHardDrive className="w-3.5 h-3.5 text-[#C4956A]" />
          </div>
          <p className="font-heading text-lg font-bold text-[#1A1A1A] mt-1">
            {formatBytes(storageStats?.totalPlatformStorageBytes)}
          </p>
          <span className="text-[11px] text-[#76726E] mt-0.5">
            {storageStats?.accountLimitBytes
              ? `of ${formatBytes(storageStats.accountLimitBytes)}`
              : "Cloudinary"}
          </span>
        </Link>
      </div>

      {/* Revenue Overview Section */}
      <RevenueOverviewChart externalFilter={activeFilter} />
      {/* Top Products Section */}
      <TopProductsCard filter={activeFilter} />
      {/* Recent Orders Section */}
      <RecentOrdersTable />
      {/* Inventory Alert section */}
      <InventoryAlertsCard alerts={analyticsData?.inventoryAlerts} />
    </div>
  );
}
