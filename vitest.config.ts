import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    unstubEnvs: true,
    reporters: ["verbose"],
  },
  resolve: {
    alias: {
      "@/lib": fileURLToPath(new URL("./lib", import.meta.url)),
      "@": fileURLToPath(new URL("./apps/api/", import.meta.url)),
    },
  },
});
