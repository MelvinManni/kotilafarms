// NextAuth session and token carry the person's id and role
import type { Role } from "@/types/role";

declare module "next-auth" {
  interface Session {
    user: { id: string; name: string; email: string; role: Role; mustChangePassword?: boolean };
  }
  interface User {
    id: string;
    role: Role;
    mustChangePassword?: boolean;
    // Phone app tokens say "phone"; browser cookies leave it out
    kind?: "phone";
    // When a browser session began, in seconds (iat changes each time the cookie is rewritten)
    signedInAt?: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: Role;
    active?: boolean;
    checkedAt?: number;
    mustChangePassword?: boolean;
    // Phone app tokens say "phone"; browser cookies leave it out
    kind?: "phone";
    // When a browser session began, in seconds (iat changes each time the cookie is rewritten)
    signedInAt?: number;
  }
}
