"use client";

import { useState, useCallback } from "react";
import { AdminSidebar } from "@/components/layouts/AdminSidebar";
import { AdminHeader } from "@/components/layouts/AdminHeader";
import { NotificationsDrawer } from "@/components/admin/NotificationsDrawer";
import { notificationsApi } from "@/lib/api/notifications-api";
import { UserProfile } from "@/lib/api/auth-api";

interface AdminShellProps {
  user: UserProfile;
  initialUnreadCount: number;
  children: React.ReactNode;
}

export function AdminShell({
  user,
  initialUnreadCount,
  children,
}: AdminShellProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState<number>(initialUnreadCount);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await notificationsApi.getMyNotifications(1, 1);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      console.warn("Could not fetch unread notifications count:", err);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF9F6] font-sans">
      <AdminSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      <AdminHeader
        onMenuClick={() => setIsSidebarOpen(true)}
        user={user}
        unreadCount={unreadCount}
        onNotificationClick={() => setIsNotificationsOpen(true)}
      />

      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        onNotificationChange={fetchUnreadCount}
      />

      <main className="lg:pl-64 pt-16 min-h-screen transition-all">
        <div className="p-4 sm:p-8 max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
