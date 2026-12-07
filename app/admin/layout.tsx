import { Suspense } from "react";
import Loading from "@/app/loading";
import { AdminAuthGate } from "@/components/admin/AdminAuthGate";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}
