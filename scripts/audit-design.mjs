#!/usr/bin/env node
// Design-system audit: counts places where source files break the style guide's code rules.
// Zero dependencies. Regex-based, so treat results as a measurement, not a proof.
//
// Usage:
//   node audit_design.mjs <dir|file> [...more] [--exclude <path>]... [--exclude-file <list>] [--json] [--strict] [--examples N]
//
//   --exclude   Skip a file or folder (repeatable). Always exclude the token stylesheet.
//   --exclude-file  Skip every path listed in a file, one per line (# starts a comment line).
//   --json      Print machine-readable results (for before/after comparisons).
//   --strict    Exit with code 1 when any error-level finding exists (for CI).
//   --examples  How many file:line examples to print per rule (default 5).

import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const roots = [];
const excludes = [];
let json = false;
let strict = false;
let examples = 5;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--exclude') excludes.push(path.resolve(args[++i]));
  else if (a === '--exclude-file') {
    const list = fs.readFileSync(args[++i], 'utf8').split('\n').map((l) => l.trim());
    for (const p of list) if (p && !p.startsWith('#')) excludes.push(path.resolve(p));
  }
  else if (a === '--json') json = true;
  else if (a === '--strict') strict = true;
  else if (a === '--examples') examples = Number(args[++i]);
  else if (a === '-h' || a === '--help') {
    console.log(fs.readFileSync(new URL(import.meta.url)).toString().split('\n').slice(1, 13).join('\n'));
    process.exit(0);
  } else roots.push(path.resolve(a));
}
if (roots.length === 0) {
  console.error('Give at least one folder or file to scan. Try --help.');
  process.exit(2);
}

const SKIP_DIRS = new Set([
  'node_modules', '.git', '.next', '.turbo', 'dist', 'build', 'out', 'coverage', '.vercel',
  '.svelte-kit', '.nuxt', '.output', 'storybook-static',
]);
const EXTS = new Set(['.tsx', '.jsx', '.ts', '.js', '.mjs', '.vue', '.svelte', '.astro', '.html', '.mdx', '.css']);
const TEST_FILE = /\.(test|spec)\.[a-z]+$/;

const PALETTE =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';
const COLOR_UTIL =
  'bg|text|border|border-[trblxyse]|ring|ring-offset|fill|stroke|from|via|to|outline|divide|placeholder|accent|caret|decoration|shadow';

