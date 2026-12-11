"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  LuCheck,
  LuSparkles,
  LuCreditCard,
  LuRefreshCw,
  LuArrowRight,
  LuPackage,
  LuHardDrive,
  LuTag,
  LuX,
} from "react-icons/lu";
import { toast } from "sonner";
import { systemConfigApi, VendorPlanConfig } from "@/lib/api/system-config-api";
import { vendorApi, VendorPromoValidationResult } from "@/lib/api/vendor-api";

interface VendorPlanCheckoutProps {
  mode?: "checkout" | "showcase";
  siteName?: string;
  slug?: string;
  rootDomain?: string;
  resolvedAccountName?: string;
  bankName?: string;
  selectedPlanId?: string;
  submitting?: boolean;
  onSelectPlan?: (planId: string) => void;
  onPayAndLaunch?: (promoCode?: string) => void;
}

function formatStorageLimit(maxStorageMb?: number | null): string {
  if (
    maxStorageMb === null ||
    maxStorageMb === undefined ||
    maxStorageMb <= 0
  ) {
    return "Unlimited storage";
  }
  if (maxStorageMb >= 1024) {
    const gb = maxStorageMb / 1024;
    return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB media storage`;
  }
  return `${maxStorageMb} MB media storage`;
}

function formatProductLimit(maxProducts?: number | null): string {
  if (maxProducts === null || maxProducts === undefined || maxProducts <= 0) {
    return "Unlimited products";
  }
  return `Up to ${maxProducts.toLocaleString()} products`;
}

export function VendorPlanCheckout({
  mode = "checkout",
  siteName = "",
  slug = "",
  rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "globexmall.com",
  resolvedAccountName = "",
  bankName = "",
  selectedPlanId = "",
  submitting = false,
  onSelectPlan,
  onPayAndLaunch,
}: VendorPlanCheckoutProps) {
  const [plans, setPlans] = useState<VendorPlanConfig[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [promoOpen, setPromoOpen] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [promoApplying, setPromoApplying] = useState(false);
  const [appliedPromo, setAppliedPromo] =
    useState<VendorPromoValidationResult | null>(null);
  const lastValidatedPlanId = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    systemConfigApi
      .getPublicConfig()
      .then((cfg) => {
        if (!active) return;
        const dbPlans = cfg.vendorPlans || [];
        setPlans(dbPlans);
        if (
          mode === "checkout" &&
          onSelectPlan &&
          dbPlans.length > 0 &&
          !dbPlans.some((p) => p.id === selectedPlanId)
        ) {
          const recommended = dbPlans.find((p) => p.recommended) || dbPlans[0];
          onSelectPlan(recommended.id);
        }
      })
      .catch(() => {
        if (active) {
          toast.error("Could not load subscription plans");
        }
      })
      .finally(() => {
        if (active) setLoadingPlans(false);
      });

    return () => {
      active = false;
    };
  }, [mode, onSelectPlan, selectedPlanId]);

  const applyPromoCode = async (rawCode?: string, planId?: string) => {
    const code = (rawCode ?? promoInput).trim();
    const targetPlanId = planId || selectedPlanId;
    if (!code || !targetPlanId) return;

    try {
      setPromoApplying(true);
      const result = await vendorApi.validatePromo(code, targetPlanId);
      setAppliedPromo(result);
      setPromoInput(result.code);
      lastValidatedPlanId.current = targetPlanId;
      toast.success(`Promo ${result.code} applied`);
    } catch (err) {
      setAppliedPromo(null);
      toast.error(err instanceof Error ? err.message : "Invalid promo code");
    } finally {
      setPromoApplying(false);
    }
  };

  const clearPromo = () => {
    setAppliedPromo(null);
    setPromoInput("");
    lastValidatedPlanId.current = null;
  };

  useEffect(() => {
    if (mode !== "checkout" || !appliedPromo || !selectedPlanId) return;
    if (lastValidatedPlanId.current === selectedPlanId) return;

    let active = true;
    vendorApi
      .validatePromo(appliedPromo.code, selectedPlanId)
      .then((result) => {
        if (!active) return;
        setAppliedPromo(result);
        lastValidatedPlanId.current = selectedPlanId;
      })
      .catch((err) => {
        if (!active) return;
        clearPromo();
        toast.error(
          err instanceof Error
            ? `${err.message} Promo cleared for this plan.`
            : "Promo is not valid for this plan and was removed.",
        );
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPlanId, mode]);

  const activePlan =
    plans.find((p) => p.id === selectedPlanId) ||
    plans.find((p) => p.recommended) ||
    plans[0];

  const subtotal = Number(activePlan?.price || 0);
  const discountAmount = appliedPromo?.discountAmount ?? 0;
  const totalDue = appliedPromo?.finalAmount ?? subtotal;

  if (loadingPlans) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 flex flex-col items-center justify-center gap-2 text-xs text-[#76726E]">
        <LuRefreshCw className="w-6 h-6 animate-spin text-[#C4956A]" />
        <span>Loading subscription plans...</span>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="text-center space-y-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#C4956A]">
          {mode === "showcase"
            ? "Transparent Vendor Plans"
            : "Final Step • Storefront Activation"}
        </span>
        <h2 className="font-heading text-2xl sm:text-3xl font-extrabold uppercase">
          {mode === "showcase"
            ? "Simple Pricing for Every Storefront"
            : "Choose Your Billing Cycle"}
        </h2>
        {mode === "showcase" ? (
          <p className="text-xs text-[#76726E] max-w-xl mx-auto">
            Launch your own branded storefront subdomain with automated bank
            escrow, instant payouts, and full catalog control. Upgrade anytime
            as your inventory grows.
          </p>
        ) : (
          <p className="text-xs text-[#76726E] max-w-lg mx-auto">
            Launching{" "}
            <span className="font-bold text-[#151413]">{siteName}</span> ({slug}
            .{rootDomain}) • Payouts to{" "}
            <span className="font-bold text-[#151413]">
              {resolvedAccountName}
            </span>{" "}
            ({bankName})
          </p>
        )}
      </div>

      {/* Plan Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {plans.map((plan) => {
          const selected = mode === "checkout" && plan.id === activePlan?.id;
          return (
            <div
              key={plan.id}
              onClick={
                mode === "checkout" && onSelectPlan
                  ? () => onSelectPlan(plan.id)
                  : undefined
              }
              className={`relative rounded-xl p-5 border transition-all flex flex-col justify-between ${
                mode === "checkout" ? "cursor-pointer" : ""
              } ${
                selected || (mode === "showcase" && plan.recommended)
                  ? "bg-white border-[#151413] ring-2 ring-[#C4956A] shadow-lg"
                  : "bg-white border-[#EAE8E4] hover:border-[#C4956A]"
              }`}
            >
              {plan.recommended && (
                <span className="absolute -top-3 right-4 px-2.5 py-0.5 rounded-full bg-[#151413] text-[#C4956A] text-[9px] font-bold uppercase tracking-widest flex items-center gap-1">
                  <LuSparkles className="w-3 h-3" /> Best Value
                </span>
              )}

              <div className="space-y-3.5">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#C4956A]">
                    {plan.positioning}
                  </span>
                  <h3 className="font-heading text-sm font-bold uppercase tracking-wider mt-0.5">
                    {plan.name}
                  </h3>
                </div>

                <div className="pb-3.5 border-b border-[#EAE8E4] space-y-1">
                  <div className="text-2xl font-extrabold">
                    ₦{Number(plan.price).toLocaleString()}
                  </div>
                  <div className="text-[11px] text-[#76726E] font-medium">
                    Effective: {plan.effectiveMonthlyLabel}
                  </div>
                  {plan.savingsLabel ? (
                    <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                      {plan.savingsLabel}
                    </span>
                  ) : (
                    <span className="inline-block text-[10px] text-[#A39E98]">
                      Standard billing rate
                    </span>
                  )}
                </div>

                {/* Explicit Plan Quotas */}
                <div className="p-2.5 rounded-lg bg-[#FAF9F6] border border-[#EAE8E4] space-y-1.5 text-[11px]">
                  <div className="flex items-center gap-2 font-semibold text-[#151413]">
                    <LuPackage className="w-3.5 h-3.5 text-[#C4956A] shrink-0" />
                    <span>{formatProductLimit(plan.maxProducts)}</span>
                  </div>
                  <div className="flex items-center gap-2 font-semibold text-[#151413]">
                    <LuHardDrive className="w-3.5 h-3.5 text-[#C4956A] shrink-0" />
                    <span>{formatStorageLimit(plan.maxStorageMb)}</span>
                  </div>
                </div>

                <ul className="space-y-2 text-[11px]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <LuCheck className="w-3.5 h-3.5 text-[#C4956A] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {mode === "checkout" ? (
                <div className="mt-5 pt-3.5 border-t border-[#EAE8E4] flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
                  <span>{selected ? "Selected" : "Select"}</span>
                  <span
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      selected
                        ? "bg-[#151413] border-[#151413] text-[#C4956A]"
                        : "border-[#EAE8E4]"
                    }`}
                  >
                    {selected && <LuCheck className="w-2.5 h-2.5" />}
                  </span>
                </div>
              ) : (
                <Link
                  href={`/vendor/setup?plan=${encodeURIComponent(plan.id)}`}
                  className={`mt-5 py-2.5 px-4 rounded-md text-[11px] font-bold uppercase tracking-widest flex items-center justify-center gap-1.5 transition-colors ${
                    plan.recommended
                      ? "bg-[#151413] text-white hover:bg-[#2A2725]"
                      : "bg-[#FAF9F6] border border-[#EAE8E4] text-[#151413] hover:border-[#C4956A]"
                  }`}
                >
                  <span>Start with {plan.name}</span>
                  <LuArrowRight className="w-3.5 h-3.5 text-[#C4956A]" />
                </Link>
              )}
            </div>
          );
        })}
      </div>

      {mode === "checkout" && activePlan && (
        <div className="bg-white p-6 rounded-xl border border-[#EAE8E4] space-y-4">
          {!appliedPromo && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setPromoOpen((v) => !v)}
                className="text-[11px] font-bold uppercase tracking-wider text-[#C4956A] hover:text-[#151413] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LuTag className="w-3.5 h-3.5" />
                {promoOpen ? "Hide promo code" : "Have a promo code?"}
              </button>
              {promoOpen && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) =>
                      setPromoInput(e.target.value.toUpperCase())
                    }
                    placeholder="Enter promo code"
                    className="flex-1 px-3 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md text-xs font-mono focus:outline-hidden focus:border-[#C4956A]"
                  />
                  <button
                    type="button"
                    onClick={() => applyPromoCode()}
                    disabled={promoApplying || !promoInput.trim()}
                    className="px-4 py-2.5 bg-[#151413] text-white text-[11px] font-bold uppercase tracking-wider rounded-md disabled:opacity-50 cursor-pointer"
                  >
                    {promoApplying ? "Applying..." : "Apply"}
                  </button>
                </div>
              )}
            </div>
          )}

          {appliedPromo && (
            <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs">
              <span className="font-semibold text-emerald-900">
                Promo <span className="font-mono">{appliedPromo.code}</span>{" "}
                applied
              </span>
              <button
                type="button"
                onClick={clearPromo}
                className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-800 hover:text-[#151413] cursor-pointer"
              >
                <LuX className="w-3.5 h-3.5" /> Remove
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs w-full space-y-1">
              <p className="font-bold uppercase tracking-wider">
                {activePlan.name} Subscription
              </p>
              <div className="flex items-center justify-between text-[#76726E]">
                <span>Plan subtotal</span>
                <span className="font-semibold text-[#151413]">
                  ₦{subtotal.toLocaleString()}
                </span>
              </div>
              {appliedPromo && discountAmount > 0 && (
                <div className="flex items-center justify-between text-emerald-700">
                  <span>Promo discount ({appliedPromo.code})</span>
                  <span className="font-semibold">
                    -₦{discountAmount.toLocaleString()}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between pt-1 border-t border-[#EAE8E4] font-bold text-[#151413]">
                <span>Total due today</span>
                <span>₦{totalDue.toLocaleString()}</span>
              </div>
              <p className="text-[#76726E] mt-0.5">
                Your account will automatically upgrade to Vendor upon payment
                confirmation.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onPayAndLaunch?.(appliedPromo?.code)}
              disabled={submitting}
              className="w-full sm:w-auto px-6 py-3.5 bg-[#151413] text-white text-xs font-bold uppercase tracking-widest rounded-md hover:bg-[#2A2725] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <LuRefreshCw className="w-4 h-4 animate-spin text-[#C4956A]" />
              ) : (
                <LuCreditCard className="w-4 h-4 text-[#C4956A]" />
              )}
              <span>
                {submitting
                  ? "Preparing Checkout..."
                  : totalDue <= 0
                    ? "Activate Storefront Free"
                    : `Pay ₦${totalDue.toLocaleString()} & Launch`}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
