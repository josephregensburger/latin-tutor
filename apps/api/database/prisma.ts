import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract } from "../../../generated/prisma8/contract.d.js";
import contractJson from "../../../generated/prisma8/contract.json" with { type: "json" };
import { databaseUrl } from "./connection";

function createPrismaClient() {
  const contract = contractFromJson<Contract>(contractJson);
  return postgres({ url: databaseUrl(), contract });
}

const globalForPrisma = globalThis as unknown as { prisma8?: ReturnType<typeof createPrismaClient> };
export const prisma = globalForPrisma.prisma8 ?? createPrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma8 = prisma;
