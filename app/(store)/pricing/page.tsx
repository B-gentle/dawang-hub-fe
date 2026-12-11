import { Metadata } from "next";
import Link from "next/link";
import { LuShieldCheck, LuStore, LuWallet } from "react-icons/lu";
import { VendorPlanCheckout } from "@/components/vendor/VendorPlanCheckout";

export const metadata: Metadata = {
  title: "Vendor Pricing & Plans | GlobexMall",
  description:
    "Compare vendor storefront subscription plans, product limits, and media storage tiers on GlobexMall.",
};

export default function PricingPage() {
  return (
    <div className="bg-[#FAF9F6] text-[#151413] font-sans pb-16">
      <VendorPlanCheckout mode="showcase" />

      {/* Value Highlights */}
      <div className="max-w-6xl mx-auto px-4 sm:px-8 mt-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-xl border border-[#EAE8E4] flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-lg bg-[#FAF9F6] border border-[#EAE8E4] flex items-center justify-center text-[#C4956A] shrink-0">
              <LuStore className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider">
                Your Own Subdomain
              </h3>
              <p className="text-xs text-[#76726E] mt-1 leading-relaxed">
                Get a dedicated storefront URL with custom brand colors, logo,
                and hero showcase.
              </p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#EAE8E4] flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-lg bg-[#FAF9F6] border border-[#EAE8E4] flex items-center justify-center text-[#C4956A] shrink-0">
              <LuShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider">
                Protected Buyer Escrow
              </h3>
              <p className="text-xs text-[#76726E] mt-1 leading-relaxed">
                Customer payments are held securely in escrow and released to
                your wallet upon delivery confirmation.
              </p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#EAE8E4] flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-lg bg-[#FAF9F6] border border-[#EAE8E4] flex items-center justify-center text-[#C4956A] shrink-0">
              <LuWallet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider">
                Direct Bank Payouts
              </h3>
              <p className="text-xs text-[#76726E] mt-1 leading-relaxed">
                Withdraw your released earnings directly to your verified
                Nigerian bank account anytime.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center text-xs text-[#76726E]">
          Have questions about selling on GlobexMall?{" "}
          <Link
            href="/help"
            className="font-bold text-[#151413] underline hover:text-[#C4956A]"
          >
            Read our Vendor &amp; Buyer FAQs
          </Link>
        </div>
      </div>
    </div>
  );
}
