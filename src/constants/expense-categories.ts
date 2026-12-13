// Categories recorded through their own section, never the manual expense form
export const SECTIONED_CATEGORY_KEYS = ["feed", "drugs", "vet"] as const;

export type SectionedKey = (typeof SECTIONED_CATEGORY_KEYS)[number];

export const SECTION_OF_KEY: Record<SectionedKey, "feed" | "health"> = {
  feed: "feed",
  drugs: "health",
  vet: "health",
};

export const SECTIONED_COPY: Record<"feed" | "health", string> = {
  feed: "Record feed under Feed.",
  health: "Record medicine and vet visits under Health.",
};

// Settings › Expense categories tags each sectioned category with where it is recorded
export const SECTION_TAG: Record<"feed" | "health", string> = {
  feed: "Recorded under Feed",
  health: "Recorded under Health",
};

export function isSectionedKey(key: string): key is SectionedKey {
  return (SECTIONED_CATEGORY_KEYS as readonly string[]).includes(key);
}
