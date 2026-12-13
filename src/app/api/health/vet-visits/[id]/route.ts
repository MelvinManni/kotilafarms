// DELETE /api/health/vet-visits/:id — remove a vet visit and its expense (owners, with a reason; audited)
import * as z from "zod/mini";
import { vetVisitRemoveSchema } from "@/schemas/vet-visit";
import { requireRole, requireSession } from "@/server/auth";
import { getDb } from "@/server/db";
import { route } from "@/server/http";
import { removeVetVisit } from "@/server/services/health/vet-visits";

// A link that isn't a vet visit id is refused (422) before the database sees it
const visitId = z.uuid("That isn't a vet visit.");

export const DELETE = route<RouteContext<"/api/health/vet-visits/[id]">>(async (req, ctx) => {
  const user = requireRole(await requireSession(), ["owner"]);
  const id = visitId.parse((await ctx.params).id);
  await removeVetVisit(getDb(), id, vetVisitRemoveSchema.parse(await req.json()).reason, user);
  return new Response(null, { status: 204 });
});
