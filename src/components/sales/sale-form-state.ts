// New-sale form state, and turning it into the API body (checked with the shared schema)
import { fieldErrors } from "@/schemas/field-errors";
import { saleCreateSchema, type SaleCreateInput } from "@/schemas/sale";
import type { SaleRow } from "@/types/sale";

export type SaleFormState = {
  setId: string;
  date: string;
  buyerId: string;
  newBuyer: { name: string; phone: string };
  birds: number | null;
  pricePerBird: number | null;
  total: number | null;
  paidAtSale: number | null;
  deposit: number | null;
  method: "cash" | "transfer" | "pos";
  note: string;
};

export const NEW_BUYER = "new";

// Field name → first message, from the shared sale schema; blank paid now and deposit are 0
export function checkSale(form: SaleFormState, clientId: string, buyerId: string): { body?: SaleCreateInput; errors: Record<string, string> } {
  const body = {
    clientId,
    setId: form.setId,
    date: form.date,
    buyerId,
    birds: form.birds ?? undefined,
    pricePerBird: form.pricePerBird ?? undefined,
    total: form.total ?? undefined,
    paidAtSale: form.paidAtSale ?? 0,
    deposit: form.deposit ?? 0,
    method: form.method,
    note: form.note.trim() || null,
  };
  const result = saleCreateSchema.safeParse(body);
  return result.success ? { body: result.data, errors: {} } : { errors: fieldErrors(result.error) };
}

// A saved sale as the form holds it
export const saleToForm = (sale: SaleRow): SaleFormState => ({
  setId: sale.set.id, date: sale.date, buyerId: sale.buyer.id, newBuyer: { name: "", phone: "" },
  birds: sale.birds, pricePerBird: sale.pricePerBird, total: sale.total, paidAtSale: sale.paidAtSale, deposit: sale.deposit, method: sale.method, note: sale.note ?? "",
});

const EDITABLE = ["setId", "date", "buyerId", "birds", "pricePerBird", "total", "paidAtSale", "deposit", "method"] as const;

// Only the fields that differ from the saved sale, for PATCH
export function saleChanges(sale: SaleRow, body: SaleCreateInput): Partial<Pick<SaleCreateInput, (typeof EDITABLE)[number]>> {
  const saved = { ...sale, setId: sale.set.id, buyerId: sale.buyer.id };
  const out: Record<string, unknown> = {};
  for (const key of EDITABLE) if (body[key] !== saved[key]) out[key] = body[key];
  return out;
}
