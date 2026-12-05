"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { FiEye, FiEyeOff, FiMail, FiArrowRight } from "react-icons/fi";
import { toast } from "sonner";
import { authApi } from "@/lib/api/auth-api";
import { ApiRequestError } from "@/lib/api/fetcher";
import { vendorApi } from "@/lib/api/vendor-api";
import { getSafeRedirect, withRedirect } from "@/lib/utils/redirect";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = getSafeRedirect(searchParams.get("redirect"), "");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [resendingCode, setResendingCode] = useState(false);

  const handleGoToVerify = async () => {
    const targetEmail = (unverifiedEmail || email).trim().toLowerCase();
    if (!targetEmail) return;

    try {
      setResendingCode(true);
      await authApi.resendVerification({
        email: targetEmail,
        ...(redirectTo ? { redirect: redirectTo } : {}),
      });
      toast.success("Verification code sent! Check your inbox.");
    } catch {
      // Even if on 60s cooldown, still navigate them to /verify-email to enter their existing code
    } finally {
      setResendingCode(false);
      const params = new URLSearchParams({ email: targetEmail });
      if (redirectTo) {
        params.set("redirect", redirectTo);
      }
      router.push(`/verify-email?${params.toString()}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setUnverifiedEmail(null);

    try {
      const response = await authApi.login({ email, password });
      const user = response.user as typeof response.user & {
        vendor?: unknown;
      };

      let hasVendorAccount = user.role === "vendor" || Boolean(user.vendor);

      if (!hasVendorAccount && user.role !== "admin") {
        const store = await vendorApi.getMyStore().catch(() => null);
        hasVendorAccount = Boolean(store?.id);
      }

      const isSetupOrAuthRedirect =
        redirectTo === "/vendor/setup" ||
        redirectTo.startsWith("/vendor/setup/") ||
        redirectTo === "/register" ||
        redirectTo.startsWith("/register/") ||
        redirectTo === "/login" ||
        redirectTo.startsWith("/login/");

      if (hasVendorAccount && (!redirectTo || isSetupOrAuthRedirect)) {
        router.push("/vendor/dashboard");
      } else if (
        redirectTo &&
        !redirectTo.startsWith("/register") &&
        !redirectTo.startsWith("/login")
      ) {
        router.push(redirectTo);
      } else if (user.role === "admin") {
        router.push("/admin");
      } else if (hasVendorAccount) {
        router.push("/vendor/dashboard");
      } else {
        router.push("/account");
      }
      router.refresh();
    } catch (err: unknown) {
      const apiErr = err as ApiRequestError;
      if (apiErr?.code === "EMAIL_NOT_VERIFIED") {
        setUnverifiedEmail(apiErr.email || email.trim().toLowerCase());
        setError(
          apiErr.message ||
            "Your email address has not been verified yet. Please verify your email to continue.",
        );
      } else {
        const message =
          err instanceof Error
            ? err.message
            : "Invalid credentials. Please try again.";
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] p-4 font-sans text-[#151413]">
      <div className="w-full max-w-md bg-white border border-[#EAE8E4] rounded-lg p-8 shadow-xs">
        <div className="text-center mb-6">
          <h1 className="font-heading text-2xl font-bold text-[#1A1A1A]">
            Welcome Back
          </h1>
          <p className="text-xs text-[#76726E] mt-1">
            Sign in to access your GlobexMall account
          </p>
        </div>

        {unverifiedEmail ? (
          <div className="mb-5 p-4 bg-amber-50 border border-amber-200 text-amber-950 text-xs rounded-md flex flex-col gap-3">
            <div className="flex items-start gap-2">
              <FiMail className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Email Verification Required</p>
                <p className="mt-1 text-amber-900">{error}</p>
              </div>
            </div>

            <button
              type="button"
              disabled={resendingCode}
              onClick={handleGoToVerify}
              className="w-full py-2.5 px-3 bg-[#151413] text-white text-[11px] font-bold uppercase tracking-wider rounded-md hover:bg-[#2A2725] transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {resendingCode ? "Sending Code..." : "Verify Email Now"}
              <FiArrowRight className="w-3.5 h-3.5 text-[#C4956A]" />
            </button>
          </div>
        ) : (
          error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-md">
              {error}
            </div>
          )
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs">
          <div>
            <label className="font-bold uppercase tracking-wider text-[#1A1A1A]">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="yourmail@email.com"
              className="w-full mt-1 p-2.5 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md focus:outline-hidden focus:border-[#C4956A]"
            />
          </div>

          <div>
            <div className="flex justify-between items-center">
              <label className="font-bold uppercase tracking-wider text-[#1A1A1A]">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-[11px] font-semibold text-[#C4956A] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative mt-1">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full p-2.5 pr-10 bg-[#FAF9F6] border border-[#EAE8E4] rounded-md focus:outline-hidden focus:border-[#C4956A]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#76726E] hover:text-[#1A1A1A] transition-colors focus:outline-hidden"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <FiEyeOff className="w-4 h-4" />
                ) : (
                  <FiEye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 py-3 bg-[#171514] text-white font-bold uppercase tracking-wider rounded-md hover:bg-[#2A2725] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-[#76726E]">
          Don&apos;t have an account?{" "}
          <Link
            href={withRedirect("/register", redirectTo)}
            className="font-bold text-[#C4956A] underline uppercase tracking-wider"
          >
            Register
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
