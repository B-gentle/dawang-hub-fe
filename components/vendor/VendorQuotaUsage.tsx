"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { LuCrown, LuHardDrive, LuPackage } from "react-icons/lu";
import { vendorApi, VendorDashboardStats } from "@/lib/api/vendor-api";
import {
  formatProductUsage,
  formatStorageUsage,
  quotaBarClass,
  quotaPercent,
} from "@/lib/utils/plan-quota";

interface VendorQuotaUsageProps {
  stats?: VendorDashboardStats | null;
}

function UsageMeter({
  label,
  icon,
  valueLabel,
  percent,
}: {
  label: string;
  icon: ReactNode;
  valueLabel: string;
  percent: number | null;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3 text-[11px]">
        <span className="font-bold uppercase tracking-wider text-[#76726E] inline-flex items-center gap-1.5">
          {icon}
          {label}
        </span>
        <span className="font-semibold text-[#151413]">{valueLabel}</span>
      </div>
      {percent === null ? (
        <p className="text-[10px] text-[#76726E]">No cap on this plan</p>
      ) : (
        <div className="h-1.5 rounded-full bg-[#EAE8E4] overflow-hidden">
          <div
            className={`h-full ${quotaBarClass(percent)}`}
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  );
}

export function VendorQuotaUsage({ stats: statsProp }: VendorQuotaUsageProps) {
  const [fetched, setFetched] = useState<VendorDashboardStats | null>(null);

  useEffect(() => {
    if (statsProp) return;
    let active = true;
    vendorApi
      .getMyDashboard()
      .then((data) => {
        if (active) setFetched(data);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [statsProp]);

  const stats = statsProp ?? fetched;
  if (!stats) return null;

  const planName = stats.planName || stats.planId || "Current plan";
  const productPercent = quotaPercent(stats.totalProducts, stats.maxProducts);
  const storagePercent = quotaPercent(
    stats.storageUsedBytes,
    stats.maxStorageBytes,
  );
  const atLimit =
    (productPercent !== null && productPercent >= 100) ||
    (storagePercent !== null && storagePercent >= 100);

  return (
    <div className="bg-white rounded-xl border border-[#EAE8E4] p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#C4956A]">
            Subscription usage
          </p>
          <p className="mt-1 text-sm font-bold capitalize inline-flex items-center gap-1.5">
            <LuCrown className="w-3.5 h-3.5 text-[#C4956A]" />
            {planName}
          </p>
        </div>
        <Link
          href="/pricing"
          className="shrink-0 px-3 py-1.5 rounded-md border border-[#EAE8E4] text-[10px] font-bold uppercase tracking-wider text-[#151413] hover:border-[#C4956A]"
        >
          {atLimit ? "Upgrade plan" : "View plans"}
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <UsageMeter
          label="Products"
          icon={<LuPackage className="w-3.5 h-3.5 text-[#C4956A]" />}
          valueLabel={formatProductUsage(
            stats.totalProducts,
            stats.maxProducts,
          )}
          percent={productPercent}
        />
        <UsageMeter
          label="Media storage"
          icon={<LuHardDrive className="w-3.5 h-3.5 text-[#C4956A]" />}
          valueLabel={formatStorageUsage(
            stats.storageUsedBytes,
            stats.maxStorageBytes,
          )}
          percent={storagePercent}
        />
      </div>

      {atLimit && (
        <p className="mt-3 text-[11px] text-rose-700">
          You have reached a plan limit. Upgrade your subscription plan to add
          more products or media.
        </p>
      )}
    </div>
  );
}
