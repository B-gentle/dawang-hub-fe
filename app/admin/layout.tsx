"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter } from "next/navigation";
import { LuRefreshCw } from "react-icons/lu";
import { AdminSidebar } from "@/components/layouts/AdminSidebar";
import { AdminHeader } from "@/components/layouts/AdminHeader";
import { NotificationsDrawer } from "@/components/admin/NotificationsDrawer";
import { apiClient } from "@/lib/api-client";
import { notificationsApi } from "@/lib/api/notifications-api";
import { UserProfile } from "@/lib/api/auth-api";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [adminUser, setAdminUser] = useState<UserProfile | null>(null);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [verifying, setVerifying] = useState(true);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await notificationsApi.getMyNotifications(1, 1);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      console.warn("Could not fetch unread notifications count:", err);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const initAdmin = async () => {
      try {
        const user = (await apiClient.getMe()) as UserProfile;
        if (!isMounted) return;

        if (user?.role !== "admin") {
          router.replace(user?.role === "vendor" ? "/vendor/dashboard" : "/");
          return;
        }

        setAdminUser(user);
        setVerifying(false);

        const notifs = await notificationsApi
          .getMyNotifications(1, 1)
          .catch(() => null);
        if (isMounted && notifs) {
          setUnreadCount(notifs.unreadCount || 0);
        }
      } catch {
        if (isMounted) {
          router.replace("/login?redirect=/admin");
        }
      }
    };

    initAdmin();

    return () => {
      isMounted = false;
    };
  }, [router]);

  if (verifying || !adminUser) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-2 bg-[#FAF9F6] text-xs text-[#76726E]">
        <LuRefreshCw className="w-6 h-6 animate-spin text-[#C4956A]" />
        Verifying admin access...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] font-sans">
      <AdminSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      <AdminHeader
        onMenuClick={() => setIsSidebarOpen(true)}
        user={adminUser}
        unreadCount={unreadCount}
        onNotificationClick={() => setIsNotificationsOpen(true)}
      />

      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        onNotificationChange={fetchUnreadCount}
      />

      <main className="lg:pl-64 pt-16 min-h-screen transition-all">
        <div className="p-4 sm:p-8 max-w-7xl mx-auto">
          <Suspense
            fallback={
              <div className="py-24 flex flex-col items-center justify-center gap-2 text-xs text-[#76726E]">
                <LuRefreshCw className="w-6 h-6 animate-spin text-[#C4956A]" />
                Loading...
              </div>
            }
          >
            {children}
          </Suspense>
        </div>
      </main>
    </div>
  );
}
