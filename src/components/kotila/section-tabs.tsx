"use client";
// The one tab strip for a section's views or pages (Health, Feed, Sales, Reports, Finance, Settings)
import { Tabs } from "@/components/kotila/tabs";

type SectionTabsProps<V extends string> = {
  items: { value: V; label: string; count?: number }[];
  value: V;
  onChange: (value: V) => void;
  // Names the strip for screen readers, e.g. "Health"
  ariaLabel: string;
};

export function SectionTabs<V extends string>({ items, value, onChange, ariaLabel }: SectionTabsProps<V>) {
  // Pulled a little closer to the view below than to the header above, so it reads as part of the view
  return (
    <div className="-mb-1 min-w-0 lg:-mb-2">
      <Tabs items={items} active={value} onChange={(next) => onChange(next as V)} ariaLabel={ariaLabel} />
    </div>
  );
}
