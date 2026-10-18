// /finance/capital/:id — one shareholder's register line, money, loans and history (owners only)
import type { Metadata } from "next";
import { ShareholderScreen } from "@/components/finance/shareholder-screen";

export const metadata: Metadata = { title: "Shareholder · Kotila Farm" };

export default async function ShareholderPage({ params }: PageProps<"/finance/capital/[id]">) {
  const { id } = await params;
  return <ShareholderScreen id={id} />;
}
