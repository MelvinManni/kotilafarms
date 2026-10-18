// GET /api/finance/shareholders/:id — one shareholder: register, money in and out, loans, history; PATCH — fix a name or share count in the register, with a reason (owners only; audited)
import * as z from "zod/mini";
import { notFound } from "@/server/errors";
import { shareholderUpdateSchema } from "@/schemas/capital";
import { requireRole, requireSession } from "@/server/auth";
import { getDb } from "@/server/db";
import { farmToday } from "@/server/farm-today";
import { route } from "@/server/http";
import { updateShareholder } from "@/server/services/finance/capital-writes";
import { shareholderDetail } from "@/server/services/finance/shareholder-detail";

export const GET = route<RouteContext<"/api/finance/shareholders/[id]">>(async (_req, ctx) => {
  requireRole(await requireSession(), ["owner"]);
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) throw notFound("That shareholder");
  return Response.json(await shareholderDetail(getDb(), id, farmToday()));
});

export const PATCH = route<RouteContext<"/api/finance/shareholders/[id]">>(async (req, ctx) => {
  const user = requireRole(await requireSession(), ["owner"]);
  const { id } = await ctx.params;
  return Response.json(await updateShareholder(getDb(), id, shareholderUpdateSchema.parse(await req.json()), user));
});
