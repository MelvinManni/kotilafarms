// GET /api/finance/farm-loans — loans the farm took, with schedules and payments; POST — record one (owners only)
import { farmLoanCreateSchema } from "@/schemas/farm-loan";
import { requireRole, requireSession } from "@/server/auth";
import { getDb } from "@/server/db";
import { farmToday } from "@/server/farm-today";
import { route } from "@/server/http";
import { farmLoansFor } from "@/server/services/farm-loans/list";
import { addFarmLoan } from "@/server/services/farm-loans/writes";

export const GET = route(async () => {
  requireRole(await requireSession(), ["owner"]);
  return Response.json(await farmLoansFor(getDb(), farmToday()));
});

export const POST = route(async (req) => {
  const user = requireRole(await requireSession(), ["owner"]);
  return Response.json(await addFarmLoan(getDb(), farmLoanCreateSchema.parse(await req.json()), user, farmToday()), { status: 201 });
});
