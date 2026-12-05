"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FiUser,
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiArrowRight,
  FiShield,
  FiLoader,
} from "react-icons/fi";
import { toast } from "sonner";
import { authApi, RegisterInput } from "@/lib/api/auth-api";
import { getSafeRedirect, withRedirect } from "@/lib/utils/redirect";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedRedirect = getSafeRedirect(searchParams.get("redirect"), "");
  const isVendorSignup = requestedRedirect.startsWith("/vendor");

  const [formData, setFormData] = useState<RegisterInput>({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (loading || redirecting) return;

    if (formData.password.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }

    if (!termsAccepted) {
      toast.error(
        "Please accept the Terms & Conditions and Privacy Policy to register",
      );
      return;
    }

    try {
      setLoading(true);
      const res = await authApi.register({
        ...formData,
        ...(requestedRedirect ? { redirect: requestedRedirect } : {}),
      });

      setLoading(false);
      setRedirecting(true);

      toast.success(
        res.message ||
          "Verification code sent! Please check your email to verify your account.",
      );

      const verifyParams = new URLSearchParams({
        email: res.email || formData.email.trim().toLowerCase(),
      });
      if (requestedRedirect) {
        verifyParams.set("redirect", requestedRedirect);
      }

      router.push(`/verify-email?${verifyParams.toString()}`);
    } catch (err: unknown) {
      console.error("Registration error:", err);
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Registration failed. Please try again.";
      toast.error(errorMessage);
      setLoading(false);
      setRedirecting(false);
    }
  };

  const isBusy = loading || redirecting;

  return (
    <div className="min-h-[80vh] bg-white font-sans text-[#151413] flex items-center justify-center px-4 py-12">
      <div className="relative w-full max-w-md bg-[#FAF9F6] border border-[#EAE8E4] rounded-lg p-6 sm:p-8 shadow-xs overflow-hidden">
        {redirecting && (
          <div className="absolute inset-0 z-10 bg-[#FAF9F6]/90 backdrop-blur-[1px] flex flex-col items-center justify-center gap-3 p-6 text-center">
            <FiLoader className="w-7 h-7 animate-spin text-[#C4956A]" />
            <p className="font-heading text-base font-bold uppercase tracking-wide text-[#151413]">
              Sending Verification Code...
            </p>
            <p className="text-xs text-[#76726E]">
              Taking you to verify your email address.
            </p>
          </div>
        )}

        <div className="flex flex-col items-center text-center gap-2 mb-8">
          <span className="text-[10px] font-bold text-[#C4956A] uppercase tracking-[0.25em]">
            GlobexMall
          </span>
          <h1 className="font-heading text-2xl font-bold uppercase tracking-tight text-[#151413]">
            Create An Account
          </h1>
          <p className="text-xs text-[#76726E]">
            {isVendorSignup
              ? "Create and verify your account first, then you'll set up your vendor store."
              : "Join us for express checkout, order tracking, and exclusive updates."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                First Name *
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="firstName"
                  required
                  disabled={isBusy}
                  value={formData.firstName}
                  onChange={handleChange}
                  placeholder="John"
                  className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#EAE8E4] rounded-md text-xs text-[#151413] focus:outline-hidden focus:border-[#C4956A] disabled:opacity-60"
                />
                <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A39E98]" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
                Last Name *
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="lastName"
                  required
                  disabled={isBusy}
                  value={formData.lastName}
                  onChange={handleChange}
                  placeholder="Doe"
                  className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#EAE8E4] rounded-md text-xs text-[#151413] focus:outline-hidden focus:border-[#C4956A] disabled:opacity-60"
                />
                <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A39E98]" />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
              Email Address *
            </label>
            <div className="relative">
              <input
                type="email"
                name="email"
                required
                disabled={isBusy}
                value={formData.email}
                onChange={handleChange}
                placeholder="john.doe@example.com"
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#EAE8E4] rounded-md text-xs text-[#151413] focus:outline-hidden focus:border-[#C4956A] disabled:opacity-60"
              />
              <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A39E98]" />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#76726E]">
              Password *
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                required
                minLength={6}
                disabled={isBusy}
                value={formData.password}
                onChange={handleChange}
                placeholder="At least 6 characters"
                className="w-full pl-9 pr-10 py-2.5 bg-white border border-[#EAE8E4] rounded-md text-xs text-[#151413] focus:outline-hidden focus:border-[#C4956A] disabled:opacity-60"
              />
              <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A39E98]" />
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A39E98] hover:text-[#151413] transition-colors cursor-pointer disabled:opacity-60"
              >
                {showPassword ? (
                  <FiEyeOff className="w-4 h-4" />
                ) : (
                  <FiEye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-md bg-white border border-[#EAE8E4] hover:border-[#C4956A] transition-colors cursor-pointer text-[11px] text-[#76726E]">
            <input
              type="checkbox"
              required
              disabled={isBusy}
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="mt-0.5 w-3.5 h-3.5 accent-[#C4956A] rounded-xs cursor-pointer shrink-0"
            />
            <span className="leading-relaxed">
              I agree to the{" "}
              <Link
                href="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#151413] underline hover:text-[#C4956A]"
              >
                Terms &amp; Conditions
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#151413] underline hover:text-[#C4956A]"
              >
                Privacy Policy
              </Link>
              . <strong className="text-rose-600">*</strong>
            </span>
          </label>

          <div className="flex items-center gap-2 text-[10px] text-[#76726E]">
            <FiShield className="w-3.5 h-3.5 text-[#C4956A] shrink-0" />
            <span>
              We&apos;ll send a 6-digit verification code and confirmation link
              to your email.
            </span>
          </div>

          <button
            type="submit"
            disabled={isBusy || !termsAccepted}
            className="mt-2 w-full py-3.5 bg-[#151413] text-white text-xs font-bold uppercase tracking-widest rounded-md hover:bg-[#2A2725] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:bg-[#A39E98] disabled:cursor-not-allowed"
          >
            {redirecting ? (
              <>
                <FiLoader className="w-4 h-4 animate-spin" />
                Opening Verification...
              </>
            ) : loading ? (
              <>
                <FiLoader className="w-4 h-4 animate-spin" />
                Creating Account...
              </>
            ) : (
              <>
                Continue to Email Verification{" "}
                <FiArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-[#EAE8E4] flex justify-center text-xs text-[#76726E]">
          <span>Already registered?</span>
          <Link
            href={withRedirect("/login", requestedRedirect)}
            className="ml-1.5 font-bold text-[#151413] hover:text-[#C4956A] underline uppercase tracking-wider"
          >
            Sign In Here
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  );
}
