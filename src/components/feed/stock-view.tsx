// Stock view on /feed: bags in the store per feed, or how to start when nothing has been bought
import { StockPanels } from "@/components/feed/stock-panels";
import { EmptyState } from "@/components/kotila/empty-state";
import { Notice } from "@/components/kotila/notice";
import { PanelSkeletons } from "@/components/kotila/panel-skeletons";
import type { FeedStockRow } from "@/types/feed";

type StockViewProps = {
  rows: FeedStockRow[] | undefined;
  // Feed and ingredient buys together; undefined while they load or when they failed
  bought: number | undefined;
  // The buys failed to load: judge "nothing bought" by the stock rows alone
  buysFailed: boolean;
  error: Error | null;
  onRetry: () => void;
  onBuy: () => void;
};

export function StockView({ rows, bought, buysFailed, error, onRetry, onBuy }: StockViewProps) {
  if (error) return <Notice tone="alert" action={{ label: "Try again", onClick: onRetry }}>{error.message}</Notice>;
  if (!rows || (bought === undefined && !buysFailed)) return <PanelSkeletons count={3} className="sm:grid-cols-2 lg:grid-cols-3" />;
  if (bought === 0 || rows.length === 0) {
    return (
      <EmptyState title="No feed bought yet" icon="feed" action={{ label: "Record a feed purchase", icon: "plus", onClick: onBuy }}>
        Record each purchase with bags, price per bag and total. Stock, run-out warnings and the price trend build from there.
      </EmptyState>
    );
  }
  return <StockPanels rows={rows} />;
}
