import "dotenv/config";
import { definePrismaConfig } from "prisma/config";
import { defineConfig, postgres17, postgresDriver, prisma7Schema } from "@prisma/orm-postgres/config";
import { databaseUrl } from "./apps/api/database/connection";

export default definePrismaConfig({
  orm: defineConfig({
    contract: prisma7Schema("services/db/prisma/schema.prisma", {
      requiredCapabilities: [...postgres17, ...postgresDriver],
    }),
    output: "generated/prisma8",
    // Contract generation during image builds needs no database or secrets.
    db: process.env.DATABASE_URL || process.env.DATABASE_USERNAME || process.env.DATABASE_PASSWORD
      ? { connection: databaseUrl() }
      : undefined,
  }),
});
