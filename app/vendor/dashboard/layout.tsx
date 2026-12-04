import { Suspense } from "react";
import { VendorAuthGate } from "@/components/vendor/VendorAuthGate";
import StoreLoader from "@/components/vendor/StoreLoader";

export default function VendorDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={<StoreLoader fullScreen message="Loading your workspace..." />}
    >
      <VendorAuthGate>{children}</VendorAuthGate>
    </Suspense>
  );
}
