// Only the important fields are required: each form's shortest payload saves, and the truly required ones still say what's missing
import { describe, expect, it } from "vitest";
import type * as z from "zod/mini";
import { expenseFormSchema } from "@/components/expenses/expense-form-schema";
import { expenseCreateSchema, expenseEditSchema } from "@/schemas/expense";
import { feedPurchaseCreateSchema, ingredientPurchaseCreateSchema } from "@/schemas/feed";
import { fieldErrors } from "@/schemas/field-errors";
import { healthRecordCreateSchema } from "@/schemas/health";
import { saleCreateSchema, saleEditSchema } from "@/schemas/sale";
import { setCreateSchema } from "@/schemas/set";
import { vetVisitCreateSchema, vetVisitRemoveSchema } from "@/schemas/vet-visit";

const id = () => crypto.randomUUID();
const day = "2026-12-13";

// Field name → first message, or an empty object when it saves
function errorsOf(result: { success: true } | { success: false; error: z.core.$ZodError }) {
  return result.success ? {} : fieldErrors(result.error);
}

describe("other expense", () => {
  const minimal = { clientId: id(), date: day, categoryId: id(), amount: 12_000, setId: id(), overhead: false };

  it("saves with no description", () => {
    const result = expenseCreateSchema.safeParse(minimal);
    expect(result.success).toBe(true);
    expect(result.data?.description).toBeUndefined();
    expect(expenseCreateSchema.safeParse({ ...minimal, description: "   " }).data?.description).toBe("");
    expect(expenseCreateSchema.safeParse({ ...minimal, description: null }).success).toBe(true);
  });

  it("still needs the amount, category, Set or overhead, and date", () => {
    expect(errorsOf(expenseCreateSchema.safeParse({ ...minimal, amount: undefined }))).toEqual({ amount: "Enter the amount." });
    expect(errorsOf(expenseCreateSchema.safeParse({ ...minimal, categoryId: undefined }))).toEqual({ categoryId: "Choose a category." });
    expect(errorsOf(expenseCreateSchema.safeParse({ ...minimal, setId: null }))).toEqual({ setId: "Choose a Set or farm overhead before saving." });
    expect(errorsOf(expenseCreateSchema.safeParse({ ...minimal, date: undefined }))).toEqual({ date: "Choose a date." });
  });

  it("lets an edit clear the description", () => {
    expect(expenseEditSchema.safeParse({ baseVersion: 1, description: "" }).success).toBe(true);
  });

  it("lets the form leave the description blank", () => {
    const form = { amount: 12_000, categoryId: id(), description: "", attribution: ["overhead"], date: day, capitalItem: false, receiptKey: null, reason: "" };
    expect(expenseFormSchema.safeParse(form).success).toBe(true);
  });
});

describe("feed purchase", () => {
  const minimal = { clientId: id(), date: day, feedTypeId: id(), bags: 4, pricePerBag: 24_800, total: 99_200, setId: null, overhead: true };

  it("saves with no supplier, weight per bag or transport", () => {
    const result = feedPurchaseCreateSchema.safeParse(minimal);
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ transportCost: 0 });
    expect(result.data?.supplier).toBeUndefined();
    expect(result.data?.kgPerBag).toBeUndefined();
    expect(feedPurchaseCreateSchema.safeParse({ ...minimal, supplier: "" }).success).toBe(true);
  });

  it("still needs the feed, bags, a Set or the store, and a sensible weight when one is given", () => {
    expect(errorsOf(feedPurchaseCreateSchema.safeParse({ ...minimal, feedTypeId: undefined }))).toEqual({ feedTypeId: "Choose the feed." });
    expect(errorsOf(feedPurchaseCreateSchema.safeParse({ ...minimal, bags: undefined }))).toEqual({ bags: "Enter the number of bags." });
    expect(errorsOf(feedPurchaseCreateSchema.safeParse({ ...minimal, overhead: false }))).toEqual({ setId: "Choose the Set that will eat it, or the farm store." });
    expect(errorsOf(feedPurchaseCreateSchema.safeParse({ ...minimal, kgPerBag: 0 }))).toEqual({ kgPerBag: "Enter the weight per bag." });
  });
});

describe("ingredients", () => {
  const minimal = { clientId: id(), date: day, setId: id(), ingredient: "Maize", quantity: 50, unit: "kg", unitCost: 600, total: 30_000 };

  it("saves with no supplier", () => {
    expect(ingredientPurchaseCreateSchema.safeParse(minimal).success).toBe(true);
  });

  it("still needs the ingredient, unit and Set", () => {
    expect(errorsOf(ingredientPurchaseCreateSchema.safeParse({ ...minimal, ingredient: "" }))).toEqual({ ingredient: "Name the ingredient." });
    expect(errorsOf(ingredientPurchaseCreateSchema.safeParse({ ...minimal, unit: undefined }))).toEqual({ unit: "Choose the unit." });
    expect(errorsOf(ingredientPurchaseCreateSchema.safeParse({ ...minimal, setId: undefined }))).toEqual({ setId: "Choose the Set it feeds." });
  });
});

