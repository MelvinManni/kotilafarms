// POST /api/mobile/sign-in — public: the phone app signs in with email and password and gets a 30-day token
import { mobileSignInSchema } from "@/schemas/auth";
import { clientIp } from "@/server/client-ip";
import { getDb } from "@/server/db";
import { route } from "@/server/http";
import { signInForPhone } from "@/server/services/sign-in-attempt";

export const POST = route(async (req) => {
  const input = mobileSignInSchema.parse(await req.json());
  return Response.json(await signInForPhone(getDb(), input, clientIp(req.headers)));
});
