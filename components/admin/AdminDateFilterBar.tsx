"use client";

import { LuCalendar, LuX } from "react-icons/lu";
import { DashboardPeriod } from "@/lib/api/admin-api";
import {
  ADMIN_FILTER_PERIODS,
  AdminDateFilterState,
  hasCustomDateRange,
} from "@/lib/utils/admin-date-filter";

interface AdminDateFilterBarProps {
  value: AdminDateFilterState;
  onChange: (next: AdminDateFilterState) => void;
  showPresets?: boolean;
  presetLabelMode?: "short" | "overview";
  disabled?: boolean;
  className?: string;
}

export default function AdminDateFilterBar({
  value,
  onChange,
  showPresets = true,
  presetLabelMode = "short",
  disabled = false,
  className = "",
}: AdminDateFilterBarProps) {
  const isCustom = hasCustomDateRange(value);

  const handleSelectPeriod = (period: DashboardPeriod) => {
    onChange({ period, startDate: "", endDate: "" });
  };

  const handleDateChange = (startDate: string, endDate: string) => {
    onChange({ ...value, startDate, endDate });
  };

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {showPresets && (
        <div className="flex flex-wrap items-center gap-1">
          {ADMIN_FILTER_PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              disabled={disabled}
              onClick={() => handleSelectPeriod(p.value)}
              className={`px-3 py-1.5 rounded-md text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 ${
                !isCustom && value.period === p.value
                  ? "bg-[#151413] text-white"
                  : "text-[#76726E] hover:text-[#151413] hover:bg-[#FAF9F6]"
              }`}
            >
              {presetLabelMode === "overview" ? p.overviewLabel : p.label}
            </button>
          ))}
        </div>
      )}

      <div
        className={`flex flex-wrap items-center gap-1.5 ${
          showPresets ? "pl-0 sm:pl-2 sm:border-l border-[#EAE8E4]" : ""
        }`}
      >
        <LuCalendar className="w-3.5 h-3.5 text-[#C4956A]" />
        <input
          type="date"
          aria-label="Start date"
          disabled={disabled}
          value={value.startDate}
          max={value.endDate || undefined}
          onChange={(e) => handleDateChange(e.target.value, value.endDate)}
          className="px-2.5 py-1 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md text-xs text-[#151413] focus:outline-hidden focus:border-[#C4956A] disabled:opacity-50"
        />
        <span className="text-xs text-[#76726E]">to</span>
        <input
          type="date"
          aria-label="End date"
          disabled={disabled}
          value={value.endDate}
          min={value.startDate || undefined}
          onChange={(e) => handleDateChange(value.startDate, e.target.value)}
          className="px-2.5 py-1 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md text-xs text-[#151413] focus:outline-hidden focus:border-[#C4956A] disabled:opacity-50"
        />
        {isCustom && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => handleDateChange("", "")}
            className="p-1 text-[#76726E] hover:text-rose-600 cursor-pointer disabled:opacity-50"
            title="Clear custom date range"
          >
            <LuX className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
