import { toast } from "sonner";
import { formatBytes } from "@/lib/utils/format-bytes";

export function isUnlimitedQuota(value?: number | string | null): boolean {
  return (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value)) ||
    Number(value) <= 0
  );
}

export function formatStorageMbHint(maxStorageMb?: number | null): string {
  if (isUnlimitedQuota(maxStorageMb)) return "Unlimited storage";
  const mb = Number(maxStorageMb);
  if (mb >= 1024) {
    const gb = mb / 1024;
    return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`;
  }
  return `${mb.toLocaleString()} MB`;
}

export function formatProductUsage(
  used?: number | null,
  maxProducts?: number | null,
): string {
  const current = Number(used || 0).toLocaleString();
  if (isUnlimitedQuota(maxProducts)) return `${current} / Unlimited`;
  return `${current} / ${Number(maxProducts).toLocaleString()}`;
}

export function formatStorageUsage(
  usedBytes?: number | string | null,
  maxBytes?: number | string | null,
): string {
  const used = formatBytes(usedBytes);
  if (isUnlimitedQuota(maxBytes)) return `${used} / Unlimited`;
  return `${used} / ${formatBytes(maxBytes)}`;
}

export function quotaPercent(
  used?: number | string | null,
  max?: number | string | null,
): number | null {
  if (isUnlimitedQuota(max)) return null;
  const cap = Number(max);
  return Math.min(
    100,
    Math.round((Math.max(0, Number(used || 0)) / cap) * 100),
  );
}

export function quotaBarClass(percent: number | null): string {
  if (percent !== null && percent >= 100) return "bg-rose-500";
  if (percent !== null && percent >= 85) return "bg-amber-500";
  return "bg-[#C4956A]";
}

export function isPlanQuotaError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("product limit") ||
    lower.includes("storage quota") ||
    lower.includes("quota exceeded") ||
    lower.includes("upgrade your plan") ||
    lower.includes("upgrade your subscription")
  );
}

function viewPlansAction(onViewPlans: () => void) {
  return {
    label: "View plans",
    onClick: () => {
      onViewPlans();
    },
  };
}

export function toastVendorApiError(
  err: unknown,
  fallback: string,
  onViewPlans?: () => void,
) {
  const message = err instanceof Error && err.message ? err.message : fallback;
  if (isPlanQuotaError(message)) {
    toast.error(message, {
      description: "Upgrade your subscription plan to raise this limit.",
      action: onViewPlans ? viewPlansAction(onViewPlans) : undefined,
    });
    return;
  }
  toast.error(message);
}

export function quotaPromiseError(
  err: unknown,
  fallback: string,
  onViewPlans?: () => void,
) {
  const message = err instanceof Error && err.message ? err.message : fallback;
  if (!isPlanQuotaError(message) || !onViewPlans) {
    return { message };
  }
  return {
    message,
    description: "Upgrade your subscription plan to raise this limit.",
    action: viewPlansAction(onViewPlans),
  };
}
