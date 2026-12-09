"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import {
  FiArrowLeft,
  FiShoppingBag,
  FiAlertTriangle,
  FiTag,
  FiCheck,
  FiX,
} from "react-icons/fi";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";
import CheckoutForm, {
  ShippingAddressData,
} from "@/components/checkout/CheckoutForm";
import OrderSummaryCard, {
  StoreShippingBreakdown,
} from "@/components/checkout/OrderSummaryCard";
import { apiClient, paymentsApi } from "@/lib/api-client";
import { ordersApi } from "@/lib/api/orders-api";
import { UserProfile } from "@/lib/api/auth-api";
import { AddressPayload } from "@/lib/api/users-api";
import { vendorApi } from "@/lib/api/vendor-api";
import { systemConfigApi } from "@/lib/api/system-config-api";
import { couponsApi, CouponItem } from "@/lib/api/coupons-api";
import { groupCartItemsByVendor } from "@/lib/utils/cart-grouping";
import {
  DEFAULT_PLATFORM_FEE_CAP_NAIRA,
  formatServiceFeeSummaryLabel,
  sumCartPlatformFees,
} from "@/lib/utils/platform-service-fee";

const TOKEN_COOKIE_NAME =
  process.env.NEXT_PUBLIC_AUTH_TOKEN_COOKIE_NAME || "dawang_token";

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, isMounted, clearCart, removeFromCart, ownVendorId } = useCart();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const vendorGroups = useMemo(() => groupCartItemsByVendor(cart), [cart]);
  const isMultiVendor = vendorGroups.length > 1;
  const singleVendorId =
    !isMultiVendor && vendorGroups[0]?.vendorId
      ? vendorGroups[0].vendorId
      : undefined;

  const [subdomainVendorId, setSubdomainVendorId] = useState<
    string | undefined
  >(undefined);
  const effectiveSingleVendorId =
    singleVendorId ||
    (!isMultiVendor && !vendorGroups[0]?.vendorId
      ? subdomainVendorId
      : undefined);

  const resolvedOwnVendorId =
    (userProfile as (UserProfile & { vendor?: { id?: string } }) | null)?.vendor
      ?.id ||
    ownVendorId ||
    null;

  const ownStoreItems = useMemo(() => {
    if (!resolvedOwnVendorId) return [];
    return cart.filter(
      (item) =>
        (item.product.vendorId || effectiveSingleVendorId) ===
        resolvedOwnVendorId,
    );
  }, [cart, resolvedOwnVendorId, effectiveSingleVendorId]);

  const [availableStates, setAvailableStates] = useState<
    Array<{ state: string; fee: number }>
  >([]);
  const [selectedState, setSelectedState] = useState<string>("Rivers");
  const [storeShippingBreakdowns, setStoreShippingBreakdowns] = useState<
    StoreShippingBreakdown[]
  >([]);
  const [shippingFee, setShippingFee] = useState<number>(5000);
  const [unsupportedStores, setUnsupportedStores] = useState<string[]>([]);
  const [checkingShipping, setCheckingShipping] = useState<boolean>(false);

  // Account coupon state
  const [availableCoupons, setAvailableCoupons] = useState<CouponItem[]>([]);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    remainingBalance: number;
  } | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [platformFeeCapNaira, setPlatformFeeCapNaira] = useState<number>(
    DEFAULT_PLATFORM_FEE_CAP_NAIRA,
  );

  const itemsSubtotal = useMemo(
    () =>
      cart.reduce((sum, item) => {
        const price = Number(
          item.product.discountPrice ?? item.product.price ?? 0,
        );
        return sum + price * item.quantity;
      }, 0),
    [cart],
  );

  const platformFeeTotal = useMemo(
    () => sumCartPlatformFees(vendorGroups, platformFeeCapNaira),
    [vendorGroups, platformFeeCapNaira],
  );

  const serviceFeeLabel = useMemo(
    () => formatServiceFeeSummaryLabel(vendorGroups),
    [vendorGroups],
  );

  const grandTotalBeforeCoupon = Number(
    (itemsSubtotal + platformFeeTotal + shippingFee).toFixed(2),
  );
  const couponDeduction = appliedCoupon
    ? Number(
        Math.min(
          appliedCoupon.remainingBalance,
          grandTotalBeforeCoupon,
        ).toFixed(2),
      )
    : 0;
  const finalPayableAmount = Number(
    Math.max(0, grandTotalBeforeCoupon - couponDeduction).toFixed(2),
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

  // Detect subdomain vendor only when cart has no explicit vendorId
  useEffect(() => {
    if (vendorGroups.length > 0 && vendorGroups[0].vendorId) {
      return;
    }

    let active = true;
    const resolveSubdomainVendor = async () => {
      if (typeof window === "undefined") return;
      const host = window.location.hostname;
      const rootDomain =
        process.env.NEXT_PUBLIC_ROOT_DOMAIN || "globexmall.com";
      let slug = "";

      if (host.endsWith(".localhost") && host !== "localhost") {
        slug = host.replace(".localhost", "");
      } else if (
        host.endsWith(`.${rootDomain}`) &&
        host !== rootDomain &&
        host !== `www.${rootDomain}`
      ) {
        slug = host.replace(`.${rootDomain}`, "");
      }

      if (slug) {
        try {
          const store = await vendorApi.getStorefrontBySlug(slug);
          if (active && store?.id) {
            setSubdomainVendorId(store.id);
          }
        } catch {
          // fallback to platform checkout
        }
      }
    };

    resolveSubdomainVendor();
    return () => {
      active = false;
    };
  }, [vendorGroups]);

  // Load supported states for single-vendor checkout
  useEffect(() => {
    if (isMultiVendor || !effectiveSingleVendorId) {
      return;
    }

    let active = true;
    const loadSingleVendorStates = async () => {
      try {
        const opts = await vendorApi.getShippingOptions(
          effectiveSingleVendorId,
        );
        if (active) setAvailableStates(opts.states || []);
      } catch {
        if (active) setAvailableStates([]);
      }
    };

    loadSingleVendorStates();
    return () => {
      active = false;
    };
  }, [isMultiVendor, effectiveSingleVendorId]);

  const activeAvailableStates =
    isMultiVendor || !effectiveSingleVendorId ? [] : availableStates;

  // Fetch user profile, default address & active coupons
  useEffect(() => {
    let active = true;

    const fetchUserData = async () => {
      const token = Cookies.get(TOKEN_COOKIE_NAME);
      if (!token) return;

      if (active) setIsLoggedIn(true);

      try {
        const [userRes, addressesRes, couponsRes] = await Promise.allSettled([
          apiClient.getMe(),
          apiClient.getAddresses(),
          couponsApi.getMyCoupons(),
        ]);

        if (!active) return;

        let user: UserProfile | null = null;
        if (userRes.status === "fulfilled" && userRes.value) {
          user = userRes.value as UserProfile;
        }

        let defaultAddr: AddressPayload | undefined;
        if (
          addressesRes.status === "fulfilled" &&
          Array.isArray(addressesRes.value)
        ) {
          const addrs = addressesRes.value as AddressPayload[];
          defaultAddr = addrs.find((a) => a.isDefault) || addrs[0];
        }

        if (couponsRes.status === "fulfilled" && couponsRes.value?.coupons) {
          const activeList = couponsRes.value.coupons.filter(
            (c) => c.status === "ACTIVE" && Number(c.remainingBalance) > 0,
          );
          setAvailableCoupons(activeList);
        }

        if (user) {
          const rawState = defaultAddr?.state || user.state || "Rivers";
          const resolvedState =
            rawState === "Abuja" || rawState === "FCT"
              ? "FCT - Abuja"
              : rawState;
          setSelectedState(resolvedState);
          setUserProfile({
            ...user,
            phoneNumber: user.phoneNumber || "",
            streetAddress:
              defaultAddr?.streetAddress || user.streetAddress || "",
            city: defaultAddr?.city || user.city || "Port Harcourt",
            state: resolvedState,
          });
        }
      } catch (err) {
        console.warn(
          "Could not fetch user profile or address for checkout:",
          err,
        );
      }
    };

    fetchUserData();
    return () => {
      active = false;
    };
  }, []);

  // Calculate live state shipping fees across all store groups in the bag
  useEffect(() => {
    if (!selectedState || vendorGroups.length === 0) return;
    let active = true;

    const fetchAllStoreShipping = async () => {
      try {
        if (active) setCheckingShipping(true);

        const cfg = await systemConfigApi.getPublicConfig().catch(() => null);
        const defaultFlat = Number(cfg?.defaultFlatShippingFee ?? 5000);
        const freeThreshold = Number(cfg?.minFreeDeliveryFare ?? 150000);

        const results = await Promise.all(
          vendorGroups.map(async (group): Promise<StoreShippingBreakdown> => {
            const targetVendorId =
              group.vendorId ||
              (!isMultiVendor ? subdomainVendorId : undefined);

            if (!targetVendorId) {
              const fee =
                group.subtotal >= freeThreshold || group.subtotal === 0
                  ? 0
                  : defaultFlat;
              return {
                key: group.key,
                storeName: group.storeName,
                fee,
                supported: true,
              };
            }

            try {
              const res = await vendorApi.getShippingFeeForState(
                targetVendorId,
                selectedState,
              );
              return {
                key: group.key,
                storeName: group.storeName,
                fee: res.supported ? Number(res.fee) || 0 : 0,
                supported: res.supported,
              };
            } catch {
              return {
                key: group.key,
                storeName: group.storeName,
                fee: 0,
                supported: true,
              };
            }
          }),
        );

        if (!active) return;

        setStoreShippingBreakdowns(results);
        setUnsupportedStores(
          results.filter((r) => !r.supported).map((r) => r.storeName),
        );
        setShippingFee(
          results.reduce((sum, r) => sum + (r.supported ? r.fee : 0), 0),
        );
      } finally {
        if (active) setCheckingShipping(false);
      }
    };

    fetchAllStoreShipping();
    return () => {
      active = false;
    };
  }, [vendorGroups, selectedState, isMultiVendor, subdomainVendorId]);

  const handleApplyCouponCode = async (rawCode?: string) => {
    const codeToApply = (rawCode ?? couponInput).trim().toUpperCase();
    if (!codeToApply) {
      toast.error("Enter a coupon code");
      return;
    }

    try {
      setValidatingCoupon(true);
      const res = await couponsApi.validateCoupon({
        code: codeToApply,
        email: userProfile?.email,
        orderTotal: grandTotalBeforeCoupon,
      });
      setAppliedCoupon({
        code: res.code,
        remainingBalance: Number(res.remainingBalance),
      });
      setCouponInput(res.code);
      toast.success(
        `Applied ₦${Number(res.applicableAmount).toLocaleString()} coupon!`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not apply coupon",
      );
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleCheckoutSubmit = async (shippingData: ShippingAddressData) => {
    if (cart.length === 0) {
      toast.error("Your shopping bag is empty");
      return;
    }

    if (ownStoreItems.length > 0) {
      toast.error(
        "You cannot purchase products from your own store. Please remove your store's items first.",
      );
      return;
    }

    if (shippingData.state && shippingData.state !== selectedState) {
      setSelectedState(shippingData.state);
    }

    if (unsupportedStores.length > 0) {
      toast.error(
        `${unsupportedStores.join(", ")} ${unsupportedStores.length === 1 ? "does" : "do"} not deliver to ${shippingData.state}. Please remove those items or choose another state.`,
      );
      return;
    }

    const shippingAddress = {
      firstName: shippingData.firstName,
      lastName: shippingData.lastName,
      email: shippingData.email,
      phone: shippingData.phone,
      streetAddress: shippingData.streetAddress,
      city: shippingData.city,
      state: shippingData.state,
    };

    const itemsPayload = cart.map((item) => ({
      productId: item.product.id,
      quantity: item.quantity,
      selectedSize: item.selectedSize || undefined,
      selectedColor: item.selectedColor || undefined,
    }));

    try {
      setIsProcessing(true);

      toast.info(
        isMultiVendor
          ? `Creating orders across ${vendorGroups.length} stores...`
          : "Registering your order...",
      );

      const checkoutRes = await ordersApi.createOrder({
        vendorId: effectiveSingleVendorId,
        shippingAddress,
        items: itemsPayload,
        ...(appliedCoupon ? { couponCode: appliedCoupon.code } : {}),
      });

      if (!checkoutRes?.id) {
        throw new Error("Failed to generate order reference.");
      }

      if (checkoutRes.fullyPaidByCoupon) {
        clearCart?.();
        toast.success(
          "Order paid in full with your coupon! Confirmation email sent.",
        );
        router.push(
          isLoggedIn
            ? checkoutRes.isMultiVendor
              ? "/account"
              : `/account/orders/${checkoutRes.id}`
            : "/shop",
        );
        return;
      }

      toast.info("Connecting to payment gateway...");
      const paymentData = await paymentsApi.initializeMonnify({
        reason: "ORDER_CHECKOUT",
        orderId: checkoutRes.id,
      });

      if (paymentData?.checkoutUrl) {
        toast.success("Redirecting to secure checkout...");
        window.location.href = paymentData.checkoutUrl;
      } else {
        throw new Error("Could not initialize payment gateway.");
      }
    } catch (err: unknown) {
      console.error("Checkout process error:", err);
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Checkout failed. Please try again.";
      toast.error(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isMounted) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-xs text-[#76726E]">
        Preparing checkout environment...
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="min-h-[60vh] bg-white font-sans text-[#151413] flex items-center justify-center px-4">
        <div className="max-w-md w-full py-12 px-6 bg-[#FAF9F6] border border-[#EAE8E4] rounded-lg text-center flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-white border border-[#EAE8E4] flex items-center justify-center text-[#A39E98]">
            <FiShoppingBag className="w-6 h-6" />
          </div>
          <h1 className="font-heading text-lg font-bold uppercase text-[#151413]">
            Your Bag is Empty
          </h1>
          <p className="text-xs text-[#76726E]">
            Please add items to your shopping bag before proceeding to checkout.
          </p>
          <Link
            href="/shop"
            className="mt-2 px-6 py-3 bg-[#151413] text-white text-xs font-bold uppercase tracking-widest rounded-md hover:bg-[#2A2725] transition-colors flex items-center gap-2"
          >
            <FiArrowLeft className="w-4 h-4" /> Return to Shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white font-sans text-[#151413]">
      <div className="bg-[#FAF9F6] border-b border-[#EAE8E4] py-8 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col items-center text-center gap-2">
          <span className="text-[10px] font-bold text-[#C4956A] uppercase tracking-[0.25em]">
            {isMultiVendor ? "Multi-Store Checkout" : "Express Checkout"}
          </span>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase tracking-tight">
            Secure Payment
          </h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        {ownStoreItems.length > 0 && (
          <div className="mb-6 p-4 rounded-lg bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
            <div className="flex items-center gap-3">
              <FiAlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <span>
                <strong>Self-Purchase Not Allowed:</strong> Your bag contains{" "}
                {ownStoreItems.length} item(s) from your own store. Remove them
                to continue checkout.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                for (const item of ownStoreItems) {
                  removeFromCart(item.product.id);
                }
              }}
              className="px-3 py-1.5 bg-amber-900 text-white font-bold uppercase tracking-wider rounded-md hover:bg-amber-950 transition-colors shrink-0 cursor-pointer"
            >
              Remove My Store Items
            </button>
          </div>
        )}

        {unsupportedStores.length > 0 && (
          <div className="mb-6 p-4 rounded-lg bg-rose-50 border border-rose-200 flex items-center gap-3 text-xs text-rose-800">
            <FiAlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>
              <strong>Delivery Unavailable for {selectedState}:</strong>{" "}
              <strong>{unsupportedStores.join(", ")}</strong>{" "}
              {unsupportedStores.length === 1 ? "has" : "have"} not enabled
              shipping to <strong>{selectedState}</strong>. Please select
              another delivery state or edit your bag.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-7 bg-white">
            <CheckoutForm
              onSubmit={handleCheckoutSubmit}
              isProcessing={isProcessing || checkingShipping}
              isLoggedIn={isLoggedIn}
              user={userProfile}
              availableStates={activeAvailableStates}
              isMultiVendor={isMultiVendor}
              onStateChange={(st: string) => setSelectedState(st)}
            />
          </div>

          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Account Coupon Box */}
            <div className="bg-[#FAF9F6] border border-[#EAE8E4] rounded-lg p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#151413] flex items-center gap-1.5">
                  <FiTag className="w-3.5 h-3.5 text-[#C4956A]" /> Apply Coupon
                </span>
                {appliedCoupon && (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput("");
                    }}
                    className="text-[11px] font-bold text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <FiX className="w-3 h-3" /> Remove
                  </button>
                )}
              </div>

              {availableCoupons.length > 0 && !appliedCoupon && (
                <div className="flex flex-wrap gap-1.5">
                  {availableCoupons.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleApplyCouponCode(c.code)}
                      className="px-2.5 py-1.5 bg-white border border-[#C4956A]/60 rounded-md text-[11px] font-mono font-bold text-[#151413] hover:bg-[#151413] hover:text-white transition-colors cursor-pointer"
                    >
                      Use {c.code} (₦
                      {Number(c.remainingBalance).toLocaleString()})
                    </button>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter coupon code (e.g. GM-CPN-...)"
                  value={couponInput}
                  disabled={Boolean(appliedCoupon) || validatingCoupon}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  className="flex-1 px-3 py-2 bg-white border border-[#EAE8E4] rounded-md text-xs font-mono uppercase focus:outline-hidden focus:border-[#C4956A] disabled:opacity-60"
                />
                <button
                  type="button"
                  disabled={
                    Boolean(appliedCoupon) ||
                    validatingCoupon ||
                    !couponInput.trim()
                  }
                  onClick={() => handleApplyCouponCode()}
                  className="px-4 py-2 bg-[#151413] text-white text-xs font-bold uppercase tracking-wider rounded-md hover:bg-[#2A2725] disabled:opacity-40 cursor-pointer"
                >
                  {validatingCoupon ? "..." : "Apply"}
                </button>
              </div>

              {appliedCoupon && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-900 flex flex-col gap-1">
                  <div className="flex items-center justify-between font-bold">
                    <span className="flex items-center gap-1.5">
                      <FiCheck className="w-3.5 h-3.5 text-emerald-700" />
                      {appliedCoupon.code} Applied
                    </span>
                    <span>-₦{couponDeduction.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-emerald-800">
                    <span>
                      Remaining coupon balance after order: ₦
                      {Math.max(
                        0,
                        appliedCoupon.remainingBalance - couponDeduction,
                      ).toLocaleString()}
                    </span>
                    <span className="font-bold">
                      Due Now: ₦{finalPayableAmount.toLocaleString()}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <OrderSummaryCard
              shippingFee={shippingFee}
              storeShippingBreakdowns={storeShippingBreakdowns}
              selectedState={selectedState}
              platformFeeTotal={platformFeeTotal}
              serviceFeeLabel={serviceFeeLabel}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
