// Field names and values in the edit history, in the farm's words
import { tagLabel } from "@/constants/observation-tags";
import { count } from "@/utils/format/count";
import { naira } from "@/utils/format/naira";
import { shortDate } from "@/utils/format/dates";

const FIELDS: Record<string, string> = {
  deaths: "deaths",
  deathCause: "cause",
  feedQty: "feed used",
  feedUnit: "feed unit",
  feedTypeId: "feed type",
  waterLevel: "water",
  waterLitres: "water (litres)",
  tempC: "temperature",
  tags: "seen in the pen",
  note: "note",
  role: "role",
  active: "access",
  status: "stage",
  number: "Set number",
  closedOn: "closing day",
  deletedAt: "removed",
  amount: "amount",
  total: "total",
  birds: "birds",
  pricePerBird: "price per bird",
  paidAtSale: "paid at the sale",
  deposit: "deposit",
  description: "what for",
  date: "date",
  name: "name",
  shares: "shares",
  removedAt: "register",
  givenOn: "day given",
  dueAgeDays: "due day",
  repaidOn: "repaid day",
  categoryId: "category",
  setId: "Set",
  buyerId: "buyer",
  overhead: "overhead",
  password: "password",
  points: "points",
  brand: "brand",
  kind: "stage",
  kgPerBag: "bag size",
  isCapitalEligible: "capital item",
  nextNumber: "the next number",
};

// Money fields show as naira
const MONEY = new Set(["amount", "total", "pricePerBird", "paidAtSale", "deposit", "cost", "pricePerBag", "transportCost", "unitCost", "countedCash", "bankBalance"]);

export const auditFieldLabel = (field: string) => FIELDS[field] ?? field;

export function auditValue(field: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "nothing";
  if (field === "tags" && Array.isArray(value)) return value.length ? value.map(tagLabel).join(", ") : "nothing";
  if (field === "active") return value ? "active" : "deactivated";
  if (field === "tempC") return `${value}°C`;
  if (field === "removedAt") return value ? "removed" : "on the register";
  if (MONEY.has(field) && typeof value === "number") return naira(value);
  if (field === "kgPerBag" && typeof value === "number") return `${value} kg`;
  if (typeof value === "number" && Number.isInteger(value) && Math.abs(value) >= 1000) return count(value);
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return shortDate(value);
  if (typeof value === "boolean") return value ? "yes" : "no";
  // Lists of rows (the breed curve) and other shapes: say how many, never "[object Object]"
  if (Array.isArray(value)) return value.every((v) => typeof v !== "object") ? value.join(", ") : `${value.length} ${value.length === 1 ? "row" : "rows"}`;
  if (typeof value === "object") return "details";
  return String(value);
}
