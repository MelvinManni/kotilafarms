// The feed purchase form leaves blank optional fields out and turns the Set-or-store pick into the API's fields
import { describe, expect, it } from "vitest";
import { checkFeedPurchase, emptyFeedPurchase, type FeedPurchaseValues } from "@/components/feed/feed-purchase-form";

const clientId = crypto.randomUUID();
const feedTypeId = crypto.randomUUID();
const setId = crypto.randomUUID();
const filled: FeedPurchaseValues = { ...emptyFeedPurchase("2026-12-13"), feedTypeId, amounts: { quantity: 4, unitPrice: 24_800, total: 99_200 }, attribution: setId };

describe("checkFeedPurchase", () => {
  it("saves with only the feed, bags, cost, day and Set", () => {
    const { body, errors } = checkFeedPurchase(filled, clientId);
    expect(errors).toEqual({});
    expect(body).toMatchObject({ clientId, feedTypeId, bags: 4, pricePerBag: 24_800, total: 99_200, setId, overhead: false, transportCost: 0, supplier: null });
    expect(body?.kgPerBag).toBeUndefined();
  });

  it("sends the store as overhead with no Set", () => {
    expect(checkFeedPurchase({ ...filled, attribution: "overhead" }, clientId).body).toMatchObject({ setId: null, overhead: true });
  });

  it("keeps a typed supplier, bag weight and transport", () => {
    const { body } = checkFeedPurchase({ ...filled, supplier: "  Breedwell depot ", kgPerBag: "12.5", transport: 3_000 }, clientId);
    expect(body).toMatchObject({ supplier: "Breedwell depot", kgPerBag: 12.5, transportCost: 3_000 });
  });

  it("says what is missing on a blank form", () => {
    const { body, errors } = checkFeedPurchase(emptyFeedPurchase("2026-12-13"), clientId);
    expect(body).toBeUndefined();
    expect(errors).toMatchObject({ feedTypeId: "Choose the feed.", bags: "Enter the number of bags." });
    expect(errors.supplier).toBeUndefined();
  });

  it("asks for the Set or the store", () => {
    expect(checkFeedPurchase({ ...filled, attribution: "" }, clientId).errors).toEqual({ setId: "Choose the Set that will eat it, or the farm store." });
  });
});
