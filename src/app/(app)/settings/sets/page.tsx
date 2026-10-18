// /settings/sets
import type { Metadata } from "next";
import { SetNumbersScreen } from "@/components/settings/set-numbers-screen";

export const metadata: Metadata = { title: "Set numbers · Kotila Farm" };

export default function SetNumbersPage() {
  return <SetNumbersScreen />;
}
