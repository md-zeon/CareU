import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { rule as noRawDesignValues } from "./eslint/no-raw-design-values.mjs";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Spec 0020. Feature files read canonical tokens and shared primitives.
  // Generated components, the token file and primitives stay outside the rule.
  {
    files: [
      "app/[[]locale[]]/**/*.{ts,tsx}",
      "components/storefront/**/*.{ts,tsx}",
      "components/seller/**/*.{ts,tsx}",
      "components/admin/**/*.{ts,tsx}",
    ],
    ignores: ["components/storefront/primitives/**", "components/ui/**"],
    plugins: { careu: { rules: { "no-raw-design-values": noRawDesignValues } } },
    rules: { "careu/no-raw-design-values": "error" },
  },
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
