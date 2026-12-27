// Offline review only. No datasource credentials or migration configuration.
import { definePrismaConfig } from "prisma/config";
import { defineConfig, postgres17, postgresDriver, prisma7Schema } from "@prisma/orm-postgres/config";

export default definePrismaConfig({
  orm: defineConfig({
    contract: prisma7Schema("lexical.prisma", {
      requiredCapabilities: [...postgres17, ...postgresDriver],
    }),
    output: "../../generated/lexical-draft",
  }),
});
