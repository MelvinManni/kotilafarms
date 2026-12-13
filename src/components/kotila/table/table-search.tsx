"use client";
// Search box above a table; matches any word shown in a row
import { Tooltip } from "@/components/kotila/tooltip";
import { Icon } from "@/svgs/icon";

type TableSearchProps = { value: string; onChange: (value: string) => void; label: string };

export function TableSearch({ value, onChange, label }: TableSearchProps) {
  return (
    <div className="relative flex min-w-0 grow items-center sm:max-w-80">
      <Icon name="search" size={18} className="pointer-events-none absolute left-3 text-fg-secondary" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onChange("")}
        placeholder="Search"
        aria-label={label}
        className="h-11 w-full min-w-0 appearance-none rounded-full border border-border bg-background pr-11 pl-9 font-sans text-label font-medium text-foreground outline-none placeholder:text-fg-disabled focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <Tooltip label="Clear search">
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onChange("")}
            className="absolute right-0 flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-fg-secondary outline-none hover-fine:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Icon name="x" size={16} />
          </button>
        </Tooltip>
      ) : null}
    </div>
  );
}
