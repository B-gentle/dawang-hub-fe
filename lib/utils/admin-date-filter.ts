import { AnalyticsFilterParams, DashboardPeriod } from "@/lib/api/admin-api";

export const ADMIN_FILTER_PERIODS: Array<{
  value: DashboardPeriod;
  label: string;
  overviewLabel: string;
  badge: string;
}> = [
  {
    value: "weekly",
    label: "Weekly",
    overviewLabel: "Last 7 Days",
    badge: "7D",
  },
  {
    value: "monthly",
    label: "Monthly",
    overviewLabel: "Last 30 Days",
    badge: "30D",
  },
  {
    value: "yearly",
    label: "Yearly",
    overviewLabel: "Last 12 Months",
    badge: "1Y",
  },
  { value: "all", label: "All Time", overviewLabel: "All Time", badge: "ALL" },
];

export interface AdminDateFilterState {
  period: DashboardPeriod;
  startDate: string;
  endDate: string;
}

export const DEFAULT_ADMIN_DATE_FILTER: AdminDateFilterState = {
  period: "monthly",
  startDate: "",
  endDate: "",
};

export function hasCustomDateRange(
  filter?: Partial<AdminDateFilterState>,
): boolean {
  return Boolean(filter?.startDate || filter?.endDate);
}

export function buildAnalyticsFilterParams(
  state: AdminDateFilterState,
): AnalyticsFilterParams {
  if (hasCustomDateRange(state)) {
    return {
      startDate: state.startDate || undefined,
      endDate: state.endDate || undefined,
    };
  }
  return { period: state.period };
}

export function getActiveFilterLabel(
  filter?: Partial<AdminDateFilterState>,
): string {
  if (hasCustomDateRange(filter)) {
    return "Custom Range";
  }

  return (
    ADMIN_FILTER_PERIODS.find((p) => p.value === (filter?.period || "monthly"))
      ?.label || "Monthly"
  );
}

export function getActiveFilterBadge(
  filter?: Partial<AdminDateFilterState>,
): string {
  if (hasCustomDateRange(filter)) {
    return "CUSTOM";
  }

  return (
    ADMIN_FILTER_PERIODS.find((p) => p.value === (filter?.period || "monthly"))
      ?.badge || "30D"
  );
}

export function getFilterPeriodSubtitle(
  filter?: AnalyticsFilterParams,
  noun = "Best performing",
): string {
  if (filter?.startDate || filter?.endDate) {
    return `${noun} in selected date range`;
  }

  switch (filter?.period) {
    case "weekly":
      return `${noun} in the last 7 days`;
    case "yearly":
      return `${noun} in the last 12 months`;
    case "all":
      return `${noun} of all time`;
    case "monthly":
    default:
      return `${noun} in the last 30 days`;
  }
}
