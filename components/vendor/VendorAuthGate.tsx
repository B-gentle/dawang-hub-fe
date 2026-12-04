import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { UserProfile } from "@/lib/api/auth-api";
import { VendorProfile } from "@/lib/api/vendor-api";
import { VendorShell } from "@/components/vendor/VendorShell";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL!;
const TOKEN_COOKIE_NAME =
  process.env.NEXT_PUBLIC_AUTH_TOKEN_COOKIE_NAME || "dawang_token";

function isRedirectError(err: unknown): boolean {
  return (
    err instanceof Error &&
    "digest" in err &&
    typeof (err as { digest?: string }).digest === "string" &&
    (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
  );
}

export async function VendorAuthGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_COOKIE_NAME)?.value;

  if (!token) {
    redirect("/login?redirect=/vendor/dashboard");
  }

  let user: UserProfile;
  let vendor: VendorProfile;
  let initialUnreadCount = 0;

  try {
    const [meRes, storeRes, notifRes] = await Promise.all([
      fetch(`${API_BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }),
      fetch(`${API_BASE_URL}/vendors/me`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }),
      fetch(`${API_BASE_URL}/notifications/me?page=1&limit=1`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }).catch(() => null),
    ]);

    if (!meRes.ok) {
      redirect("/login?redirect=/vendor/dashboard");
    }

    user = (await meRes.json()) as UserProfile;

    if (user.role !== "vendor") {
      redirect(user.role === "admin" ? "/admin" : "/vendor/setup");
    }

    if (!storeRes.ok) {
      redirect("/vendor/setup");
    }

    vendor = (await storeRes.json()) as VendorProfile;

    if (notifRes && notifRes.ok) {
      const notifData = (await notifRes.json()) as { unreadCount?: number };
      initialUnreadCount = Number(notifData.unreadCount) || 0;
    }
  } catch (err) {
    if (isRedirectError(err)) {
      throw err;
    }
    redirect("/vendor/setup");
  }

  return (
    <VendorShell
      vendor={vendor}
      user={user}
      initialUnreadCount={initialUnreadCount}
    >
      {children}
    </VendorShell>
  );
}
