"use client";

import { useState, useEffect } from "react";
import { FiRefreshCw } from "react-icons/fi";
import {
  adminApi,
  AnalyticsFilterParams,
  DashboardPeriod,
  RevenueOverviewResponse,
} from "@/lib/api/admin-api";

interface RevenueOverviewChartProps {
  externalFilter?: AnalyticsFilterParams;
}

export default function RevenueOverviewChart({
  externalFilter,
}: RevenueOverviewChartProps) {
  const [localPeriod, setLocalPeriod] = useState<DashboardPeriod>("monthly");
  const [metric, setMetric] = useState<"vendorSales" | "serviceFees">(
    "vendorSales",
  );
  const [data, setData] = useState<RevenueOverviewResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const hasExternalRange = Boolean(
    externalFilter?.startDate || externalFilter?.endDate,
  );
  const activeFilter: AnalyticsFilterParams = externalFilter
    ? externalFilter
    : { period: localPeriod };

  useEffect(() => {
    let active = true;

    const fetchRevenue = async () => {
      try {
        setLoading(true);
        const res = await adminApi.getRevenueOverview(activeFilter);
        if (active && res) {
          setData(res);
        }
      } catch (err) {
        console.error("Failed to load revenue overview analytics:", err);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchRevenue();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFilter.period, activeFilter.startDate, activeFilter.endDate]);

  const chartItems = data?.data || [];
  const getPointValue = (item: (typeof chartItems)[number]) =>
    metric === "serviceFees"
      ? Number(item.serviceFees ?? 0)
      : Number(item.vendorSales ?? item.revenue ?? 0);

  const maxValue = Math.max(...chartItems.map(getPointValue), 1);
  const comparison = data?.comparedToPreviousPeriodPercentage ?? 0;
  const isPositiveComparison = comparison >= 0;

  return (
    <div className="bg-white p-6 sm:p-8 rounded-lg border border-[#EAE8E4] flex flex-col gap-6 font-sans shadow-xs">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-xl font-bold text-[#151413]">
            Revenue &amp; Service Fees Overview
          </h2>
          <p className="text-xs text-[#76726E] mt-0.5">
            {metric === "vendorSales"
              ? "Vendor product sales volume across paid orders"
              : "Platform service fees collected (capped at ₦5,000/order)"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center bg-[#FAF9F6] border border-[#EAE8E4] rounded-md p-0.5">
            <button
              type="button"
              onClick={() => setMetric("vendorSales")}
              className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                metric === "vendorSales"
                  ? "bg-[#151413] text-white"
                  : "text-[#76726E] hover:text-[#151413]"
              }`}
            >
              Vendor Sales
            </button>
            <button
              type="button"
              onClick={() => setMetric("serviceFees")}
              className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                metric === "serviceFees"
                  ? "bg-[#151413] text-white"
                  : "text-[#76726E] hover:text-[#151413]"
              }`}
            >
              Service Fees
            </button>
          </div>

          {!externalFilter && (
            <select
              value={localPeriod}
              onChange={(e) =>
                setLocalPeriod(e.target.value as DashboardPeriod)
              }
              className="px-3 py-1.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md text-xs font-semibold text-[#151413] focus:outline-hidden focus:border-[#C4956A] cursor-pointer"
            >
              <option value="weekly">Last 7 Days</option>
              <option value="monthly">Last 30 Days</option>
              <option value="yearly">Last 12 Months</option>
              <option value="all">All Time</option>
            </select>
          )}

          {hasExternalRange && (
            <span className="px-2.5 py-1 bg-[#FAF5EF] text-[#C4956A] border border-[#EAE8E4] rounded text-[11px] font-bold uppercase tracking-wider">
              Custom Range
            </span>
          )}
        </div>
      </div>

      {/* Chart Visualizer Area */}
      {loading ? (
        <div className="h-64 flex flex-col items-center justify-center gap-2 text-xs text-[#76726E]">
          <FiRefreshCw className="w-5 h-5 animate-spin text-[#C4956A]" />
          <span>Updating revenue chart...</span>
        </div>
      ) : chartItems.length === 0 ? (
        <div className="h-64 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md flex items-center justify-center text-xs text-[#76726E]">
          No revenue recorded for this period.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {/* Bars Container */}
          <div className="h-64 pt-8 border-b border-[#EAE8E4] flex items-end justify-between gap-2 sm:gap-4 px-2">
            {chartItems.map((item, index) => {
              const val = getPointValue(item);
              const heightPercent = Math.max((val / maxValue) * 100, 4);

              return (
                <div
                  key={`${item.label}-${index}`}
                  className="flex-1 flex flex-col items-center h-full justify-end group relative cursor-pointer"
                >
                  {/* Tooltip on Hover */}
                  <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-opacity bg-[#151413] text-white text-[10px] font-bold py-1.5 px-2.5 rounded-md shadow-md pointer-events-none whitespace-nowrap z-10 text-left">
                    <div>
                      Sales: ₦{Number(item.vendorSales ?? 0).toLocaleString()}
                    </div>
                    <div className="text-[#C4956A]">
                      Fees: ₦{Number(item.serviceFees ?? 0).toLocaleString()}
                    </div>
                  </div>

                  {/* Bar */}
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className={`w-full max-w-12 rounded-t-md transition-all duration-300 ${
                      metric === "serviceFees"
                        ? "bg-emerald-600 hover:bg-emerald-700"
                        : "bg-[#C4956A] hover:bg-[#B38358]"
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* Labels Row */}
          <div className="flex justify-between gap-2 sm:gap-4 px-2 text-[11px] text-[#76726E] font-medium">
            {chartItems.map((item, index) => (
              <span
                key={`${item.label}-lbl-${index}`}
                className="flex-1 text-center truncate"
              >
                {item.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Footer Comparison Percentage */}
      <div className="pt-3 border-t border-[#EAE8E4] flex justify-between items-center text-xs text-[#76726E]">
        <span>Platform revenue vs. previous period</span>
        {data?.period === "all" ? (
          <span className="font-bold text-xs text-[#76726E]">All Time</span>
        ) : (
          <span
            className={`font-bold text-sm ${
              isPositiveComparison ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {isPositiveComparison ? "+" : ""}
            {comparison}%
          </span>
        )}
      </div>
    </div>
  );
}
