// /health — vaccines due and given, medicine and vet visits (?view= picks one)
import type { Metadata } from "next";
import { Suspense } from "react";
import { HealthScreen } from "@/components/health/health-screen";

export const metadata: Metadata = { title: "Health · Kotila Farm" };

export default function HealthPage() {
  return (
    <Suspense>
      <HealthScreen />
    </Suspense>
  );
}
