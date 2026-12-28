import js from "@eslint/js";
import next from "@next/eslint-plugin-next";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import ts from "typescript-eslint";

export default defineConfig([
  globalIgnores(["**/.next/**", "generated/**", "migrations/snapshots/**", "ingestion/**", "coverage/**", "services/**", "**/next-env.d.ts"]),
  js.configs.recommended,
  { files: ["apps/web/public/**/*.js"], languageOptions: { globals: globals.browser } },
  {
    files: ["**/*.{ts,tsx}"],
    settings: { next: { rootDir: ["apps/web/", "apps/api/"] } },
    extends: [ts.configs.recommended, next.configs["core-web-vitals"]],
  },
]);
