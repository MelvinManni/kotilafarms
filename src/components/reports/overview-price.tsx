// Price per bag over the last purchases of the feed bought most
import { PriceChart } from "@/components/kotila/charts/price-chart";
import { Panel } from "@/components/kotila/panel";
import type { OverviewFeedPrice } from "@/types/overview";
import { shortDate } from "@/utils/format/dates";
import { naira } from "@/utils/format/naira";
import { priceTrend } from "@/utils/metrics/price-trend";

export function OverviewPrice({ price }: { price: OverviewFeedPrice }) {
  const trend = priceTrend(price.points);
  if (!trend) return null;
  const subtitle = trend.previous ? `The feed bought most often. Last ${price.points.length} purchases: ${naira(trend.first.pricePerBag)} to ${naira(trend.latest.pricePerBag)} a bag.` : `The feed bought most often. One purchase so far, at ${naira(trend.latest.pricePerBag)} a bag.`;
  return (
    <Panel title={`Price per bag: ${price.feedName}`} subtitle={subtitle}>
      <PriceChart
        points={price.points}
        label={`${price.feedName} price per bag over the last ${price.points.length} purchases, from ${naira(trend.first.pricePerBag)} on ${shortDate(trend.first.date, false)} to ${naira(trend.latest.pricePerBag)} on ${shortDate(trend.latest.date, false)}.`}
      />
    </Panel>
  );
}
