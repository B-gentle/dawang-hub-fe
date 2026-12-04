"use client";

import { LuRotateCcw, LuTruck } from "react-icons/lu";
import RichTextEditor from "@/components/common/RichTextEditor";

interface ShippingPolicyEditorCardProps {
  mode: "admin" | "vendor";
  value: string;
  platformFallbackHtml?: string;
  onChange: (html: string) => void;
}

export function hasVisibleRichText(html?: string | null): boolean {
  if (!html) return false;
  return (
    html
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .trim().length > 0
  );
}

export default function ShippingPolicyEditorCard({
  mode,
  value,
  platformFallbackHtml,
  onChange,
}: ShippingPolicyEditorCardProps) {
  const isVendor = mode === "vendor";
  const hasCustomVendorPolicy = isVendor && hasVisibleRichText(value);

  return (
    <div className="flex flex-col gap-3 pt-4 border-t border-[#EAE8E4]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <label className="font-bold uppercase tracking-wider text-[#151413] flex items-center gap-1.5">
            <LuTruck className="w-3.5 h-3.5 text-[#C4956A]" />
            {isVendor
              ? "Store Shipping & Returns Policy"
              : "Default Platform Shipping & Returns Policy"}
          </label>
          <p className="text-[11px] text-[#76726E] mt-0.5">
            {isVendor
              ? "Shown under “Shipping & Returns” on all your product pages. Leave blank to automatically inherit the platform's default policy."
              : "Shown on product pages when a vendor has not set their own custom shipping & returns message."}
          </p>
        </div>

        {isVendor && hasCustomVendorPolicy && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="text-[10px] font-bold uppercase tracking-wider text-[#C4956A] hover:underline inline-flex items-center gap-1 cursor-pointer self-start sm:self-auto shrink-0"
          >
            <LuRotateCcw className="w-3 h-3" /> Use Platform Default
          </button>
        )}
      </div>

      <RichTextEditor
        value={value}
        onChange={onChange}
        minHeightClass="min-h-40"
        placeholder={
          isVendor
            ? "Write your store's delivery timelines, waybill info, and return rules (or leave empty to use platform default)..."
            : "Write the platform's default delivery timelines, waybill info, and return rules..."
        }
      />

      {isVendor && !hasCustomVendorPolicy && (
        <div className="p-3 rounded-md bg-[#FAF9F6] border border-[#EAE8E4] flex flex-col gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#C4956A]">
            Currently Inheriting Platform Default
          </span>
          {hasVisibleRichText(platformFallbackHtml) ? (
            <div
              className="text-[11px] text-[#76726E] leading-relaxed [&_p]:mb-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
              dangerouslySetInnerHTML={{ __html: platformFallbackHtml! }}
            />
          ) : (
            <p className="text-[11px] text-[#76726E] italic">
              No custom store policy set yet — your products will display the
              platform&apos;s default delivery message.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
