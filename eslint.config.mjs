import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      "no-console": [
        "warn",
        { allow: ["warn", "error", "info"] },
      ],
    },
  },
  // Test files: disable Next.js and this-alias rules that conflict with test patterns
  {
    name: "test-files-override",
    files: ["**/*.test.js", "**/*.test.mjs", "**/*.test.ts", "**/*.test.tsx"],
    rules: {
      "@next/next/no-assign-module-variable": "off",
      "@typescript-eslint/no-this-alias": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Generated files:
    "public/sw.js",
    "public/swe-worker-*.js",
    "coverage/**",
  ]),
]);

export default eslintConfig;
