// /sales (?view= picks all, owed or one Set; ?new=1 opens New sale)
import type { Metadata } from "next";
import { Suspense } from "react";
import { SalesScreen } from "@/components/sales/sales-screen";

export const metadata: Metadata = { title: "Sales · Kotila Farm" };

export default function SalesPage() {
  return (
    <Suspense>
      <SalesScreen />
    </Suspense>
  );
}
