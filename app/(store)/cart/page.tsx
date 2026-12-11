"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FiShoppingBag,
  FiTrash2,
  FiMinus,
  FiPlus,
  FiArrowLeft,
  FiShield,
  FiTruck,
  FiExternalLink,
  FiClock,
} from "react-icons/fi";
import { useCart } from "@/context/CartContext";
import { groupCartItemsByVendor } from "@/lib/utils/cart-grouping";
import { systemConfigApi } from "@/lib/api/system-config-api";
import {
  DEFAULT_PLATFORM_FEE_CAP_NAIRA,
  formatServiceFeeSummaryLabel,
  sumCartPlatformFees,
} from "@/lib/utils/platform-service-fee";

const CartPage = () => {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    updateItemOptions,
    subtotal,
    totalItems,
    clearCart,
  } = useCart();

  const vendorGroups = useMemo(() => groupCartItemsByVendor(cart), [cart]);
  const isMultiVendor = vendorGroups.length > 1;
  const [platformFeeCapNaira, setPlatformFeeCapNaira] = useState<number>(
    DEFAULT_PLATFORM_FEE_CAP_NAIRA,
  );

  useEffect(() => {
    let active = true;
    systemConfigApi
      .getPublicConfig()
      .then((cfg) => {
        if (!active) return;
        const cap = cfg.platformFeeCapNaira;
        setPlatformFeeCapNaira(
          cap === null || cap === undefined
            ? DEFAULT_PLATFORM_FEE_CAP_NAIRA
            : Number(cap),
        );
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  const platformFeeTotal = useMemo(
    () => sumCartPlatformFees(vendorGroups, platformFeeCapNaira),
    [vendorGroups, platformFeeCapNaira],
  );

  const serviceFeeLabel = useMemo(
    () => formatServiceFeeSummaryLabel(vendorGroups),
    [vendorGroups],
  );

  const estimatedCheckoutSubtotal = subtotal + platformFeeTotal;

  return (
    <div className="min-h-screen bg-white font-sans text-[#151413]">
      <div className="bg-[#FAF9F6] border-b border-[#EAE8E4] py-8 sm:py-12 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col items-center text-center gap-2">
          <span className="text-[10px] font-bold text-[#C4956A] uppercase tracking-[0.25em]">
            Shopping Bag
          </span>
          <h1 className="font-heading text-2xl sm:text-4xl font-bold uppercase tracking-tight">
            Your Bag ({totalItems})
          </h1>
          <p className="text-xs text-[#76726E] max-w-md">
            Review selected items by store before proceeding to checkout.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        {cart.length === 0 ? (
          <div className="py-20 bg-[#FAF9F6] rounded-lg border border-[#EAE8E4] flex flex-col items-center justify-center gap-4 text-center px-4">
            <div className="w-12 h-12 rounded-full bg-white border border-[#EAE8E4] flex items-center justify-center text-[#A39E98]">
              <FiShoppingBag className="w-6 h-6" />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="font-heading text-lg font-bold uppercase text-[#151413]">
                Your Bag is Currently Empty
              </h2>
              <p className="text-xs text-[#76726E] max-w-sm">
                Discover pieces across our footwear, apparel, and lifestyle
                catalog.
              </p>
            </div>
            <Link
              href="/shop"
              className="mt-2 px-6 py-3 bg-[#151413] text-white text-xs font-bold uppercase tracking-widest rounded-md hover:bg-[#2A2725] transition-colors flex items-center gap-2"
            >
              <FiArrowLeft className="w-4 h-4" /> Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-8 flex flex-col gap-6">
              <div className="flex justify-between items-center pb-4 border-b border-[#EAE8E4]">
                <span className="text-xs font-bold uppercase tracking-wider text-[#76726E]">
                  Items Grouped by Store ({vendorGroups.length}{" "}
                  {vendorGroups.length === 1 ? "Store" : "Stores"})
                </span>
                <button
                  onClick={clearCart}
                  className="text-xs font-bold text-rose-600 hover:text-rose-800 uppercase tracking-wider underline cursor-pointer"
                >
                  Empty Bag
                </button>
              </div>

              {isMultiVendor && (
                <div className="p-4 rounded-lg bg-[#FAF9F6] border border-[#EAE8E4] flex items-start gap-3 text-xs text-[#76726E] leading-relaxed">
                  <FiTruck className="w-4 h-4 text-[#C4956A] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#151413]">
                      Multi-Store Order Notice
                    </p>
                    <p className="mt-0.5">
                      Your bag includes items from{" "}
                      <strong>{vendorGroups.length} different stores</strong>.
                      Each store calculates its own shipping fee at checkout,
                      and delivery windows vary depending on each vendor&apos;s
                      location and shipping duration.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-6">
                {vendorGroups.map((group) => (
                  <div
                    key={group.key}
                    className="border border-[#EAE8E4] rounded-lg overflow-hidden bg-white"
                  >
                    {/* Store Group Header */}
                    <div className="px-5 py-3.5 bg-[#FAF9F6] border-b border-[#EAE8E4] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#151413]">
                          {group.storeName}
                        </span>
                        <span className="text-[11px] text-[#76726E]">
                          ({group.itemCount}{" "}
                          {group.itemCount === 1 ? "item" : "items"})
                        </span>
                      </div>

                      <Link
                        href={group.storeHref}
                        className="text-xs font-bold text-[#C4956A] hover:text-[#151413] flex items-center gap-1.5 transition-colors"
                      >
                        Shop more from {group.storeName}
                        <FiExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>

                    {/* Store Group Items */}
                    <div className="p-5 flex flex-col divide-y divide-[#EAE8E4]">
                      {group.items.map((item) => {
                        const price =
                          item.product.discountPrice || item.product.price;
                        return (
                          <div
                            key={item.product.id}
                            className="py-5 flex flex-col sm:flex-row justify-between gap-4 first:pt-0 last:pb-0"
                          >
                            <div className="flex gap-4">
                              <div className="relative w-24 h-28 bg-[#FAF9F6] border border-[#EAE8E4] rounded-xs overflow-hidden shrink-0">
                                {item.product.images?.[0] && (
                                  <Image
                                    src={item.product.images[0]}
                                    alt={item.product.name}
                                    fill
                                    unoptimized
                                    className="object-cover"
                                  />
                                )}
                              </div>

                              <div className="flex flex-col justify-between">
                                <div className="flex flex-col gap-1">
                                  <span className="text-[10px] font-bold text-[#C4956A] uppercase tracking-wider">
                                    {typeof item.product.category === "object"
                                      ? item.product.category?.name
                                      : "Luxury Item"}
                                  </span>
                                  <Link
                                    href={`/product/${item.product.id}`}
                                    className="font-bold text-sm text-[#151413] hover:text-[#C4956A] transition-colors"
                                  >
                                    {item.product.name}
                                  </Link>
                                  <span className="text-xs font-bold text-[#151413]">
                                    ₦{Number(price).toLocaleString()}
                                  </span>

                                  {/* Option Pickers inside Cart Page */}
                                  <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-[#76726E]">
                                    {item.product.sizes &&
                                      item.product.sizes.length > 0 && (
                                        <div className="flex items-center gap-1.5">
                                          <span className="font-bold uppercase text-[10px] text-[#151413]">
                                            Size:
                                          </span>
                                          <select
                                            value={
                                              item.selectedSize ||
                                              item.product.sizes[0]
                                            }
                                            onChange={(e) =>
                                              updateItemOptions?.(
                                                item.product.id,
                                                {
                                                  selectedSize: e.target.value,
                                                },
                                              )
                                            }
                                            className="p-1 bg-[#FAF9F6] border border-[#EAE8E4] rounded-xs text-[11px] text-[#151413] focus:outline-hidden cursor-pointer"
                                          >
                                            {item.product.sizes.map((size) => (
                                              <option key={size} value={size}>
                                                {size}
                                              </option>
                                            ))}
                                          </select>
                                        </div>
                                      )}

                                    {item.product.colors &&
                                      item.product.colors.length > 0 && (
                                        <div className="flex items-center gap-1.5">
                                          <span className="font-bold uppercase text-[10px] text-[#151413]">
                                            Color:
                                          </span>
                                          <select
                                            value={
                                              item.selectedColor ||
                                              item.product.colors[0]
                                            }
                                            onChange={(e) =>
                                              updateItemOptions?.(
                                                item.product.id,
                                                {
                                                  selectedColor: e.target.value,
                                                },
                                              )
                                            }
                                            className="p-1 bg-[#FAF9F6] border border-[#EAE8E4] rounded-xs text-[11px] text-[#151413] focus:outline-hidden cursor-pointer"
                                          >
                                            {item.product.colors.map(
                                              (color) => (
                                                <option
                                                  key={color}
                                                  value={color}
                                                >
                                                  {color}
                                                </option>
                                              ),
                                            )}
                                          </select>
                                        </div>
                                      )}
                                  </div>
                                </div>

                                <button
                                  onClick={() =>
                                    removeFromCart(item.product.id)
                                  }
                                  className="text-xs font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer w-fit mt-2 sm:mt-0"
                                >
                                  <FiTrash2 className="w-3.5 h-3.5" /> Remove
                                </button>
                              </div>
                            </div>

                            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-between gap-2 border-t sm:border-t-0 pt-3 sm:pt-0 border-[#FAF9F6]">
                              <div className="flex items-center border border-[#EAE8E4] rounded-md bg-[#FAF9F6] px-2 py-1">
                                <button
                                  onClick={() =>
                                    updateQuantity(
                                      item.product.id,
                                      item.quantity - 1,
                                    )
                                  }
                                  className="p-1 text-[#76726E] hover:text-[#151413] cursor-pointer"
                                >
                                  <FiMinus className="w-3 h-3" />
                                </button>
                                <span className="text-xs font-bold px-3">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() =>
                                    updateQuantity(
                                      item.product.id,
                                      item.quantity + 1,
                                    )
                                  }
                                  className="p-1 text-[#76726E] hover:text-[#151413] cursor-pointer"
                                >
                                  <FiPlus className="w-3 h-3" />
                                </button>
                              </div>

                              <span className="font-bold text-sm text-[#151413]">
                                ₦
                                {Number(price * item.quantity).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Store Group Subtotal Bar */}
                    <div className="px-5 py-2.5 bg-[#FAF9F6]/70 border-t border-[#EAE8E4] flex justify-between items-center text-xs">
                      <span className="text-[#76726E]">
                        {group.storeName} Subtotal
                      </span>
                      <span className="font-bold text-[#151413]">
                        ₦{group.subtotal.toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md p-6 flex flex-col gap-6">
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-[#151413] pb-3 border-b border-[#EAE8E4]">
                Order Summary
              </h2>

              <div className="flex flex-col gap-3 text-xs">
                {vendorGroups.map((group) => (
                  <div
                    key={group.key}
                    className="flex justify-between text-[#76726E]"
                  >
                    <span className="truncate pr-2">{group.storeName}</span>
                    <span className="font-bold text-[#151413] shrink-0">
                      ₦{group.subtotal.toLocaleString()}
                    </span>
                  </div>
                ))}

                <div className="pt-2 border-t border-[#EAE8E4] flex justify-between text-[#76726E]">
                  <span>Items Subtotal</span>
                  <span className="font-bold text-[#151413]">
                    ₦{subtotal.toLocaleString()}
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
                <div className="flex justify-between text-[#76726E]">
                  <span>Shipping</span>
                  <span className="font-medium text-[#151413]">
                    Calculated at checkout
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-[#EAE8E4] flex justify-between items-baseline">
                <span className="font-bold text-xs uppercase tracking-wider text-[#151413]">
                  Estimated Total (excl. shipping)
                </span>
                <span className="font-bold text-xl text-[#151413]">
                  ₦{estimatedCheckoutSubtotal.toLocaleString()}
                </span>
              </div>

              <Link
                href="/checkout"
                className="w-full py-4 bg-[#151413] text-white text-xs font-bold uppercase tracking-widest rounded-md hover:bg-[#2A2725] transition-colors text-center"
              >
                Proceed to Checkout
              </Link>

              <div className="flex flex-col gap-2.5 pt-2 border-t border-[#EAE8E4] text-[11px] text-[#76726E]">
                <div className="flex items-start gap-2">
                  <FiTruck className="w-4 h-4 text-[#C4956A] shrink-0 mt-0.5" />
                  <span>
                    {isMultiVendor
                      ? "Each vendor ships independently with its own state delivery fee"
                      : "State-based delivery fee calculated at checkout"}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <FiClock className="w-4 h-4 text-[#C4956A] shrink-0 mt-0.5" />
                  <span>
                    Delivery windows vary based on each vendor&apos;s shipping
                    duration
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <FiShield className="w-4 h-4 text-[#C4956A] shrink-0" />
                  <span>Escrow-protected buyer payment</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;
