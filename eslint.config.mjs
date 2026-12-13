// ESLint flat config: Next.js core web vitals + TypeScript rules
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Leaving out fields with `const { a, ...rest } = x` is fine
  { rules: { "@typescript-eslint/no-unused-vars": ["warn", { ignoreRestSiblings: true }] } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    // Bundled db scripts for the image (pnpm build:db-scripts)
    "dist/**",
    "build/**",
    "next-env.d.ts",
    // Reference-only design files, ported into src in P0.5
    "design/**",
    // Playwright output (traces hold bundled JS)
    "test-results/**",
    "playwright-report/**",
  ]),
]);

export default eslintConfig;
