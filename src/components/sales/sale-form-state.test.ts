// A new sale saves with nothing paid yet (blank is 0, cash) and keeps a note when one is typed
import { describe, expect, it } from "vitest";
import { checkSale, type SaleFormState } from "@/components/sales/sale-form-state";

const clientId = crypto.randomUUID();
const buyerId = crypto.randomUUID();
const form: SaleFormState = {
  setId: crypto.randomUUID(), date: "2026-12-13", buyerId, newBuyer: { name: "", phone: "" },
  birds: 10, pricePerBird: 6_500, total: 65_000, paidAtSale: null, deposit: null, method: "cash", note: "",
};

describe("checkSale", () => {
  it("treats blank paid now and deposit as 0 and a blank note as none", () => {
    const { body, errors } = checkSale(form, clientId, buyerId);
    expect(errors).toEqual({});
    expect(body).toMatchObject({ paidAtSale: 0, deposit: 0, method: "cash", note: null });
  });

  it("keeps a typed note, trimmed", () => {
    expect(checkSale({ ...form, note: "  Picks up the rest on Friday " }, clientId, buyerId).body?.note).toBe("Picks up the rest on Friday");
  });

  it("refuses more paid than the sale total", () => {
    expect(checkSale({ ...form, paidAtSale: 50_000, deposit: 20_000 }, clientId, buyerId).errors).toEqual({ paidAtSale: "More is paid than the sale total." });
  });
});
