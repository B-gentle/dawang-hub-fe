"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LuTag,
  LuPlus,
  LuRefreshCw,
  LuCopy,
  LuTrash2,
  LuX,
  LuSparkles,
} from "react-icons/lu";
import { toast } from "sonner";
import {
  adminApi,
  CreateVendorPromoCodePayload,
  VendorPromoCodeRecord,
  VendorPromoDiscountType,
} from "@/lib/api/admin-api";
import { systemConfigApi, VendorPlanConfig } from "@/lib/api/system-config-api";
import ConfirmDeleteModal from "@/components/ui/ConfirmDeleteModal";
import { isoFromDatetimeLocalInput } from "@/lib/utils/date";
import {
  createEmptyVendorPromoCodeForm,
  formatVendorPromoDiscount,
  formatVendorPromoExpiry,
  formatVendorPromoUsage,
  generateRandomVendorPromoCode,
} from "@/lib/utils/promo-code";

export default function AdminPromoCodesPage() {
  const [codes, setCodes] = useState<VendorPromoCodeRecord[]>([]);
  const [summary, setSummary] = useState({
    totalCodes: 0,
    activeCodes: 0,
    totalRedemptions: 0,
  });
  const [plans, setPlans] = useState<VendorPlanConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(createEmptyVendorPromoCodeForm);
  const [deleteTarget, setDeleteTarget] =
    useState<VendorPromoCodeRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const planLabelById = useMemo(() => {
    const map = new Map<string, string>();
    plans.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [plans]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [promoRes, config] = await Promise.all([
        adminApi.getVendorPromoCodes(),
        systemConfigApi.getPublicConfig(),
      ]);
      setCodes(promoRes.codes);
      setSummary(promoRes.summary);
      setPlans(config.vendorPlans || []);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load promo codes",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Copied ${code}`);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  const handleToggleActive = async (record: VendorPromoCodeRecord) => {
    try {
      setTogglingId(record.id);
      const updated = await adminApi.updateVendorPromoCode(record.id, {
        isActive: !record.isActive,
      });
      setCodes((prev) => prev.map((c) => (c.id === record.id ? updated : c)));
      setSummary((prev) => ({
        ...prev,
        activeCodes: prev.activeCodes + (updated.isActive ? 1 : -1),
      }));
      toast.success(
        updated.isActive ? `${record.code} activated` : `${record.code} paused`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setTogglingId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = form.code.trim().toUpperCase();
    const discountValue = Number(form.discountValue);
    if (!code) {
      toast.error("Promo code is required");
      return;
    }
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      toast.error("Enter a valid discount value");
      return;
    }

    const payload: CreateVendorPromoCodePayload = {
      code,
      description: form.description.trim() || undefined,
      discountType: form.discountType,
      discountValue,
      applicablePlanIds: form.planIds.length > 0 ? form.planIds : null,
      maxUses: form.maxUses.trim() ? Number(form.maxUses) : null,
      maxUsesPerUser: form.maxUsesPerUser.trim()
        ? Number(form.maxUsesPerUser)
        : 1,
      startsAt: isoFromDatetimeLocalInput(form.startsAt),
      expiresAt: isoFromDatetimeLocalInput(form.expiresAt),
      isActive: true,
    };

    try {
      setCreating(true);
      const created = await adminApi.createVendorPromoCode(payload);
      setCodes((prev) => [created, ...prev]);
      setSummary((prev) => ({
        totalCodes: prev.totalCodes + 1,
        activeCodes: prev.activeCodes + 1,
        totalRedemptions: prev.totalRedemptions,
      }));
      toast.success(`Promo ${created.code} created`);
      setForm(createEmptyVendorPromoCodeForm());
      setCreateOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Create failed");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await adminApi.deleteVendorPromoCode(deleteTarget.id);
      setCodes((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setSummary((prev) => ({
        totalCodes: Math.max(0, prev.totalCodes - 1),
        activeCodes: Math.max(
          0,
          prev.activeCodes - (deleteTarget.isActive ? 1 : 0),
        ),
        totalRedemptions: prev.totalRedemptions,
      }));
      toast.success(`${deleteTarget.code} deleted`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  const togglePlanId = (planId: string) => {
    setForm((prev) => {
      const has = prev.planIds.includes(planId);
      return {
        ...prev,
        planIds: has
          ? prev.planIds.filter((id) => id !== planId)
          : [...prev.planIds, planId],
      };
    });
  };

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto font-sans text-[#151413] flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight flex items-center gap-2">
            <LuTag className="w-6 h-6 text-[#C4956A]" />
            Vendor Promo Codes
          </h1>
          <p className="text-sm text-[#76726E] mt-1">
            Percentage or fixed discounts for vendor subscription checkout
            (including 100% free codes).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadData()}
            disabled={loading}
            className="px-3 py-2 border border-[#EAE8E4] rounded-md text-[11px] font-bold uppercase tracking-wider hover:bg-[#FAF9F6] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <LuRefreshCw
              className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setForm(createEmptyVendorPromoCodeForm());
              setCreateOpen(true);
            }}
            className="px-4 py-2 bg-[#151413] text-white rounded-md text-[11px] font-bold uppercase tracking-wider hover:bg-[#2A2725] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LuPlus className="w-3.5 h-3.5 text-[#C4956A]" />
            Create Code
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Total Codes", value: summary.totalCodes },
          { label: "Active Codes", value: summary.activeCodes },
          { label: "Total Redemptions", value: summary.totalRedemptions },
        ].map((m) => (
          <div
            key={m.label}
            className="bg-white border border-[#EAE8E4] rounded-xl p-5"
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#76726E]">
              {m.label}
            </p>
            <p className="text-2xl font-bold mt-1">
              {m.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#EAE8E4] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs min-w-[900px]">
            <thead>
              <tr className="bg-[#FAF9F6] border-b border-[#EAE8E4] text-[10px] font-bold uppercase tracking-wider text-[#76726E]">
                <th className="text-left px-4 py-3">Code</th>
                <th className="text-left px-4 py-3">Discount</th>
                <th className="text-left px-4 py-3">Eligible Plans</th>
                <th className="text-left px-4 py-3">Usage</th>
                <th className="text-left px-4 py-3">Expires</th>
                <th className="text-left px-4 py-3">Active</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && codes.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-[#76726E]"
                  >
                    <LuRefreshCw className="w-5 h-5 animate-spin mx-auto mb-2" />
                    Loading promo codes...
                  </td>
                </tr>
              ) : codes.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-[#76726E]"
                  >
                    No promo codes yet. Create one to offer vendor discounts.
                  </td>
                </tr>
              ) : (
                codes.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-[#EAE8E4] hover:bg-[#FAF9F6]/60"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold">{row.code}</span>
                        <button
                          type="button"
                          onClick={() => copyCode(row.code)}
                          className="p-1 text-[#76726E] hover:text-[#151413] cursor-pointer"
                          title="Copy code"
                        >
                          <LuCopy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {row.description && (
                        <p className="text-[#76726E] mt-0.5 max-w-[200px] truncate">
                          {row.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {formatVendorPromoDiscount(row)}
                    </td>
                    <td className="px-4 py-3">
                      {!row.applicablePlanIds?.length ? (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#C4956A]">
                          All Plans
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {row.applicablePlanIds.map((id) => (
                            <span
                              key={id}
                              className="px-2 py-0.5 rounded-full bg-[#EAE8E4] text-[10px] font-semibold"
                            >
                              {planLabelById.get(id) || id}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono">
                      {formatVendorPromoUsage(row)}
                    </td>
                    <td className="px-4 py-3">
                      {formatVendorPromoExpiry(row.expiresAt)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={togglingId === row.id}
                        onClick={() => handleToggleActive(row)}
                        className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                          row.isActive ? "bg-emerald-600" : "bg-[#EAE8E4]"
                        }`}
                        aria-label={
                          row.isActive ? "Deactivate code" : "Activate code"
                        }
                      >
                        <span
                          className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                            row.isActive ? "left-5" : "left-0.5"
                          }`}
                        />
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(row)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-rose-700 hover:bg-rose-50 rounded-md text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                      >
                        <LuTrash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white border border-[#EAE8E4] rounded-xl shadow-2xl">
            <section className="flex items-center justify-between gap-3 p-5 border-b border-[#EAE8E4]">
              <div>
                <h2 className="font-heading text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                  <LuSparkles className="w-4 h-4 text-[#C4956A]" />
                  Create Promo Code
                </h2>
                <p className="text-[11px] text-[#76726E] mt-0.5">
                  Codes are stored uppercase and apply at vendor checkout.
                </p>
              </div>
              <button
                type="button"
                disabled={creating}
                onClick={() => setCreateOpen(false)}
                className="p-1 text-[#76726E] hover:text-[#151413] cursor-pointer disabled:opacity-50"
              >
                <LuX className="w-5 h-5" />
              </button>
            </section>

            <form
              onSubmit={handleCreate}
              className="p-5 flex flex-col gap-4 text-xs"
            >
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                  Code
                </label>
                <div className="flex gap-2">
                  <input
                    required
                    value={form.code}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        code: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="GLX-SUMMER25"
                    className="flex-1 px-3 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md font-mono focus:outline-hidden focus:border-[#C4956A]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        code: generateRandomVendorPromoCode(),
                      }))
                    }
                    className="px-3 py-2 border border-[#EAE8E4] rounded-md text-[10px] font-bold uppercase tracking-wider hover:bg-[#FAF9F6] cursor-pointer shrink-0"
                  >
                    Generate Random
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                  Description (optional)
                </label>
                <input
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  className="px-3 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md focus:outline-hidden focus:border-[#C4956A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                    Discount Type
                  </label>
                  <select
                    value={form.discountType}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        discountType: e.target.value as VendorPromoDiscountType,
                      }))
                    }
                    className="px-3 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md font-semibold focus:outline-hidden focus:border-[#C4956A] cursor-pointer"
                  >
                    <option value="percentage">Percentage %</option>
                    <option value="fixed">Fixed Amount ₦</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                    Discount Value
                  </label>
                  <input
                    required
                    type="number"
                    min={0.01}
                    step="0.01"
                    value={form.discountValue}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, discountValue: e.target.value }))
                    }
                    className="px-3 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md focus:outline-hidden focus:border-[#C4956A]"
                  />
                </div>
              </div>

              {form.discountType === "percentage" && (
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: "100% Free", value: 100 },
                    { label: "50% Off", value: 50 },
                    { label: "25% Off", value: 25 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          discountValue: String(preset.value),
                        }))
                      }
                      className="px-2.5 py-1 border border-[#EAE8E4] rounded-md text-[10px] font-bold uppercase tracking-wider hover:border-[#C4956A] cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                  Eligible Plans (none = all plans)
                </span>
                <div className="flex flex-wrap gap-2">
                  {plans.length === 0 ? (
                    <span className="text-[#76726E]">Loading plans...</span>
                  ) : (
                    plans.map((plan) => {
                      const checked = form.planIds.includes(plan.id);
                      return (
                        <label
                          key={plan.id}
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-md border cursor-pointer ${
                            checked
                              ? "border-[#C4956A] bg-[#FAF9F6]"
                              : "border-[#EAE8E4]"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePlanId(plan.id)}
                            className="accent-[#C4956A]"
                          />
                          <span className="font-semibold">{plan.name}</span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                    Max Total Uses
                  </label>
                  <input
                    type="number"
                    min={1}
                    placeholder="Unlimited"
                    value={form.maxUses}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, maxUses: e.target.value }))
                    }
                    className="px-3 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md focus:outline-hidden focus:border-[#C4956A]"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                    Max Uses Per User
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.maxUsesPerUser}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        maxUsesPerUser: e.target.value,
                      }))
                    }
                    className="px-3 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md focus:outline-hidden focus:border-[#C4956A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                    Start (optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, startsAt: e.target.value }))
                    }
                    className="px-3 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md focus:outline-hidden focus:border-[#C4956A]"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                    Expiry (optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={form.expiresAt}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, expiresAt: e.target.value }))
                    }
                    className="px-3 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md focus:outline-hidden focus:border-[#C4956A]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#EAE8E4]">
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 border border-[#EAE8E4] rounded-md font-bold uppercase tracking-wider text-[11px] hover:bg-[#FAF9F6] cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 bg-[#151413] text-white rounded-md font-bold uppercase tracking-wider text-[11px] hover:bg-[#2A2725] disabled:opacity-50 cursor-pointer"
                >
                  {creating ? "Creating..." : "Create Promo Code"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Promo Code"
        subtitle="Redemption history may remain in analytics exports."
        description={
          deleteTarget ? (
            <>
              This will permanently remove promo code{" "}
              <span className="font-mono font-bold text-[#151413]">
                {deleteTarget.code}
              </span>{" "}
              from checkout. Vendors will no longer be able to redeem it.
            </>
          ) : null
        }
        expectedText={deleteTarget?.code || "DELETE"}
        confirmLabel="Delete Promo Code"
        isDeleting={deleting}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
