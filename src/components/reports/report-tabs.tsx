"use client";
// Tabs across the Reports pages; each tab is its own page
import { useRouter } from "next/navigation";
import { SectionTabs } from "@/components/kotila/section-tabs";
import { REPORT_TABS } from "@/constants/report-tabs";

export function ReportTabs({ active }: { active: string }) {
  const router = useRouter();
  return <SectionTabs ariaLabel="Reports" items={REPORT_TABS} value={active} onChange={(value) => router.push(REPORT_TABS.find((t) => t.value === value)!.href)} />;
}
