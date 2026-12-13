"use client";
// Tabs across the Finance pages, showing only what this role can open; hidden when only one is left
import { useRouter } from "next/navigation";
import { SectionTabs } from "@/components/kotila/section-tabs";
import { FINANCE_TABS } from "@/constants/finance-tabs";
import type { Role } from "@/types/role";

export function FinanceTabs({ active, role }: { active: string; role: Role }) {
  const router = useRouter();
  const tabs = FINANCE_TABS.filter((t) => t.roles.includes(role));
  if (tabs.length < 2) return null;
  return <SectionTabs ariaLabel="Finance" items={tabs} value={active} onChange={(value) => router.push(tabs.find((t) => t.value === value)!.href)} />;
}