// Bracket values the guide allows: calc(), viewport units and grid templates.
const ALLOWED_BRACKET = /calc\(|\d(?:d|s|l)?v[hw]\b|minmax\(|repeat\(|\dfr\b/;

const RULES = [
  {
    id: 'raw-color',
    level: 'error',
    why: 'Raw colour value in a component. Use a semantic token (guide §3.1).',
    css: false,
    test: (line) =>
      /(?<![\w&/-])#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b(?!-)/.test(line) ||
      /\b(?:rgba?|hsla?|oklch|oklab)\(/.test(line),
  },
  {
    id: 'palette-class',
    level: 'error',
    why: 'Raw Tailwind palette class. Use a semantic token (guide §3.1).',
    test: (line) => new RegExp(`(?<![\\w-])(?:${COLOR_UTIL})-(?:${PALETTE})-(?:50|[1-9]00|950)\\b`).test(line),
  },
  {
    id: 'bracket-value',
    level: 'error',
    why: 'Arbitrary bracket value. Use the scale or add a token; brackets are only for calc(), viewport units and grid templates (guide §15).',
    test: (line) => {
      for (const m of line.matchAll(/(?<![\w[-])(-?[a-z][a-z0-9-]*)-\[([^\]\s]+)\](?!:)/g)) {
        const [, util, inner] = m;
        if (/^(?:data|aria|supports|has|group|peer|in|not|nth|min|max|has-data|has-aria|group-data|group-aria|group-has|group-has-data|peer-data|peer-has|in-data|not-data|not-has)$/.test(util)) continue;
        if (/^grid-(?:cols|rows)$|^grid-template/.test(util)) continue;
        if (ALLOWED_BRACKET.test(inner)) continue;
        return true;
      }
      return false;
    },
  },
  {
    id: 'inline-style',
    level: 'error',
    why: 'Inline style. Only allowed to pass a runtime value as a CSS variable (guide §15).',
    css: false,
    test: (line) => {
      const m = line.match(/\bstyle=\{\{\s*([^}]*)/);
      if (m) return !/^\s*\[?['"`]--/.test(m[1]);
      return /\bstyle="(?!\s*--)[^"]+"/.test(line);
    },
  },
  {
    id: 'weight-600',
    level: 'error',
    why: 'Weight 600. Use 400, 500 or 700 only (guide §3.2).',
    test: (line) => /\bfont-semibold\b|font-weight:\s*600\b|fontWeight:\s*['"]?600\b/.test(line),
  },
  {
    id: 'transition-all',
    level: 'error',
    why: 'transition: all. List the properties you animate (guide §10).',
    test: (line) => /\btransition-all\b|transition:\s*all\b/.test(line),
  },
  {
    id: 'ungated-loop',
    level: 'error',
    why: 'Decorative loop without motion-safe:, or a bounce. Gate it (guide §10, reduced motion).',
    test: (line) =>
      (/(?<![\w:-])animate-(?:pulse|ping)\b/.test(line) && !/motion-reduce:animate-none/.test(line)) ||
      /\banimate-bounce\b/.test(line),
  },
  {
    id: 'ease-in',
    level: 'warn',
    why: 'ease-in delays the first frame. Use a named ease-out curve (guide §3.7).',
    test: (line) => /(?<![\w-])ease-in(?![\w-])|ease:\s*['"]easeIn['"]/.test(line),
  },
  {
    id: 'plain-hover',
    level: 'warn',
    why: 'Plain hover: sticks on touch screens. Use hover-fine: for hover fills (guide §10).',
    css: false,
    test: (line) => /(?<![\w-])hover:(?:bg|text|border|shadow|opacity|ring|fill)-/.test(line),
  },
  {
    id: 'focus-not-visible',
    level: 'warn',
    why: 'focus: shows a ring on mouse click too. Use focus-visible: (guide §12).',
    css: false,
    test: (line) => /(?<![\w-])focus:(?:ring|outline|border)/.test(line),
  },
  {
    id: 'h-screen',
    level: 'warn',
    why: 'vh-based height breaks on mobile browser chrome. Use svh/dvh (guide §5.3).',
    css: false,
    test: (line) => /(?<![\w-])(?:min-|max-)?h-screen\b/.test(line),
  },
  {
    id: 'layout-animation',
    level: 'warn',
    why: 'Layout animation (layoutId / layout prop). Animate opacity and transform only; the one exception is a flow panel height (guide §9.3, §10).',
    css: false,
    test: (line) => /\blayoutId=|<motion\.\w+[^>]*\slayout(?=[\s/>=])/.test(line),
  },
  {
    id: 'scale-zero-enter',
    level: 'warn',
    why: 'Enter starts from scale 0 (zoom-in with no value, or initial scale: 0). Start at 0.95 with opacity (guide §10).',
    css: false,
    test: (line) =>
      /(?<![\w-])zoom-in(?:-0)?(?![\w.-])/.test(line) || /initial=\{\{[^}]*\bscale:\s*0(?![.\d])/.test(line),
  },
  {
    id: 'spring-bounce',
    level: 'warn',
    why: 'Bouncy spring. Springs use bounce: 0 (guide §10).',
    css: false,
    test: (line) => /\bbounce:\s*(?:0?\.\d*[1-9]|[1-9])/.test(line),
  },
  {
    id: 'intl-compact',
    level: 'warn',
    why: 'Intl compact notation differs between server and browser and breaks hydration. Use a deterministic formatter (guide §8.4, §15).',
    css: false,
    test: (line) => /notation:\s*['"]compact['"]/.test(line),
  },
  {
    id: 'pie-chart',
    level: 'info',
    why: 'Pie/donut chart. Prefer bars; a donut is allowed only in Story reports for 2–3 parts (guide §8.6).',
    css: false,
    test: (line) => /<(?:Pie|PieChart|Doughnut|DonutChart)\b/.test(line),
  },
  {
    id: 'history-back',
    level: 'warn',
    why: 'history.back() / router.back(). Back links go to a fixed parent; flow Back is the in-modal button (guide §9.3, §15).',
    css: false,
    test: (line) => /\b(?:router|history|window\.history)\.back\(\)/.test(line),
  },
  {
    id: 'secret-in-url',
    level: 'warn',
    why: 'Personal data in a URL param (phone, email, one-time code). Carry it in session storage (guide §9.1, §15).',
    css: false,
    test: (line) =>
      /[?&](?:phone|email|otp|otpCode|verificationCode)=/.test(line) ||
      /\.set\(\s*['"](?:phone|email|otp|otpCode|verificationCode)['"]/.test(line),
  },
  {
    id: 'disabled-opacity',
    level: 'warn',
    why: 'Disabled shown by fading. Disabled is a grey surface swap (guide §6.1, §11).',
    css: false,
    test: (line) => /\bdisabled:opacity-\d+/.test(line),
  },
  {
    id: 'hover-only-reveal',
    level: 'warn',
    why: 'Revealed on hover but not on keyboard focus. Add group-focus-within: / focus-visible: (guide §9.5, §12).',
    css: false,
    test: (line) =>
      /group-hover(?:\/[\w-]+)?:(?:opacity-100|visible|flex|block)\b/.test(line) &&
      !/group-focus-within|group-has-\[:focus-visible\]|focus-visible:|focus-within:/.test(line),
  },
  {
    id: 'loading-text',
    level: 'warn',
    why: 'Bare "Loading…" text. Use a skeleton in the real layout; a caption is only for a spinner in a role="status" region (guide §9.3, §11).',
    css: false,
    test: (line) => />\s*Loading(?:\.\.\.|…)?\s*<|['"`]Loading(?:\.\.\.|…)?['"`]/.test(line),
  },
  {
    id: 'uppercase',
    level: 'info',
    why: 'Uppercase text. Allowed only for Showcase micro-labels; banned in Console (guide §3.2).',
    css: false,
    test: (line) => /(?<![\w-])uppercase\b/.test(line),
  },
  {
    id: 'copy-ellipsis',
    level: 'warn',
    why: 'Three dots in UI text. Use the real ellipsis … (guide §3.2, §13).',
    css: false,
    test: (line) => /[A-Za-z]\.\.\.(?=['"`<])/.test(line),
  },
  {
    id: 'copy-tone',
    level: 'warn',
    why: '"successfully", "Failed to…" or "!" in UI text. See voice rules (guide §13).',
    css: false,
    test: (line) =>
      /\bsuccessfully\b/i.test(line) ||
      /['"`>]\s*Failed to\b/.test(line) ||
      /[a-z]!\s*(?=['"`]\s*[,)}\]]|<\/)/.test(line),
  },
];

function walk(p, out) {
  if (excludes.some((e) => p === e || p.startsWith(e + path.sep))) return;
  let st;
  try {
    st = fs.statSync(p);
  } catch {
    return;
  }
  if (st.isDirectory()) {
    if (SKIP_DIRS.has(path.basename(p))) return;
    for (const name of fs.readdirSync(p)) walk(path.join(p, name), out);
  } else if (EXTS.has(path.extname(p)) && !TEST_FILE.test(p) && !p.endsWith('.d.ts')) {
    out.push(p);
  }
}

const files = [];
for (const r of roots) walk(r, files);

const results = Object.fromEntries(RULES.map((r) => [r.id, { ...r, count: 0, files: new Set(), hits: [] }]));
const cssFiles = [];

for (const file of files) {
  const isCss = file.endsWith('.css');
  if (isCss) cssFiles.push(file);
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  let inBlockComment = false;
  lines.forEach((raw, i) => {
    let line = raw;
    if (inBlockComment) {
      const end = line.indexOf('*/');
      if (end === -1) return;
      line = line.slice(end + 2);
      inBlockComment = false;
    }
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('{/*')) return;
    if (trimmed.startsWith('/*')) {
      if (!trimmed.includes('*/')) inBlockComment = true;
      return;
    }
    if (/^\s*import\s/.test(line)) return;
    for (const rule of RULES) {
      if (isCss && rule.css === false) continue;
      if (rule.test(line)) {
        const r = results[rule.id];
        r.count++;
        r.files.add(file);
        if (r.hits.length < 200) r.hits.push({ file, line: i + 1, text: trimmed.slice(0, 140) });
      }
    }
  });
}

const rel = (f) => path.relative(process.cwd(), f) || f;
const summary = RULES.map((r) => ({
  rule: r.id,
  level: r.level,
  count: results[r.id].count,
  files: results[r.id].files.size,
  why: r.why,
}));
const errors = summary.filter((s) => s.level === 'error').reduce((n, s) => n + s.count, 0);
const warnings = summary.filter((s) => s.level === 'warn').reduce((n, s) => n + s.count, 0);

if (json) {
  console.log(
    JSON.stringify(
      {
        scanned: files.length,
        errors,
        warnings,
        extraCssFiles: cssFiles.map(rel),
        rules: summary.map((s) => ({
          ...s,
          examples: results[s.rule].hits.slice(0, examples).map((h) => `${rel(h.file)}:${h.line}`),
        })),
      },
      null,
      2,
    ),
  );
} else {
  console.log(`Scanned ${files.length} files. Errors: ${errors}. Warnings: ${warnings}.\n`);
  console.log('| Rule | Level | Count | Files |');
  console.log('|---|---|---|---|');
  for (const s of summary) console.log(`| ${s.rule} | ${s.level} | ${s.count} | ${s.files} |`);
  if (cssFiles.length) {
    console.log(
      `\nStylesheets found outside the excluded token file (${cssFiles.length}). The guide allows one token file plus third-party CSS:`,
    );
    for (const f of cssFiles.slice(0, 10)) console.log(`  ${rel(f)}`);
  }
  for (const s of summary) {
    if (!s.count) continue;
    console.log(`\n${s.rule} (${s.level}) — ${s.why}`);
    for (const h of results[s.rule].hits.slice(0, examples)) console.log(`  ${rel(h.file)}:${h.line}  ${h.text}`);
  }
}

process.exit(strict && errors > 0 ? 1 : 0);
