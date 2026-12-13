// The views on /feed, in tab order; ?view= picks one and Stock is the default
export const FEED_VIEWS = ["stock", "purchases", "prices"] as const;
export type FeedView = (typeof FEED_VIEWS)[number];

export const FEED_VIEW_LABEL: Record<FeedView, string> = { stock: "Stock", purchases: "Purchases", prices: "Prices" };
