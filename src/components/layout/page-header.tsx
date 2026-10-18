// Page title with an optional line above it and actions on the right
import type { ReactNode } from "react";

type PageHeaderProps = { title: ReactNode; eyebrow?: ReactNode; actions?: ReactNode };

export function PageHeader({ title, eyebrow, actions }: PageHeaderProps) {
  return (
    // On phones the green band grows with the header, so buttons never sit half on it
    <header className="relative isolate flex flex-wrap items-end justify-between gap-4 in-data-[shell=phone]:pb-1 in-data-[shell=phone]:before:absolute in-data-[shell=phone]:before:-inset-x-4 in-data-[shell=phone]:before:top-41 in-data-[shell=phone]:before:-bottom-4 in-data-[shell=phone]:before:-z-1 in-data-[shell=phone]:before:bg-green-700 in-data-[shell=responsive]:max-lg:pb-1 in-data-[shell=responsive]:max-lg:before:absolute in-data-[shell=responsive]:max-lg:before:-inset-x-4 in-data-[shell=responsive]:max-lg:before:top-41 in-data-[shell=responsive]:max-lg:before:-bottom-4 in-data-[shell=responsive]:max-lg:before:-z-1 in-data-[shell=responsive]:max-lg:before:bg-green-700">
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow ? (
          <span className="text-[15px] leading-5 font-medium text-ink-muted in-data-[shell=phone]:text-[#d6e8c8] in-data-[shell=responsive]:max-lg:text-[#d6e8c8]">{eyebrow}</span>
        ) : null}
        {/* White over the green band on phones */}
        <h1 className="m-0 font-display text-[34px] leading-tight font-semibold tracking-[-0.02em] in-data-[shell=phone]:text-white in-data-[shell=responsive]:max-lg:text-white lg:text-display">
          {title}
        </h1>
      </div>
      {/* Phones: two or more buttons stack full width, the main one (last) on top */}
      {actions ? <div className="flex flex-wrap items-center gap-3 max-sm:has-[>:nth-child(2)]:w-full max-sm:has-[>:nth-child(2)]:flex-col-reverse max-sm:has-[>:nth-child(2)]:items-stretch max-sm:has-[>:nth-child(2)]:gap-2 max-sm:has-[>:nth-child(2)]:*:w-full">{actions}</div> : null}
    </header>
  );
}
