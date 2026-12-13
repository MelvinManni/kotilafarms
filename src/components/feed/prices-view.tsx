// Prices view on /feed: the price per bag over recent buys, for the feed picked
import { PricePanel } from "@/components/feed/price-panel";
import { EmptyState } from "@/components/kotila/empty-state";
import { Notice } from "@/components/kotila/notice";
import { PanelSkeletons } from "@/components/kotila/panel-skeletons";
import type { FeedStockPayload } from "@/types/feed";

type PricesViewProps = { stock: FeedStockPayload | undefined; error: Error | null; onRetry: () => void; onBuy: () => void };

export function PricesView({ stock, error, onRetry, onBuy }: PricesViewProps) {
  if (error) return <Notice tone="alert" action={{ label: "Try again", onClick: onRetry }}>{error.message}</Notice>;
  if (!stock) return <PanelSkeletons count={1} />;
  if (!stock.rows.some((f) => f.lastPrice !== null)) {
    return (
      <EmptyState title="No prices yet" icon="naira" action={{ label: "Record a feed purchase", icon: "plus", onClick: onBuy }}>
        The price per bag, and how it has moved, shows after the first feed purchase.
      </EmptyState>
    );
  }
  return <PricePanel feeds={stock.rows} bagsPer500Birds={stock.bagsPer500Birds} />;
}
