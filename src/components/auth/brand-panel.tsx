// Brand header above the sign-in card: the mark, the wordmark and one line about what this is
import { Wordmark } from "@/components/kotila/wordmark";
import { KotilaIcon } from "@/svgs/kotila-icon";

export function BrandPanel() {
  return (
    <header className="flex flex-col items-center gap-3 text-center">
      <KotilaIcon className="w-12" title="Kotila Farms" />
      <Wordmark />
      <p className="m-0 max-w-sm font-reading text-body-dense text-fg-secondary">The farm’s books, kept every day.</p>
    </header>
  );
}
