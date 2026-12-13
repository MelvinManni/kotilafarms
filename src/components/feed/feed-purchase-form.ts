// Feed purchase form: its values, a blank form, and the API body checked with the shared schema
import { OVERHEAD } from "@/constants/attribution";
import { feedPurchaseCreateSchema } from "@/schemas/feed";
import { checkForm } from "@/schemas/field-errors";
import type { LinkedAmountsValue } from "@/utils/linked-amounts/solve-linked-amounts";
import { parseNumber } from "@/utils/parse/parse-number";

export type FeedPurchaseValues = {
  feedTypeId: string;
  amounts: LinkedAmountsValue;
  // Kept as typed, so "12." survives; blank uses the feed's usual bag
  kgPerBag: string;
  transport: number | null;
  supplier: string;
  date: string;
  // A Set id, "overhead" (the store) or "" (not chosen yet)
  attribution: string;
};

export const emptyFeedPurchase = (date: string): FeedPurchaseValues => ({
  feedTypeId: "", amounts: { quantity: null, unitPrice: null, total: null }, kgPerBag: "", transport: null, supplier: "", date, attribution: "",
});

// Blank optional fields are left out: no supplier, the usual bag weight, no transport
export const checkFeedPurchase = (v: FeedPurchaseValues, clientId: string) =>
  checkForm(feedPurchaseCreateSchema, {
    clientId, date: v.date, feedTypeId: v.feedTypeId,
    bags: v.amounts.quantity ?? undefined, pricePerBag: v.amounts.unitPrice ?? undefined, total: v.amounts.total ?? undefined,
    kgPerBag: parseNumber(v.kgPerBag) ?? undefined, transportCost: v.transport ?? 0, supplier: v.supplier.trim() || null,
    setId: v.attribution && v.attribution !== OVERHEAD ? v.attribution : null, overhead: v.attribution === OVERHEAD,
  });
