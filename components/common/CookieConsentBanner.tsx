"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const CONSENT_STORAGE_KEY = "globexmall_cookie_consent_v1";
const CONSENT_COOKIE_NAME = "gm_cookie_consent";

type ConsentChoice = "granted" | "denied";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

function readStoredConsent(): ConsentChoice | null {
  if (typeof window === "undefined") return null;

  const localVal = window.localStorage.getItem(CONSENT_STORAGE_KEY);
  if (localVal === "granted" || localVal === "denied") {
    return localVal;
  }

  const cookieMatch = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${CONSENT_COOKIE_NAME}=`));
  const cookieVal = cookieMatch?.split("=")[1];
  if (cookieVal === "granted" || cookieVal === "denied") {
    return cookieVal;
  }

  return null;
}

function persistConsent(choice: ConsentChoice) {
  window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);

  const hostname = window.location.hostname;
  const rootDomain = hostname.endsWith("globexmall.com")
    ? "; domain=.globexmall.com"
    : "";
  const maxAge = 60 * 60 * 24 * 180; // 180 days
  document.cookie = `${CONSENT_COOKIE_NAME}=${choice}; path=/; max-age=${maxAge}; SameSite=Lax${rootDomain}`;
}

function applyGoogleConsent(choice: ConsentChoice) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  function gtag(...args: unknown[]) {
    window.dataLayer!.push(args);
  }
  const fn = window.gtag || gtag;
  fn("consent", "update", {
    analytics_storage: choice,
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
}

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const existing = readStoredConsent();
    if (existing) {
      applyGoogleConsent(existing);
    } else {
      queueMicrotask(() => setVisible(true));
    }

    const handleReopen = () => setVisible(true);
    window.addEventListener("open-cookie-preferences", handleReopen);
    return () =>
      window.removeEventListener("open-cookie-preferences", handleReopen);
  }, []);

  const handleChoice = (choice: ConsentChoice) => {
    persistConsent(choice);
    applyGoogleConsent(choice);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-3xl rounded-xl border border-[#2A2725] bg-[#151413] p-4 sm:p-5 text-white shadow-xl"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 text-xs leading-relaxed text-[#D6D2CC]">
          <p className="font-bold uppercase tracking-wider text-[11px] text-[#C4956A]">
            Cookies &amp; Storefront Analytics
          </p>
          <p>
            We use essential cookies to keep your cart and checkout working, and
            optional Google Analytics cookies to understand storefront visits
            and campaign performance. Read our{" "}
            <Link
              href="/privacy"
              className="underline text-white hover:text-[#C4956A]"
            >
              Privacy Policy
            </Link>{" "}
            for details.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleChoice("denied")}
            className="px-3.5 py-2 rounded-md border border-[#3A3633] text-xs font-bold uppercase tracking-wider text-[#D6D2CC] hover:text-white hover:border-[#76726E] transition-colors cursor-pointer"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => handleChoice("granted")}
            className="px-4 py-2 rounded-md bg-[#C4956A] text-[#151413] text-xs font-bold uppercase tracking-wider hover:bg-[#D4A67B] transition-colors cursor-pointer"
          >
            Accept Analytics
          </button>
        </div>
      </div>
    </div>
  );
}
