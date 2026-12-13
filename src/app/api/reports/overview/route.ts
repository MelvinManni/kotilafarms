// GET /api/reports/overview — how the farm is doing right now (everyone; no money for recorders)
import { EVERYONE } from "@/lib/auth/roles";
import { requireRole, requireSession } from "@/server/auth";
import { getDb } from "@/server/db";
import { farmToday } from "@/server/farm-today";
import { route } from "@/server/http";
import { overviewFor } from "@/server/services/reports/overview";

export const GET = route(async () => {
  const user = requireRole(await requireSession(), EVERYONE);
  return Response.json(await overviewFor(getDb(), user.role, farmToday()));
});
