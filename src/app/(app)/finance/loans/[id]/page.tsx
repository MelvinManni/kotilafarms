// /finance/loans/:id — one farm loan's schedule and payments (owners only)
import type { Metadata } from "next";
import { FarmLoanScreen } from "@/components/farm-loans/farm-loan-screen";

export const metadata: Metadata = { title: "Farm loan · Kotila Farm" };

export default async function FarmLoanPage({ params }: PageProps<"/finance/loans/[id]">) {
  const { id } = await params;
  return <FarmLoanScreen id={id} />;
}
