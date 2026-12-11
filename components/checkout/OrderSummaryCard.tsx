"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FiShoppingBag,
  FiLock,
  FiTruck,
  FiShield,
  FiClock,
} from "react-icons/fi";
import { useCart } from "@/context/CartContext";
import { groupCartItemsByVendor } from "@/lib/utils/cart-grouping";

export interface StoreShippingBreakdown {
  key: string;
  storeName: string;
  fee: number;
  supported: boolean;
}

interface OrderSummaryCardProps {
  shippingFee: number;
  storeShippingBreakdowns?: StoreShippingBreakdown[];
  selectedState?: string;
  platformFeeTotal?: number;
  serviceFeeLabel?: string;
}

export default function OrderSummaryCard({
  shippingFee,
  storeShippingBreakdowns = [],
  selectedState,
  platformFeeTotal = 0,
  serviceFeeLabel = "Service fee",
}: OrderSummaryCardProps) {
  const { cart, subtotal, totalItems } = useCart();
  const vendorGroups = useMemo(() => groupCartItemsByVendor(cart), [cart]);
  const isMultiVendor = vendorGroups.length > 1;
  const grandTotal = subtotal + platformFeeTotal + shippingFee;

  const shippingByKey = useMemo(() => {
    const map = new Map<string, StoreShippingBreakdown>();
    for (const item of storeShippingBreakdowns) {
      map.set(item.key, item);
    }
    return map;
  }, [storeShippingBreakdowns]);

  return (
    <div className="bg-[#FAF9F6] border border-[#EAE8E4] rounded-md p-6 flex flex-col gap-6 font-sans text-[#151413]">
      <div className="flex justify-between items-center pb-3 border-b border-[#EAE8E4]">
        <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-[#151413]">
          Order Summary ({totalItems})
        </h2>
        <Link
          href="/cart"
          className="text-xs font-bold text-[#C4956A] hover:underline uppercase tracking-wider"
        >
          Edit Bag
        </Link>
      </div>

      {isMultiVendor && (
        <div className="p-3 rounded-md bg-white border border-[#EAE8E4] flex items-start gap-2.5 text-[11px] text-[#76726E] leading-relaxed">
          <FiTruck className="w-4 h-4 text-[#C4956A] shrink-0 mt-0.5" />
          <span>
            You are checking out across{" "}
            <strong className="text-[#151413]">
              {vendorGroups.length} stores
            </strong>{" "}
            in one payment. Each store fulfills separately with its own delivery
            window.
          </span>
        </div>
      )}

      {/* Items Grouped by Store */}
      <div className="flex flex-col gap-4 max-h-96 overflow-y-auto pr-1">
        {vendorGroups.map((group) => {
          const storeShipping = shippingByKey.get(group.key);
          return (
            <div
              key={group.key}
              className="bg-white border border-[#EAE8E4] rounded-md overflow-hidden shrink-0"
            >
              <div className="px-3.5 py-2 bg-[#FAF9F6] border-b border-[#EAE8E4] flex items-center justify-between text-[11px]">
                <span className="font-bold uppercase tracking-wider text-[#151413] truncate">
                  {group.storeName}
                </span>
                <span className="text-[#76726E] shrink-0">
                  {group.itemCount} {group.itemCount === 1 ? "item" : "items"}
                </span>
              </div>

              <div className="p-3.5 flex flex-col gap-3 divide-y divide-[#EAE8E4]/60">
                {group.items.map((item) => {
                  const product = item.product;
                  const price = product.discountPrice || product.price || 0;

                  return (
                    <div
                      key={product.id}
                      className="pt-3 first:pt-0 flex gap-3 items-center"
                    >
                      <div className="relative w-14 h-16 bg-[#FAF9F6] border border-[#EAE8E4] rounded-xs overflow-hidden shrink-0">
                        {product.images?.[0] ? (
                          <Image
                            src={product.images[0]}
                            alt={product.name}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#A39E98]">
                            <FiShoppingBag className="w-4 h-4" />
                          </div>
                        )}
                        <span className="absolute top-0 right-0 bg-[#151413] text-white text-[9px] font-bold px-1.5 py-0.5 rounded-bl-xs">
                          x{item.quantity}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-center">
                        <h3 className="text-xs font-bold text-[#151413] truncate">
                          {product.name}
                        </h3>
                        {(item.selectedSize || item.selectedColor) && (
                          <span className="text-[10px] text-[#76726E]">
                            {item.selectedSize
                              ? `Size: ${item.selectedSize}`
                              : ""}
                            {item.selectedSize && item.selectedColor
                              ? " | "
                              : ""}
                            {item.selectedColor
                              ? `Color: ${item.selectedColor}`
                              : ""}
                          </span>
                        )}
                        <span className="text-xs font-bold text-[#C4956A] mt-0.5">
                          ₦{(price * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Per-Store Shipping Line */}
              <div className="px-3.5 py-2 bg-[#FAF9F6]/70 border-t border-[#EAE8E4] flex items-center justify-between text-[11px]">
                <span className="text-[#76726E]">
                  Store Shipping{selectedState ? ` (${selectedState})` : ""}
                </span>
                {storeShipping ? (
                  storeShipping.supported ? (
                    <span className="font-bold text-[#151413]">
                      {storeShipping.fee === 0
                        ? "FREE"
                        : `₦${storeShipping.fee.toLocaleString()}`}
                    </span>
                  ) : (
                    <span className="font-bold text-rose-600">
                      Unavailable for {selectedState}
                    </span>
                  )
                ) : (
                  <span className="font-bold text-[#151413]">
                    {shippingFee === 0
                      ? "FREE"
                      : `₦${shippingFee.toLocaleString()}`}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Financial Calculations */}
      <div className="flex flex-col gap-2.5 text-xs pt-3 border-t border-[#EAE8E4]">
        <div className="flex justify-between text-[#76726E]">
          <span>Items Subtotal</span>
          <span className="font-bold text-[#151413]">
            ₦{subtotal.toLocaleString()}
          </span>
        </div>

        <div className="flex justify-between text-[#76726E]">
          <span>
            {isMultiVendor
              ? `Combined Shipping (${vendorGroups.length} Stores)`
              : "Shipping Fee"}
          </span>
          <span className="font-bold text-[#151413]">
            {shippingFee === 0 ? "FREE" : `₦${shippingFee.toLocaleString()}`}
          </span>
        </div>

        {platformFeeTotal > 0 && (
          <div className="flex justify-between gap-3 text-[#76726E]">
            <span className="leading-snug">{serviceFeeLabel}</span>
            <span className="font-bold text-[#151413] shrink-0">
              ₦{platformFeeTotal.toLocaleString()}
            </span>
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-[#EAE8E4] flex justify-between items-baseline">
        <span className="font-bold text-xs uppercase tracking-wider text-[#151413]">
          Total Amount
        </span>
        <span className="font-bold text-xl text-[#151413]">
          ₦{grandTotal.toLocaleString()}
        </span>
      </div>

      {/* Security Guarantees */}
      <div className="flex flex-col gap-2 pt-2 text-[11px] text-[#76726E]">
        <div className="flex items-center gap-2">
          <FiLock className="w-3.5 h-3.5 text-[#C4956A]" />
          <span>Encrypted payment processing via Monnify</span>
        </div>
        <div className="flex items-center gap-2">
          <FiClock className="w-3.5 h-3.5 text-[#C4956A]" />
          <span>
            {isMultiVendor
              ? "Delivery windows vary independently by vendor"
              : "Delivery window set by vendor location & shipping duration"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <FiShield className="w-3.5 h-3.5 text-[#C4956A]" />
          <span>Escrow-protected until you confirm delivery</span>
        </div>
      </div>
    </div>
  );
}
