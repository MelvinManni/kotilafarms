// /finance/loans — loans the farm took, their repayment schedules and payments (owners only)
import type { Metadata } from "next";
import { FarmLoansScreen } from "@/components/farm-loans/farm-loans-screen";

export const metadata: Metadata = { title: "Farm loans · Kotila Farm" };

export default function FarmLoansPage() {
  return <FarmLoansScreen />;
}
