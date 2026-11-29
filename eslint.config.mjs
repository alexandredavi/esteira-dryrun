import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import esteiraDs from "./eslint-rules/esteira-ds.mjs";
import esteiraArch from "./eslint-rules/esteira-arch.mjs";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  esteiraDs,
  ...esteiraArch,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
