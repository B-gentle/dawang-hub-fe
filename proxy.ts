import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const RESERVED_SUBDOMAINS = new Set([
  "www",
  "api",
  "admin",
  "mail",
  "app",
  "pms",
  "test",
]);

const SHARED_STORE_PREFIXES = [
  "/shop",
  "/product",
  "/cart",
  "/checkout",
  "/checkout/verify",
  "/wishlist",
  "/account",
  "/help",
  "/login",
  "/register",
  "/verify-email",
  "/forgot-password",
  "/reset-password",
];

const TOKEN_COOKIE_NAME =
  process.env.NEXT_PUBLIC_AUTH_TOKEN_COOKIE_NAME || "dawang_token";

interface BackendJwtPayload {
  sub?: string;
  email?: string;
  role?: "customer" | "vendor" | "admin";
  exp?: number;
}

function decodeJwtPayload(token?: string): BackendJwtPayload | null {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const payload = JSON.parse(atob(padded)) as BackendJwtPayload;

    if (payload.exp && payload.exp * 1000 < Date.now()) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const rawToken = request.cookies.get(TOKEN_COOKIE_NAME)?.value;
  const payload = decodeJwtPayload(rawToken);
  const role = payload?.role;

  const { pathname, search } = request.nextUrl;
  const hostname =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "";
  const rootDomain = (
    process.env.NEXT_PUBLIC_ROOT_DOMAIN || "globexmall.com"
  ).toLowerCase();

  const isAdminRoute = pathname.startsWith("/admin");
  const isVendorCallbackRoute =
    pathname === "/vendor/setup/callback" ||
    pathname.startsWith("/vendor/setup/callback/");
  const isVendorSetupRoute =
    pathname === "/vendor/setup" || pathname.startsWith("/vendor/setup/");
  const isVendorRoute = pathname.startsWith("/vendor");

  // 1. Auth & Role Protection for /admin and /vendor routes
  // Allow /vendor/setup/callback through so Monnify redirects always verify the transaction
  if ((isAdminRoute || isVendorRoute) && !isVendorCallbackRoute) {
    if (!payload) {
      const url = request.nextUrl.clone();
      url.pathname = isVendorSetupRoute ? "/register" : "/login";
      url.search = "";
      url.searchParams.set("redirect", `${pathname}${search}`);

      const response = NextResponse.redirect(url);
      if (rawToken) {
        response.cookies.delete(TOKEN_COOKIE_NAME);
      }
      return response;
    }

    // Only role === "admin" may access /admin/*
    if (isAdminRoute && role !== "admin") {
      const url = request.nextUrl.clone();
      url.pathname = role === "vendor" ? "/vendor/dashboard" : "/";
      url.search = "";
      return NextResponse.redirect(url);
    }

    // Admins should not enter /vendor/*; customers may be newly upgraded vendors
    // whose JWT has not refreshed yet (verified live via GET /auth/me in VendorDashboardLayout)
    if (isVendorRoute && !isVendorSetupRoute && role === "admin") {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  // 2. Extract vendor subdomain ({slug}.globexmall.com or {slug}.localhost:3000)
  const cleanHost = hostname.split(":")[0].toLowerCase().trim();
  const rootWithoutPort = rootDomain.split(":")[0].trim();

  const isRootOrReserved =
    cleanHost === rootWithoutPort ||
    cleanHost === `www.${rootWithoutPort}` ||
    cleanHost === "localhost" ||
    cleanHost === "127.0.0.1";

  let subdomain = "";
  if (!isRootOrReserved) {
    if (cleanHost.endsWith(`.${rootWithoutPort}`)) {
      subdomain = cleanHost.slice(0, -(rootWithoutPort.length + 1));
    } else if (cleanHost.endsWith(".localhost")) {
      subdomain = cleanHost.slice(0, -".localhost".length);
    }
  }

  if (
    subdomain &&
    !subdomain.includes(".") &&
    !RESERVED_SUBDOMAINS.has(subdomain)
  ) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-vendor-slug", subdomain);

    const isSharedRoute = SHARED_STORE_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    );

    if (isSharedRoute) {
      return NextResponse.next({
        request: { headers: requestHeaders },
      });
    }

    if (pathname === "/") {
      const rewriteUrl = request.nextUrl.clone();
      rewriteUrl.pathname = `/${subdomain}`;
      return NextResponse.rewrite(rewriteUrl, {
        request: { headers: requestHeaders },
      });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
