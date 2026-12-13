"use client";
// Tabs across the Settings pages, showing only the sections this role can open
import { useRouter } from "next/navigation";
import { SectionTabs } from "@/components/kotila/section-tabs";
import { SETTINGS_TABS } from "@/constants/settings-tabs";
import type { Role } from "@/types/role";

export function SettingsTabs({ active, role, counts = {} }: { active: string; role: Role; counts?: Record<string, number> }) {
  const router = useRouter();
  const tabs = SETTINGS_TABS.filter((t) => t.roles.includes(role));
  return (
    <SectionTabs
      ariaLabel="Settings"
      items={tabs.map((t) => ({ value: t.value, label: t.label, count: counts[t.value] }))}
      value={active}
      onChange={(value) => router.push(tabs.find((t) => t.value === value)!.href)}
    />
  );
}
