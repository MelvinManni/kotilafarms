// GET /api/audit?table=&rowId= — a record's edit history (owners and managers; capital, loans and cash counts owners only)
import * as z from "zod/mini";
import { OWNER_MANAGER } from "@/lib/auth/roles";
import { requireRole, requireSession } from "@/server/auth";
import { getDb } from "@/server/db";
import { route } from "@/server/http";
import { auditTrail } from "@/server/services/audit-trail";

// Partner money is for owners only, here as on its pages
const OWNER_TABLES = new Set(["shareholders", "capital_entries", "loans", "cash_reconciliations", "farm_loans", "farm_loan_payments"]);

const query = z.object({ table: z.string().check(z.regex(/^[a-z_]+$/)), rowId: z.uuid() });

export const GET = route(async (req) => {
  const user = requireRole(await requireSession(), OWNER_MANAGER);
  const { table, rowId } = query.parse(Object.fromEntries(new URL(req.url).searchParams));
  if (OWNER_TABLES.has(table)) requireRole(user, ["owner"]);
  return Response.json(await auditTrail(getDb(), table, rowId));
});
