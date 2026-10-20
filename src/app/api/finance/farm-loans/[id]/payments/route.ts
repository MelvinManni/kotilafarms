// POST /api/finance/farm-loans/:id/payments — record a repayment (owners only; never more than is left)
import { farmLoanPaymentCreateSchema } from "@/schemas/farm-loan";
import { requireRole, requireSession } from "@/server/auth";
import { getDb } from "@/server/db";
import { farmToday } from "@/server/farm-today";
import { route } from "@/server/http";
import { addFarmLoanPayment } from "@/server/services/farm-loans/writes";

export const POST = route<RouteContext<"/api/finance/farm-loans/[id]/payments">>(async (req, ctx) => {
  const user = requireRole(await requireSession(), ["owner"]);
  const { id } = await ctx.params;
  return Response.json(await addFarmLoanPayment(getDb(), id, farmLoanPaymentCreateSchema.parse(await req.json()), user, farmToday()), { status: 201 });
});
