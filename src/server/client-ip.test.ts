// The caller's address comes from the last proxy hop, never from what the caller wrote first
import { describe, expect, it } from "vitest";
import { clientIp } from "@/server/client-ip";

describe("clientIp", () => {
  it("takes the last x-forwarded-for hop, so a made-up first hop changes nothing", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "1.2.3.4, 41.58.0.9" }))).toBe("41.58.0.9");
    expect(clientIp(new Headers({ "x-forwarded-for": " 41.58.0.9 " }))).toBe("41.58.0.9");
    expect(clientIp({ "x-forwarded-for": "6.6.6.6,41.58.0.9," })).toBe("41.58.0.9");
  });

  it("reads NextAuth's plain header object, including repeated headers", () => {
    expect(clientIp({ "x-forwarded-for": ["9.9.9.9", "41.58.0.7"] })).toBe("41.58.0.7");
  });

  it("falls back to x-real-ip, then to local", () => {
    expect(clientIp(new Headers({ "x-real-ip": "41.58.0.8" }))).toBe("41.58.0.8");
    expect(clientIp({ "x-forwarded-for": " , ", "x-real-ip": "41.58.0.8" })).toBe("41.58.0.8");
    expect(clientIp(new Headers())).toBe("local");
    expect(clientIp({})).toBe("local");
  });
});
