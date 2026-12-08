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
      // False positive: flags `const module = ...` declarations as module assignment
      "@next/next/no-assign-module-variable": "off",
      // Test files use `const self = this` pattern
      "@typescript-eslint/no-this-alias": "off",
    },
  },
  // Test files: disable react-hooks/rules-of-hooks (test utilities call hooks for testing)
  {
    files: ["**/*.test.{js,mjs,ts,tsx}"],
    rules: {
      "react-hooks/rules-of-hooks": "off",
    },
  },
  // Declaration files: unused params are common in type signatures
  {
    files: ["**/*.d.ts"],
    rules: {
      "@typescript-eslint/no-unused-vars": "off",
      "no-unused-vars": "off",
    },
  },
  // Vue/Pinia code in godseyeview: disable react-hooks/rules-of-hooks (Pinia stores use `use*` naming)
  {
    files: ["src/lib/godseyeview/**/*.{js,mjs,ts,tsx}"],
    rules: {
      "react-hooks/rules-of-hooks": "off",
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
