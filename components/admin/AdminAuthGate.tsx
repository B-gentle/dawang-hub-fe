import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { UserProfile } from "@/lib/api/auth-api";
import { AdminShell } from "@/components/layouts/AdminShell";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL!;
const TOKEN_COOKIE_NAME =
  process.env.NEXT_PUBLIC_AUTH_TOKEN_COOKIE_NAME || "dawang_token";

export async function AdminAuthGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_COOKIE_NAME)?.value;

  if (!token) {
    redirect("/login?redirect=/admin");
  }

  let user: UserProfile | null = null;
  let initialUnreadCount = 0;

  try {
    const meRes = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (!meRes.ok) {
      redirect("/login?redirect=/admin");
    }

    user = (await meRes.json()) as UserProfile;
  } catch (err) {
    // Re-throw Next.js redirect errors so navigation works
    if (
      err instanceof Error &&
      "digest" in err &&
      typeof (err as { digest?: string }).digest === "string" &&
      (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
    ) {
      throw err;
    }
    redirect("/login?redirect=/admin");
  }

  if (user?.role !== "admin") {
    redirect(user?.role === "vendor" ? "/vendor/dashboard" : "/");
  }

  try {
    const notifRes = await fetch(
      `${API_BASE_URL}/notifications?page=1&limit=1`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      },
    );

    if (notifRes.ok) {
      const notifData = (await notifRes.json()) as { unreadCount?: number };
      initialUnreadCount = notifData.unreadCount || 0;
    }
  } catch {
    // Non-blocking: default unread count to 0 if notifications endpoint fails
  }

  return (
    <AdminShell user={user} initialUnreadCount={initialUnreadCount}>
      {children}
    </AdminShell>
  );
}
