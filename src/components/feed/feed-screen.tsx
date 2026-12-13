"use client";
// /feed: the run-out warning above three views (?view=): what is in the store, every purchase, and the price per bag
import { useState } from "react";
import { AddExpenseFlow } from "@/components/expenses/add-expense-flow";
import { PricesView } from "@/components/feed/prices-view";
import { PurchasesView } from "@/components/feed/purchases-view";
import { StockView } from "@/components/feed/stock-view";
import { Button } from "@/components/kotila/button";
import { Notice } from "@/components/kotila/notice";
import { SectionTabs } from "@/components/kotila/section-tabs";
import { ViewSwap } from "@/components/kotila/view-swap";
import { PageHeader } from "@/components/layout/page-header";
import { OnThisPhone } from "@/components/offline/on-this-phone";
import { FARM_TIMEZONE } from "@/constants/farm";
import { FEED_VIEW_LABEL, FEED_VIEWS } from "@/constants/feed-views";
import { useFeedPurchases, useFeedStock, useIngredientPurchases } from "@/hooks/queries/use-feed";
import { useUrlView } from "@/hooks/use-url-view";
import type { MutationType } from "@/schemas/sync";
import { todayInZone } from "@/utils/dates/today-in-zone";
import { runOutNotice, soonestRunOut } from "@/utils/metrics/feed-headlines";
import { storeSummary } from "@/utils/metrics/feed-store";

const FEED_TYPES: MutationType[] = ["feedPurchase.create", "ingredientPurchase.create"];

export function FeedScreen() {
  const [view, setView] = useUrlView(FEED_VIEWS, "stock");
  const stock = useFeedStock();
  const purchases = useFeedPurchases();
  const ingredients = useIngredientPurchases();
  // Add an expense, opened straight on feed bags or ingredients
  const [adding, setAdding] = useState<"feed" | "ingredients" | null>(null);
  const soon = stock.data ? soonestRunOut(stock.data.rows) : null;
  const warn = soon ? runOutNotice(soon, todayInZone(FARM_TIMEZONE)) : null;
  const bought = purchases.data && ingredients.data ? purchases.data.length + ingredients.data.length : undefined;
  const buyError = purchases.error ?? ingredients.error;
  const retryBuys = () => {
    if (purchases.error) void purchases.refetch();
    if (ingredients.error) void ingredients.refetch();
  };
  const retryAll = () => {
    if (stock.error) void stock.refetch();
    retryBuys();
  };
  const buy = () => setAdding("feed");
  const tabs = FEED_VIEWS.map((v) => ({ value: v, label: FEED_VIEW_LABEL[v], count: v === "purchases" ? bought : undefined }));
  return (
    <>
      <PageHeader
        eyebrow={stock.data ? storeSummary(stock.data.rows) : undefined}
        title="Feed"
        actions={
          <>
            {view === "purchases" ? <Button icon="bag" onClick={() => setAdding("ingredients")}>Record ingredients</Button> : null}
            <Button variant="primary" icon="plus" onClick={buy}>Record a feed purchase</Button>
          </>
        }
      />
      <OnThisPhone types={FEED_TYPES} />
      {warn ? <Notice tone="warning" title={warn.title} action={{ label: "Record a feed purchase", onClick: buy }}>{warn.body}</Notice> : null}
      <SectionTabs ariaLabel="Feed" items={tabs} value={view} onChange={setView} />
      <ViewSwap viewKey={view} className="flex flex-col gap-4 lg:gap-6">
        {view === "stock" ? <StockView rows={stock.data?.rows} bought={bought} error={stock.error ?? buyError} onRetry={retryAll} onBuy={buy} /> : null}
        {view === "purchases" ? <PurchasesView purchases={purchases.data} ingredients={ingredients.data} error={buyError} onRetry={retryBuys} onBuy={buy} /> : null}
        {view === "prices" ? <PricesView stock={stock.data} error={stock.error} onRetry={() => void stock.refetch()} onBuy={buy} /> : null}
      </ViewSwap>
      <AddExpenseFlow open={adding !== null} start={adding ?? undefined} onClose={() => setAdding(null)} />
    </>
  );
}
