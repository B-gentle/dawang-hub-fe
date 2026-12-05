"use client";

import { Suspense, useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FiMail,
  FiCheckCircle,
  FiLoader,
  FiRefreshCw,
  FiArrowRight,
  FiAlertCircle,
} from "react-icons/fi";
import { toast } from "sonner";
import { authApi } from "@/lib/api/auth-api";
import { vendorApi } from "@/lib/api/vendor-api";
import { getSafeRedirect } from "@/lib/utils/redirect";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get("token") || "";
  const emailParam = searchParams.get("email") || "";
  const requestedRedirect = getSafeRedirect(searchParams.get("redirect"), "");

  const [email, setEmail] = useState(emailParam);
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const [verifyingToken, setVerifyingToken] = useState(Boolean(tokenParam));
  const [submittingCode, setSubmittingCode] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [verifiedSuccess, setVerifiedSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const tokenAttemptedRef = useRef(false);

  const completePostVerificationRedirect = useCallback(
    async (role?: string) => {
      let destination = requestedRedirect || "/account";

      if (!requestedRedirect) {
        if (role === "admin") {
          destination = "/admin";
        } else if (role === "vendor") {
          destination = "/vendor/dashboard";
        } else {
          const store = await vendorApi.getMyStore().catch(() => null);
          if (store?.id) {
            destination = "/vendor/dashboard";
          }
        }
      }

      window.setTimeout(() => {
        router.push(destination);
        router.refresh();
      }, 600);
    },
    [requestedRedirect, router],
  );

  // Auto-verify if ?token=... is present in URL
  useEffect(() => {
    if (!tokenParam || tokenAttemptedRef.current) return;
    tokenAttemptedRef.current = true;

    (async () => {
      try {
        setVerifyingToken(true);
        setErrorMessage(null);
        const res = await authApi.verifyEmail({ token: tokenParam });
        setVerifiedSuccess(true);
        toast.success(res.message || "Email verified! Redirecting...");
        await completePostVerificationRedirect(res.user?.role);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Verification link is invalid or expired.";
        setErrorMessage(msg);
        setVerifyingToken(false);
      }
    })();
  }, [completePostVerificationRedirect, tokenParam]);

  // Cooldown countdown timer for Resend button
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleDigitChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    // Handle pasting full 6-digit code
    if (cleaned.length > 1) {
      const slice = cleaned.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      slice.forEach((char, idx) => {
        next[idx] = char;
      });
      setDigits(next);
      const focusIdx = Math.min(slice.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);

    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingCode || verifiedSuccess) return;

    const cleanEmail = email.trim().toLowerCase();
    const code = digits.join("");

    if (!cleanEmail) {
      toast.error("Please enter your registered email address");
      return;
    }

    if (code.length !== 6) {
      toast.error("Please enter all 6 digits of your verification code");
      return;
    }

    try {
      setSubmittingCode(true);
      setErrorMessage(null);
      const res = await authApi.verifyEmail({
        email: cleanEmail,
        code,
      });

      setVerifiedSuccess(true);
      toast.success(res.message || "Email verified! Taking you in...");
      await completePostVerificationRedirect(res.user?.role);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Invalid or expired verification code.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setSubmittingCode(false);
    }
  };

  const handleResend = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      toast.error("Enter your email address first so we can resend your code");
      return;
    }

    try {
      setResending(true);
      setErrorMessage(null);
      const res = await authApi.resendVerification({
        email: cleanEmail,
        ...(requestedRedirect ? { redirect: requestedRedirect } : {}),
      });
      toast.success(
        res.message || "A new verification code has been sent to your email.",
      );
      setCooldown(60);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to resend verification email.";
      toast.error(msg);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-[80vh] bg-white font-sans text-[#151413] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-[#FAF9F6] border border-[#EAE8E4] rounded-lg p-6 sm:p-8 shadow-xs">
        {verifyingToken ? (
          <div className="py-10 flex flex-col items-center text-center gap-3">
            <FiLoader className="w-8 h-8 animate-spin text-[#C4956A]" />
            <h1 className="font-heading text-lg font-bold uppercase tracking-wide">
              Verifying Your Email...
            </h1>
            <p className="text-xs text-[#76726E]">
              Please wait a moment while we confirm your verification link.
            </p>
          </div>
        ) : verifiedSuccess ? (
          <div className="py-10 flex flex-col items-center text-center gap-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <FiCheckCircle className="w-6 h-6" />
            </div>
            <h1 className="font-heading text-xl font-bold uppercase tracking-tight">
              Email Verified!
            </h1>
            <p className="text-xs text-[#76726E]">
              Your account is now active. Redirecting you automatically...
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center text-center gap-2 mb-6">
              <div className="w-11 h-11 rounded-full bg-[#151413] text-[#C4956A] flex items-center justify-center mb-1">
                <FiMail className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold text-[#C4956A] uppercase tracking-[0.25em]">
                Email Verification
              </span>
              <h1 className="font-heading text-2xl font-bold uppercase tracking-tight text-[#151413]">
                Verify Your Email
              </h1>
              <p className="text-xs text-[#76726E] leading-relaxed">
                Enter the <strong>6-digit verification code</strong> sent to
                your email, or click the verification link in your inbox.
              </p>
            </div>

            {errorMessage && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-md flex items-start gap-2">
                <FiAlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleCodeSubmit} className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                  Email Address *
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    disabled={submittingCode}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="john.doe@example.com"
                    className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#EAE8E4] rounded-md text-xs text-[#151413] focus:outline-hidden focus:border-[#C4956A] disabled:opacity-60"
                  />
                  <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A39E98]" />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                  6-Digit Verification Code *
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {digits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        inputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      maxLength={6}
                      disabled={submittingCode}
                      value={digit}
                      onChange={(e) => handleDigitChange(index, e.target.value)}
                      onKeyDown={(e) => handleDigitKeyDown(index, e)}
                      aria-label={`Verification digit ${index + 1}`}
                      className="w-full h-12 text-center font-mono text-lg font-bold bg-white border border-[#EAE8E4] rounded-md text-[#151413] focus:outline-hidden focus:border-[#C4956A] disabled:opacity-60"
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingCode || digits.join("").length !== 6}
                className="w-full py-3.5 bg-[#151413] text-white text-xs font-bold uppercase tracking-widest rounded-md hover:bg-[#2A2725] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:bg-[#A39E98] disabled:cursor-not-allowed"
              >
                {submittingCode ? (
                  <>
                    <FiLoader className="w-4 h-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    Verify &amp; Continue <FiArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#EAE8E4] flex flex-col items-center gap-3 text-xs text-[#76726E]">
              <button
                type="button"
                disabled={resending || cooldown > 0}
                onClick={handleResend}
                className="font-bold text-[#151413] hover:text-[#C4956A] uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FiRefreshCw
                  className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`}
                />
                {resending
                  ? "Sending new code..."
                  : cooldown > 0
                    ? `Resend Code in ${cooldown}s`
                    : "Resend Verification Code"}
              </button>

              <Link
                href="/login"
                className="text-[11px] text-[#76726E] hover:text-[#151413] underline"
              >
                Back to Sign In
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailContent />
    </Suspense>
  );
}
