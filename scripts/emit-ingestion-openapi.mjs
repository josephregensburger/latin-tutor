import { URL } from "node:url";
import { writeFileSync } from "node:fs";
import { ingestionOpenApi } from "../apps/api/ingestion-openapi.ts";

writeFileSync(
  new URL("../docs/openapi/ingestion.json", import.meta.url),
  JSON.stringify(ingestionOpenApi(), null, 2) + "\n",
);
