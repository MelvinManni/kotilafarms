// /reports — the Overview: how the farm is doing right now
import type { Metadata } from "next";
import { OverviewScreen } from "@/components/reports/overview-screen";

export const metadata: Metadata = { title: "Reports · Kotila Farm" };

export default function ReportsPage() {
  return <OverviewScreen />;
}
