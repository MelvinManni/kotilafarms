// The caller's address for limits and the activity log: the last x-forwarded-for hop, which the nearest proxy wrote
type HeaderBag = Headers | Record<string, string | string[] | undefined>;

function readHeader(headers: HeaderBag, name: string): string | undefined {
  if (headers instanceof Headers) return headers.get(name) ?? undefined;
  const value = headers[name];
  return Array.isArray(value) ? value.join(",") : value;
}

// Earlier hops are whatever the caller sent, so they are never trusted
export function clientIp(headers: HeaderBag): string {
  const hops = (readHeader(headers, "x-forwarded-for") ?? "").split(",").map((hop) => hop.trim()).filter(Boolean);
  return hops.at(-1) || readHeader(headers, "x-real-ip")?.trim() || "local";
}
