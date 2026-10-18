// Tooltip and hint messages stay short and plain, with no em dashes
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(process.cwd(), "src");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return path.endsWith(".tsx") ? [path] : [];
  });
}

// message="…" on <Hint>, label="…" on <Tooltip>, tooltip="…" on IconButton, info="…" on fields, figures and panels
const PATTERNS = [/<Hint\b[^>]*?\bmessage=(?:"([^"]*)"|\{`([^`]*)`\})/g, /<Tooltip\b[^>]*?\blabel=(?:"([^"]*)"|\{`([^`]*)`\})/g, /\btooltip=(?:"([^"]*)"|\{`([^`]*)`\})/g, /\binfo=(?:"([^"]*)"|\{`([^`]*)`\})/g];

function messages() {
  return files(ROOT).flatMap((file) => {
    const source = readFileSync(file, "utf8");
    return PATTERNS.flatMap((p) => [...source.matchAll(p)].map((m) => ({ file: file.slice(ROOT.length + 1), text: m[1] ?? m[2] ?? "" })));
  });
}

describe("hint messages", () => {
  const found = messages();

  it("finds the messages it checks", () => {
    expect(found.length).toBeGreaterThan(10);
  });

  it("never use an em dash", () => {
    expect(found.filter((m) => m.text.includes("—"))).toEqual([]);
  });

  it("stay short enough to read at a glance", () => {
    expect(found.filter((m) => m.text.length > 160)).toEqual([]);
  });
});
