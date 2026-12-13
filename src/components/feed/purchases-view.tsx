// Purchases view on /feed: every feed and ingredient buy, newest first
import { PurchasesTable } from "@/components/feed/purchases-table";
import { EmptyState } from "@/components/kotila/empty-state";
import { Notice } from "@/components/kotila/notice";
import { Panel } from "@/components/kotila/panel";
import type { FeedPurchaseRow, IngredientRow } from "@/types/feed";

type PurchasesViewProps = {
  purchases: FeedPurchaseRow[] | undefined;
  ingredients: IngredientRow[] | undefined;
  error: Error | null;
  onRetry: () => void;
  onBuy: () => void;
};

export function PurchasesView({ purchases, ingredients, error, onRetry, onBuy }: PurchasesViewProps) {
  if (error) return <Notice tone="alert" action={{ label: "Try again", onClick: onRetry }}>{error.message}</Notice>;
  const loading = !purchases || !ingredients;
  if (!loading && purchases.length + ingredients.length === 0) {
    return (
      <EmptyState title="No purchases yet" icon="bag" action={{ label: "Record a feed purchase", icon: "plus", onClick: onBuy }}>
        Every bag of feed and every ingredient bought shows here, newest first, with who entered it.
      </EmptyState>
    );
  }
  return (
    <Panel flush title="Purchases">
      <PurchasesTable purchases={purchases ?? []} ingredients={ingredients ?? []} loading={loading} />
    </Panel>
  );
}
