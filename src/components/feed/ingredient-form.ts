// Ingredient form: its values, a blank form, and the API body checked with the shared schema
import { ingredientPurchaseCreateSchema, type INGREDIENT_UNITS } from "@/schemas/feed";
import { checkForm } from "@/schemas/field-errors";
import type { LinkedAmountsValue } from "@/utils/linked-amounts/solve-linked-amounts";

export type IngredientUnit = (typeof INGREDIENT_UNITS)[number];

export type IngredientValues = { ingredient: string; unit: IngredientUnit; amounts: LinkedAmountsValue; supplier: string; date: string; setId: string };

export const emptyIngredient = (date: string): IngredientValues => ({ ingredient: "", unit: "kg", amounts: { quantity: null, unitPrice: null, total: null }, supplier: "", date, setId: "" });

// "Cost per kg", "Cost per litre", "Cost per bag"
export const costEachLabel = (unit: IngredientUnit) => `Cost per ${unit === "litres" ? "litre" : unit.replace(/s$/, "")}`;

export const checkIngredient = (v: IngredientValues, clientId: string) =>
  checkForm(ingredientPurchaseCreateSchema, {
    clientId, date: v.date, setId: v.setId, ingredient: v.ingredient, unit: v.unit,
    quantity: v.amounts.quantity ?? undefined, unitCost: v.amounts.unitPrice ?? undefined, total: v.amounts.total ?? undefined, supplier: v.supplier.trim() || null,
  });
