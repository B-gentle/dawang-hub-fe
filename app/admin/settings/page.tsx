"use client";

import { useEffect, useState } from "react";
import {
  LuGlobe,
  LuTruck,
  LuSave,
  LuRefreshCw,
  LuCheck,
  LuImage,
  LuMapPin,
  LuClock,
  LuPhone,
  LuBuilding,
  LuLayers,
  LuFileText,
} from "react-icons/lu";
import { toast } from "sonner";
import {
  systemConfigApi,
  HeroType,
  SystemConfig,
  VendorPlanConfig,
} from "@/lib/api/system-config-api";
import RichTextEditor from "@/components/common/RichTextEditor";
import ImageDropzoneUploader from "@/components/ui/ImageDropzoneUploader";
import HeroMediaConfigurator from "@/components/vendor/HeroMediaConfigurator";
import ShippingPolicyEditorCard from "@/components/common/ShippingPolicyEditorCard";
import { DEFAULT_TERMS_HTML, DEFAULT_PRIVACY_HTML } from "@/lib/legal-defaults";
import { formatStorageMbHint } from "@/lib/utils/plan-quota";

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<
    "general" | "hero" | "shipping" | "plans" | "legal"
  >("general");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingHeroImage, setUploadingHeroImage] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [sysConfig, setSysConfig] = useState<SystemConfig>({
    siteName: "Globexmall",
    logoUrl: "",
    contactAddress: "",
    location: "Port Harcourt, Nigeria",
    businessHours: "Mon - Sat: 9:00 AM - 8:00 PM",
    whatsappContact: "",
    heroType: HeroType.IMAGE,
    heroImages: [],
    heroVideoId: "",
    minFreeDeliveryFare: 250000,
    defaultFlatShippingFee: 5000,
    platformFeeCapNaira: 5000,
    vendorPlans: [],
    shippingAndReturnPolicy: "",
  });

  const loadSettings = async () => {
    try {
      setLoading(true);
      const data = await systemConfigApi.getPublicConfig();
      if (data) {
        setSysConfig({
          siteName: data.siteName || "Globexmall",
          logoUrl: data.logoUrl || "",
          contactAddress: data.contactAddress || "",
          location: data.location || "Port Harcourt, Nigeria",
          businessHours: data.businessHours || "Mon - Sat: 9:00 AM - 8:00 PM",
          whatsappContact: data.whatsappContact || "",
          heroType: data.heroType || HeroType.IMAGE,
          heroImages: data.heroImages || [],
          heroVideoId: data.heroVideoId || "",
          minFreeDeliveryFare: Number(data.minFreeDeliveryFare) || 0,
          defaultFlatShippingFee: Number(data.defaultFlatShippingFee) || 5000,
          platformFeeCapNaira:
            data.platformFeeCapNaira === null ||
            data.platformFeeCapNaira === undefined
              ? 5000
              : Number(data.platformFeeCapNaira),
          vendorPlans: data.vendorPlans || [],
          termsAndConditions: data.termsAndConditions || DEFAULT_TERMS_HTML,
          privacyPolicy: data.privacyPolicy || DEFAULT_PRIVACY_HTML,
          shippingAndReturnPolicy: data.shippingAndReturnPolicy || "",
        });
      }
    } catch (err) {
      console.error("Failed to fetch system config:", err);
      toast.error("Could not load system configuration from server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    queueMicrotask(() => {
      if (isMounted) loadSettings();
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const handlePlanQuotaChange = (
    planId: string,
    field: "maxProducts" | "maxStorageMb",
    rawValue: string,
  ) => {
    const trimmed = rawValue.trim();
    const numeric = Number(trimmed);
    const nextValue =
      trimmed === "" || !Number.isFinite(numeric) || numeric <= 0
        ? null
        : Math.floor(numeric);

    setSysConfig((prev) => ({
      ...prev,
      vendorPlans: (prev.vendorPlans || []).map((plan) =>
        plan.id === planId ? { ...plan, [field]: nextValue } : plan,
      ),
    }));
  };

  const handlePlanFieldChange = (
    planId: string,
    field: keyof VendorPlanConfig,
    value: string | number | boolean,
  ) => {
    setSysConfig((prev) => ({
      ...prev,
      vendorPlans: (prev.vendorPlans || []).map((plan) => {
        if (field === "recommended" && value === true) {
          return { ...plan, recommended: plan.id === planId };
        }
        return plan.id === planId ? { ...plan, [field]: value } : plan;
      }),
    }));
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);

      const cleanedHeroImages = Array.isArray(sysConfig.heroImages)
        ? sysConfig.heroImages.filter(
            (img) => typeof img === "string" && img.trim() !== "",
          )
        : [];

      const updated = await systemConfigApi.updateSystemConfig({
        siteName: sysConfig.siteName,
        logoUrl: sysConfig.logoUrl,
        contactAddress: sysConfig.contactAddress,
        location: sysConfig.location,
        businessHours: sysConfig.businessHours,
        whatsappContact: sysConfig.whatsappContact,
        heroType: sysConfig.heroType,
        heroImages: cleanedHeroImages,
        heroVideoId: sysConfig.heroVideoId || "",
        minFreeDeliveryFare: Number(sysConfig.minFreeDeliveryFare) || 0,
        defaultFlatShippingFee:
          Number(sysConfig.defaultFlatShippingFee) || 5000,
        platformFeeCapNaira: Number(sysConfig.platformFeeCapNaira ?? 5000),
        vendorPlans: sysConfig.vendorPlans,
        termsAndConditions: sysConfig.termsAndConditions,
        privacyPolicy: sysConfig.privacyPolicy,
        shippingAndReturnPolicy: sysConfig.shippingAndReturnPolicy || "",
      });

      setSysConfig((prev) => ({
        ...prev,
        siteName: updated.siteName || "Globexmall",
        logoUrl: updated.logoUrl || "",
        contactAddress: updated.contactAddress || "",
        location: updated.location || "",
        businessHours: updated.businessHours || "",
        whatsappContact: updated.whatsappContact || "",
        heroType: updated.heroType || HeroType.IMAGE,
        heroImages: Array.isArray(updated.heroImages) ? updated.heroImages : [],
        heroVideoId: updated.heroVideoId || "",
        minFreeDeliveryFare: Number(updated.minFreeDeliveryFare) || 0,
        defaultFlatShippingFee: Number(updated.defaultFlatShippingFee) || 5000,
        platformFeeCapNaira:
          updated.platformFeeCapNaira === null ||
          updated.platformFeeCapNaira === undefined
            ? 5000
            : Number(updated.platformFeeCapNaira),
        vendorPlans: updated.vendorPlans || [],
        shippingAndReturnPolicy:
          updated.shippingAndReturnPolicy ?? prev.shippingAndReturnPolicy ?? "",
      }));

      toast.success("System configuration updated successfully");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to save settings";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (file: File) => {
    try {
      setUploadingLogo(true);
      toast.info("Uploading logo to Cloudinary...");
      const res = await systemConfigApi.uploadSystemImage(file);

      if (!res.url || typeof res.url !== "string") {
        throw new Error("Invalid image URL returned from server");
      }

      setSysConfig((prev) => ({ ...prev, logoUrl: res.url }));
      toast.success("Logo uploaded successfully");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleRemoveLogo = async (url: string) => {
    try {
      await systemConfigApi.deleteSystemImage(url);
      setSysConfig((prev) => ({ ...prev, logoUrl: "" }));
      toast.success("Logo removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete logo");
    }
  };

  const handleHeroFileUpload = async (file: File) => {
    if (sysConfig.heroImages.length >= 4) {
      toast.error("Maximum 4 hero images allowed");
      return;
    }

    try {
      setUploadingHeroImage(true);
      toast.info("Uploading hero image to Cloudinary...");
      const res = await systemConfigApi.uploadSystemImage(file);

      if (!res.url || typeof res.url !== "string") {
        throw new Error("Invalid image URL returned from server");
      }

      setSysConfig((prev) => ({
        ...prev,
        heroImages: [...prev.heroImages, res.url],
      }));
      toast.success("Hero image uploaded successfully");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadingHeroImage(false);
    }
  };

  const handleRemoveHeroImage = async (url: string) => {
    try {
      await systemConfigApi.deleteSystemImage(url);
      setSysConfig((prev) => ({
        ...prev,
        heroImages: prev.heroImages.filter((img) => img !== url),
      }));
      toast.success("Image removed from Cloudinary");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete image",
      );
    }
  };

  return (
    <div className="flex flex-col gap-8 font-sans pb-12 text-[#151413]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold tracking-[0.15em] uppercase text-[#C4956A]">
            PREFERENCES
          </span>
          <h1 className="font-heading text-3xl font-bold text-[#151413] mt-1">
            System Settings
          </h1>
          <p className="text-sm text-[#76726E] mt-1">
            Manage site branding, vendor subscription plans, hero banner media,
            and delivery policies.
          </p>
        </div>

        <button
          onClick={handleSaveSettings}
          disabled={saving || loading}
          className="px-5 py-2.5 bg-[#171514] text-white text-xs font-bold tracking-wider uppercase rounded-md hover:bg-[#2A2725] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          {saving ? (
            <LuRefreshCw className="w-4 h-4 animate-spin text-[#C4956A]" />
          ) : (
            <LuSave className="w-4 h-4" />
          )}
          {saving ? "Saving Changes..." : "Save Settings"}
        </button>
      </div>

      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-2 text-xs text-[#76726E]">
          <LuRefreshCw className="w-6 h-6 animate-spin text-[#C4956A]" />
          Loading system preferences...
        </div>
      ) : (
        <div className="flex flex-col md:flex-row gap-8">
          {/* Settings Navigation Sidebar */}
          <aside className="w-full md:w-64 shrink-0 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setActiveTab("general")}
              className={`flex items-center gap-3 px-4 py-3 rounded-md text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer text-left ${
                activeTab === "general"
                  ? "bg-[#171514] text-white"
                  : "bg-white text-[#76726E] hover:text-[#151413] hover:bg-[#FAF9F6] border border-[#EAE8E4]"
              }`}
            >
              <LuGlobe className="w-4 h-4 text-[#C4956A]" /> General Details
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("hero")}
              className={`flex items-center gap-3 px-4 py-3 rounded-md text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer text-left ${
                activeTab === "hero"
                  ? "bg-[#171514] text-white"
                  : "bg-white text-[#76726E] hover:text-[#151413] hover:bg-[#FAF9F6] border border-[#EAE8E4]"
              }`}
            >
              <LuImage className="w-4 h-4 text-[#C4956A]" /> Hero Banner Media
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("shipping")}
              className={`flex items-center gap-3 px-4 py-3 rounded-md text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer text-left ${
                activeTab === "shipping"
                  ? "bg-[#171514] text-white"
                  : "bg-white text-[#76726E] hover:text-[#151413] hover:bg-[#FAF9F6] border border-[#EAE8E4]"
              }`}
            >
              <LuTruck className="w-4 h-4 text-[#C4956A]" /> Delivery &amp;
              Shipping
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("plans")}
              className={`flex items-center gap-3 px-4 py-3 rounded-md text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer text-left ${
                activeTab === "plans"
                  ? "bg-[#171514] text-white"
                  : "bg-white text-[#76726E] hover:text-[#151413] hover:bg-[#FAF9F6] border border-[#EAE8E4]"
              }`}
            >
              <LuLayers className="w-4 h-4 text-[#C4956A]" /> Vendor Plans
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("legal")}
              className={`flex items-center gap-3 px-4 py-3 rounded-md text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer text-left ${
                activeTab === "legal"
                  ? "bg-[#171514] text-white"
                  : "bg-white text-[#76726E] hover:text-[#151413] hover:bg-[#FAF9F6] border border-[#EAE8E4]"
              }`}
            >
              <LuFileText className="w-4 h-4 text-[#C4956A]" /> Legal &amp;
              Policies
            </button>
          </aside>

          {/* Settings Form Container */}
          <div className="flex-1 bg-white rounded-lg border border-[#EAE8E4] p-6 shadow-xs">
            <form
              onSubmit={handleSaveSettings}
              className="flex flex-col gap-6 text-xs text-[#151413]"
            >
              {/* TAB 1: GENERAL DETAILS */}
              {activeTab === "general" && (
                <div className="flex flex-col gap-5">
                  <div className="pb-3 border-b border-[#EAE8E4]">
                    <h2 className="font-heading text-base font-bold uppercase tracking-wider text-[#151413]">
                      General Information
                    </h2>
                    <p className="text-[#76726E] text-xs mt-0.5">
                      Configure store identity, branding logo, and customer
                      support channels.
                    </p>
                  </div>

                  {/* Shared Logo Uploader */}
                  <div className="flex flex-col gap-2">
                    <label className="font-bold uppercase tracking-wider text-[#76726E]">
                      Store Logo
                    </label>
                    <ImageDropzoneUploader
                      images={sysConfig.logoUrl ? [sysConfig.logoUrl] : []}
                      maxFiles={1}
                      layout="single"
                      objectFit="contain"
                      uploadLabel="Upload Logo"
                      helperText="Recommended PNG or SVG format with transparent background (Max 2MB)."
                      uploading={uploadingLogo}
                      onUpload={handleLogoUpload}
                      onRemove={handleRemoveLogo}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="font-bold uppercase tracking-wider text-[#76726E] flex items-center gap-1">
                        <LuBuilding className="w-3.5 h-3.5 text-[#C4956A]" />{" "}
                        Store Title / Site Name
                      </label>
                      <input
                        type="text"
                        value={sysConfig.siteName}
                        onChange={(e) =>
                          setSysConfig((prev) => ({
                            ...prev,
                            siteName: e.target.value,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md font-bold focus:outline-hidden focus:border-[#C4956A]"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="font-bold uppercase tracking-wider text-[#76726E] flex items-center gap-1">
                        <LuPhone className="w-3.5 h-3.5 text-[#C4956A]" />{" "}
                        WhatsApp Support Contact
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., +2348000000000"
                        value={sysConfig.whatsappContact}
                        onChange={(e) =>
                          setSysConfig((prev) => ({
                            ...prev,
                            whatsappContact: e.target.value,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md font-mono focus:outline-hidden focus:border-[#C4956A]"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="font-bold uppercase tracking-wider text-[#76726E] flex items-center gap-1">
                        <LuMapPin className="w-3.5 h-3.5 text-[#C4956A]" /> City
                        / Country Location
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., Lagos, Nigeria"
                        value={sysConfig.location}
                        onChange={(e) =>
                          setSysConfig((prev) => ({
                            ...prev,
                            location: e.target.value,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md focus:outline-hidden focus:border-[#C4956A]"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="font-bold uppercase tracking-wider text-[#76726E] flex items-center gap-1">
                        <LuClock className="w-3.5 h-3.5 text-[#C4956A]" />{" "}
                        Business Working Hours
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., Mon - Sat: 9:00 AM - 8:00 PM"
                        value={sysConfig.businessHours}
                        onChange={(e) =>
                          setSysConfig((prev) => ({
                            ...prev,
                            businessHours: e.target.value,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md focus:outline-hidden focus:border-[#C4956A]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#EAE8E4]">
                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                      <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-[#151413]">
                        Platform Service Fees
                      </h3>
                      <p className="text-[11px] text-[#76726E]">
                        Cap applied once per vendor order at checkout.
                      </p>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="font-bold uppercase tracking-wider text-[#76726E]">
                        Platform Fee Cap (₦)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={sysConfig.platformFeeCapNaira ?? 5000}
                        onChange={(e) =>
                          setSysConfig((prev) => ({
                            ...prev,
                            platformFeeCapNaira: Number(e.target.value),
                          }))
                        }
                        className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md font-bold focus:outline-hidden focus:border-[#C4956A]"
                      />
                      <span className="text-[11px] text-[#76726E]">
                        Maximum service fee charged per vendor order (e.g.
                        ₦5,000). Set to 0 for no cap.
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="font-bold uppercase tracking-wider text-[#76726E] flex items-center gap-1">
                      <LuMapPin className="w-3.5 h-3.5 text-[#C4956A]" /> Full
                      Contact Address
                    </label>
                    <textarea
                      rows={2}
                      placeholder="e.g., 12 Luxury Ave, Victoria Island, Lagos"
                      value={sysConfig.contactAddress}
                      onChange={(e) =>
                        setSysConfig((prev) => ({
                          ...prev,
                          contactAddress: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md focus:outline-hidden focus:border-[#C4956A]"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: HERO BANNER MEDIA (Shared Component) */}
              {activeTab === "hero" && (
                <HeroMediaConfigurator
                  heroType={sysConfig.heroType}
                  heroImages={sysConfig.heroImages}
                  heroVideoId={sysConfig.heroVideoId || ""}
                  uploading={uploadingHeroImage}
                  onHeroTypeChange={(type) =>
                    setSysConfig((prev) => ({ ...prev, heroType: type }))
                  }
                  onUploadImage={handleHeroFileUpload}
                  onRemoveImage={handleRemoveHeroImage}
                  onVideoIdChange={(videoId) =>
                    setSysConfig((prev) => ({
                      ...prev,
                      heroVideoId: videoId,
                    }))
                  }
                />
              )}

              {/* TAB 3: SHIPPING & DELIVERY */}
              {activeTab === "shipping" && (
                <div className="flex flex-col gap-5">
                  <div className="pb-3 border-b border-[#EAE8E4]">
                    <h2 className="font-heading text-base font-bold uppercase tracking-wider text-[#151413]">
                      Delivery &amp; Shipping Policies
                    </h2>
                    <p className="text-[#76726E] text-xs mt-0.5">
                      Set logistics parameters and the default platform shipping
                      &amp; return policy.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="font-bold uppercase tracking-wider text-[#76726E] flex items-center gap-1">
                        <LuTruck className="w-3.5 h-3.5 text-[#C4956A]" /> Free
                        Shipping Threshold (₦)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={sysConfig.minFreeDeliveryFare}
                        onChange={(e) =>
                          setSysConfig((prev) => ({
                            ...prev,
                            minFreeDeliveryFare: Number(e.target.value),
                          }))
                        }
                        className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md font-bold focus:outline-hidden focus:border-[#C4956A]"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="font-bold uppercase tracking-wider text-[#76726E] flex items-center gap-1">
                        <LuTruck className="w-3.5 h-3.5 text-[#C4956A]" />{" "}
                        Default Vendor Flat-Rate Shipping (₦)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={sysConfig.defaultFlatShippingFee ?? 5000}
                        onChange={(e) =>
                          setSysConfig((prev) => ({
                            ...prev,
                            defaultFlatShippingFee: Number(e.target.value),
                          }))
                        }
                        className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md font-bold focus:outline-hidden focus:border-[#C4956A]"
                      />
                      <span className="text-[11px] text-[#76726E]">
                        Applied across all 36 states + FCT when a vendor has not
                        configured custom state shipping rates.
                      </span>
                    </div>
                  </div>

                  {/* Shared Rich-Text Shipping & Return Policy */}
                  <ShippingPolicyEditorCard
                    mode="admin"
                    value={sysConfig.shippingAndReturnPolicy || ""}
                    onChange={(html) =>
                      setSysConfig((prev) => ({
                        ...prev,
                        shippingAndReturnPolicy: html,
                      }))
                    }
                  />
                </div>
              )}

              {/* TAB 4: VENDOR SUBSCRIPTION PLANS (ADMIN ONLY) */}
              {activeTab === "plans" && (
                <div className="flex flex-col gap-5">
                  <div className="pb-3 border-b border-[#EAE8E4]">
                    <h2 className="font-heading text-base font-bold uppercase tracking-wider text-[#151413]">
                      Vendor Storefront Subscription Plans
                    </h2>
                    <p className="text-[#76726E] text-xs mt-0.5">
                      Adjust billing cycle prices, product caps, and media
                      storage limits shown during vendor onboarding. Blank or 0
                      on a quota means unlimited. Changes take effect
                      immediately on checkout.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(sysConfig.vendorPlans || []).map((plan) => (
                      <div
                        key={plan.id}
                        className="p-4 rounded-lg border border-[#EAE8E4] bg-[#FAF9F6] flex flex-col gap-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-heading font-bold text-sm uppercase">
                            {plan.name}
                          </span>
                          <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(plan.recommended)}
                              onChange={(e) =>
                                handlePlanFieldChange(
                                  plan.id,
                                  "recommended",
                                  e.target.checked,
                                )
                              }
                              className="accent-[#C4956A]"
                            />
                            Recommended
                          </label>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-bold uppercase text-[#76726E]">
                              Price (₦)
                            </span>
                            <input
                              type="number"
                              min={0}
                              value={plan.price}
                              onChange={(e) =>
                                handlePlanFieldChange(
                                  plan.id,
                                  "price",
                                  Number(e.target.value),
                                )
                              }
                              className="px-3 py-2 bg-white border border-[#EAE8E4] rounded-md font-bold"
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-bold uppercase text-[#76726E]">
                              Effective Monthly
                            </span>
                            <input
                              type="text"
                              value={plan.effectiveMonthlyLabel}
                              onChange={(e) =>
                                handlePlanFieldChange(
                                  plan.id,
                                  "effectiveMonthlyLabel",
                                  e.target.value,
                                )
                              }
                              className="px-3 py-2 bg-white border border-[#EAE8E4] rounded-md"
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-bold uppercase text-[#76726E]">
                              Savings Badge
                            </span>
                            <input
                              type="text"
                              placeholder="e.g. Save ₦10,000 (17%)"
                              value={plan.savingsLabel || ""}
                              onChange={(e) =>
                                handlePlanFieldChange(
                                  plan.id,
                                  "savingsLabel",
                                  e.target.value,
                                )
                              }
                              className="px-3 py-2 bg-white border border-[#EAE8E4] rounded-md"
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-bold uppercase text-[#76726E]">
                              Positioning Label
                            </span>
                            <input
                              type="text"
                              value={plan.positioning}
                              onChange={(e) =>
                                handlePlanFieldChange(
                                  plan.id,
                                  "positioning",
                                  e.target.value,
                                )
                              }
                              className="px-3 py-2 bg-white border border-[#EAE8E4] rounded-md"
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-bold uppercase text-[#76726E]">
                              Max Products
                            </span>
                            <input
                              type="number"
                              min={0}
                              placeholder="Unlimited"
                              value={plan.maxProducts ?? ""}
                              onChange={(e) =>
                                handlePlanQuotaChange(
                                  plan.id,
                                  "maxProducts",
                                  e.target.value,
                                )
                              }
                              className="px-3 py-2 bg-white border border-[#EAE8E4] rounded-md font-bold"
                            />
                            <span className="text-[10px] text-[#76726E]">
                              Blank or 0 = unlimited
                            </span>
                          </div>

                          <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-bold uppercase text-[#76726E]">
                              Max Storage (MB)
                            </span>
                            <input
                              type="number"
                              min={0}
                              placeholder="Unlimited"
                              value={plan.maxStorageMb ?? ""}
                              onChange={(e) =>
                                handlePlanQuotaChange(
                                  plan.id,
                                  "maxStorageMb",
                                  e.target.value,
                                )
                              }
                              className="px-3 py-2 bg-white border border-[#EAE8E4] rounded-md font-bold"
                            />
                            <span className="text-[10px] text-[#76726E]">
                              {formatStorageMbHint(plan.maxStorageMb)} · blank
                              or 0 = unlimited
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: LEGAL & POLICIES */}
              {activeTab === "legal" && (
                <div className="flex flex-col gap-6">
                  <div className="pb-3 border-b border-[#EAE8E4]">
                    <h2 className="font-heading text-base font-bold uppercase tracking-wider text-[#151413]">
                      Terms &amp; Privacy Policies
                    </h2>
                    <p className="text-[#76726E] text-xs mt-0.5">
                      Format numbered clauses, headings, and lists published on{" "}
                      <span className="font-mono">/terms</span> and{" "}
                      <span className="font-mono">/privacy</span>.
                    </p>
                  </div>

                  {/* Terms & Conditions Editor */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold uppercase tracking-wider text-[#76726E]">
                        Terms &amp; Conditions
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setSysConfig((prev) => ({
                            ...prev,
                            termsAndConditions: DEFAULT_TERMS_HTML,
                          }))
                        }
                        className="text-[10px] font-bold uppercase tracking-wider text-[#C4956A] hover:underline cursor-pointer"
                      >
                        Load Default Template
                      </button>
                    </div>
                    <RichTextEditor
                      value={sysConfig.termsAndConditions || ""}
                      onChange={(html) =>
                        setSysConfig((prev) => ({
                          ...prev,
                          termsAndConditions: html,
                        }))
                      }
                      placeholder="Write platform Terms & Conditions..."
                    />
                  </div>

                  {/* Privacy Policy Editor */}
                  <div className="flex flex-col gap-2 pt-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold uppercase tracking-wider text-[#76726E]">
                        Privacy Policy
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setSysConfig((prev) => ({
                            ...prev,
                            privacyPolicy: DEFAULT_PRIVACY_HTML,
                          }))
                        }
                        className="text-[10px] font-bold uppercase tracking-wider text-[#C4956A] hover:underline cursor-pointer"
                      >
                        Load Default Template
                      </button>
                    </div>
                    <RichTextEditor
                      value={sysConfig.privacyPolicy || ""}
                      onChange={(html) =>
                        setSysConfig((prev) => ({
                          ...prev,
                          privacyPolicy: html,
                        }))
                      }
                      placeholder="Write platform Privacy Policy..."
                    />
                  </div>
                </div>
              )}

              {/* Action Bar */}
              <div className="pt-4 border-t border-[#EAE8E4] flex justify-end">
                <button
                  type="submit"
                  disabled={saving || loading}
                  className="px-6 py-2.5 bg-[#171514] text-white text-xs font-bold uppercase tracking-wider rounded-md hover:bg-[#2A2725] transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <LuCheck className="w-4 h-4 text-[#C4956A]" /> Save
                  Preferences
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
