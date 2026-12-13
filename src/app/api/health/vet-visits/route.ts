// GET /api/health/vet-visits?setId= — vet visits, newest first; POST — record one (owners and managers)
import * as z from "zod/mini";
import { OWNER_MANAGER } from "@/lib/auth/roles";
import { vetVisitCreateSchema } from "@/schemas/vet-visit";
import { requireRole, requireSession } from "@/server/auth";
import { getDb } from "@/server/db";
import { farmToday } from "@/server/farm-today";
import { route } from "@/server/http";
import { createVetVisit, listVetVisits } from "@/server/services/health/vet-visits";

const filters = z.object({ setId: z.optional(z.uuid()) });

export const GET = route(async (req) => {
  requireRole(await requireSession(), OWNER_MANAGER);
  const { setId } = filters.parse(Object.fromEntries(new URL(req.url).searchParams));
  return Response.json(await listVetVisits(getDb(), setId));
});

export const POST = route(async (req) => {
  const user = requireRole(await requireSession(), OWNER_MANAGER);
  const { visit, created } = await createVetVisit(getDb(), vetVisitCreateSchema.parse(await req.json()), user, farmToday());
  return Response.json({ id: visit.id }, { status: created ? 201 : 200 });
});