describe("medicine or vaccine", () => {
  const minimal = { clientId: id(), setId: id(), date: day, item: "Glucose" };

  it("saves with no dose, cost or reason", () => {
    expect(healthRecordCreateSchema.safeParse(minimal).success).toBe(true);
    expect(healthRecordCreateSchema.safeParse({ ...minimal, reason: "" }).success).toBe(true);
    expect(healthRecordCreateSchema.safeParse({ ...minimal, reason: null }).success).toBe(true);
  });

  it("still needs the Set and what was given", () => {
    expect(errorsOf(healthRecordCreateSchema.safeParse({ ...minimal, item: "" }))).toEqual({ item: "What was given?" });
    expect(errorsOf(healthRecordCreateSchema.safeParse({ ...minimal, setId: undefined }))).toEqual({ setId: "Choose the Set." });
  });
});

describe("vet visit", () => {
  const minimal = { clientId: id(), setId: id(), date: day, vetName: "Dr Okafor" };

  it("saves with only the Set or the farm, date and vet's name", () => {
    expect(vetVisitCreateSchema.safeParse(minimal).data).toMatchObject({ overhead: false, vetName: "Dr Okafor" });
    expect(vetVisitCreateSchema.safeParse({ clientId: id(), overhead: true, date: day, vetName: "Dr Okafor" }).success).toBe(true);
    expect(vetVisitCreateSchema.safeParse({ ...minimal, reason: null, findings: "", cost: 15_000 }).success).toBe(true);
  });

  it("needs the vet's name and exactly one of a Set or the farm", () => {
    expect(errorsOf(vetVisitCreateSchema.safeParse({ ...minimal, vetName: " " }))).toEqual({ vetName: "Who was the vet?" });
    expect(errorsOf(vetVisitCreateSchema.safeParse({ ...minimal, setId: null }))).toEqual({ setId: "Choose the Set they came for, or the whole farm." });
    expect(errorsOf(vetVisitCreateSchema.safeParse({ ...minimal, overhead: true }))).toEqual({ setId: "Choose the Set they came for, or the whole farm." });
    expect(errorsOf(vetVisitCreateSchema.safeParse({ ...minimal, cost: 99.5 }))).toEqual({ cost: "Whole naira only." });
  });

  it("needs a reason to remove one", () => {
    expect(errorsOf(vetVisitRemoveSchema.safeParse({ reason: "" }))).toEqual({ reason: "Say why it's being removed." });
    expect(vetVisitRemoveSchema.safeParse({ reason: "Entered twice" }).success).toBe(true);
  });
});

describe("new sale", () => {
  const minimal = { clientId: id(), setId: id(), date: day, buyerId: id(), birds: 120, pricePerBird: 7_500, total: 900_000 };

  it("saves with nothing paid now, in cash, when those are left out", () => {
    expect(saleCreateSchema.safeParse(minimal).data).toMatchObject({ paidAtSale: 0, deposit: 0, method: "cash" });
  });

  it("still needs the buyer and the birds", () => {
    expect(errorsOf(saleCreateSchema.safeParse({ ...minimal, buyerId: undefined }))).toEqual({ buyerId: "Choose the buyer." });
    expect(errorsOf(saleCreateSchema.safeParse({ ...minimal, birds: undefined }))).toEqual({ birds: "How many birds?" });
  });

  it("leaves paid now, deposit and method alone on an edit that doesn't send them", () => {
    const edit = saleEditSchema.parse({ baseVersion: 1, note: "Collected Friday" });
    expect(edit).not.toHaveProperty("paidAtSale");
    expect(edit).not.toHaveProperty("deposit");
    expect(edit).not.toHaveProperty("method");
  });
});

describe("start a Set", () => {
  const minimal = { clientId: id(), startDate: day, intake: 500 };

  it("saves with no pen, supplier or price per day-old", () => {
    expect(setCreateSchema.safeParse(minimal).success).toBe(true);
    expect(setCreateSchema.safeParse({ ...minimal, pen: "", dayOldSupplier: null, dayOldUnitCost: null }).success).toBe(true);
  });

  it("still needs the day-olds and the arrival date", () => {
    expect(errorsOf(setCreateSchema.safeParse({ ...minimal, intake: undefined }))).toEqual({ intake: "How many day-olds arrived?" });
    expect(errorsOf(setCreateSchema.safeParse({ ...minimal, startDate: undefined }))).toEqual({ startDate: "Choose a date." });
  });
});
