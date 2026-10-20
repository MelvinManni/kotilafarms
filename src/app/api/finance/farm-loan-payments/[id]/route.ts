// DELETE /api/finance/farm-loan-payments/:id — remove a repayment entered by mistake (owners, with a reason; audited)
import { removeWithReasonSchema } from "@/schemas/farm-loan";
import { requireRole, requireSession } from "@/server/auth";
import { getDb } from "@/server/db";
import { route } from "@/server/http";
import { removeFarmLoanPayment } from "@/server/services/farm-loans/writes";

export const DELETE = route<RouteContext<"/api/finance/farm-loan-payments/[id]">>(async (req, ctx) => {
  const user = requireRole(await requireSession(), ["owner"]);
  const { id } = await ctx.params;
  await removeFarmLoanPayment(getDb(), id, removeWithReasonSchema.parse(await req.json()).reason, user);
  return new Response(null, { status: 204 });
});
