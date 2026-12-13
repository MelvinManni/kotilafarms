// POST /api/mobile/sign-in — public: the phone app signs in with email and password and gets a 30-day token
import { mobileSignInSchema } from "@/schemas/auth";
import { getDb } from "@/server/db";
import { route } from "@/server/http";
import { signInForPhone } from "@/server/mobile-token";

export const POST = route(async (req) => {
  const input = mobileSignInSchema.parse(await req.json());
  // The rate limit counts per email + IP, like the web sign-in
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return Response.json(await signInForPhone(getDb(), input, ip));
});
