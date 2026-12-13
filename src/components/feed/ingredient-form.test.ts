// The ingredient form needs what, how much, the cost and the Set; where it came from is optional
import { describe, expect, it } from "vitest";
import { checkIngredient, costEachLabel, emptyIngredient } from "@/components/feed/ingredient-form";

const clientId = crypto.randomUUID();
const setId = crypto.randomUUID();
const filled = { ...emptyIngredient("2026-12-13"), ingredient: "Maize", amounts: { quantity: 50, unitPrice: 600, total: 30_000 }, setId };

describe("checkIngredient", () => {
  it("saves with no supplier", () => {
    const { body, errors } = checkIngredient(filled, clientId);
    expect(errors).toEqual({});
    expect(body).toMatchObject({ clientId, setId, ingredient: "Maize", unit: "kg", quantity: 50, unitCost: 600, total: 30_000, supplier: null });
  });

  it("keeps a typed supplier, trimmed", () => {
    expect(checkIngredient({ ...filled, supplier: " Ogige market " }, clientId).body?.supplier).toBe("Ogige market");
  });

  it("still needs the ingredient and the Set", () => {
    const { errors } = checkIngredient({ ...filled, ingredient: "", setId: "" }, clientId);
    expect(errors).toMatchObject({ ingredient: "Name the ingredient.", setId: "Choose the Set it feeds." });
  });
});

describe("costEachLabel", () => {
  it("names one unit", () => {
    expect(costEachLabel("kg")).toBe("Cost per kg");
    expect(costEachLabel("litres")).toBe("Cost per litre");
    expect(costEachLabel("bags")).toBe("Cost per bag");
    expect(costEachLabel("pieces")).toBe("Cost per piece");
  });
});
