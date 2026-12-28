import { z } from "zod";
import { vocabularyImport } from "../../lib/contracts/vocabulary/import.ts";
import {
  validationSummary,
  validationError,
} from "../../lib/contracts/vocabulary/validation.ts";

const ref = (name: string) => ({ $ref: "#/components/schemas/" + name });
const json = (name: string) => ({ "application/json": { schema: ref(name) } });
const failure = (description: string) => ({
  description,
  content: json("ValidationError"),
});

export function ingestionOpenApi() {
  const { $defs, ...batch } = z.toJSONSchema(vocabularyImport, {
    io: "input",
    reused: "ref",
  });
  // Embedded JSON Schema references resolve from the OpenAPI document root.
  const schemas = JSON.parse(
    JSON.stringify({
      ...$defs,
      VocabularyImport: batch,
      ValidationSummary: z.toJSONSchema(validationSummary),
      ValidationError: z.toJSONSchema(validationError),
    }).replaceAll("#/$defs/", "#/components/schemas/"),
  );
  return {
    openapi: "3.1.1",
    info: {
      title: "Latin Tutor private ingestion API",
      version: "0.1.0",
      description:
        "Local development only. Validation never imports, publishes or approves content.",
    },
    servers: [{ url: "http://127.0.0.1:3001" }],
    paths: {
      "/internal/ingestion/vocabulary/validate": {
        post: {
          operationId: "validateVocabularyImport",
          summary: "Validate a vocabulary batch without writing it",
          description:
            "Accepts versions 1–3. Checks duplicate keys, sense and gloss ownership and other domain rules in addition to structural validation. Issue paths start at the request root and use zero-based array indexes.",
          security: [{ validationToken: [] }],
          requestBody: { required: true, content: json("VocabularyImport") },
          responses: {
            200: {
              description:
                "Valid batch. Counts entries and source positions separately.",
              content: json("ValidationSummary"),
            },
            400: failure("Malformed JSON"),
            401: {
              ...failure("Missing or incorrect bearer token"),
              headers: { "WWW-Authenticate": { schema: { type: "string" } } },
            },
            404: { description: "Validation disabled" },
            415: failure("Expected application/json"),
            422: failure("Invalid batch with field-level issues"),
          },
        },
      },
    },
    components: {
      securitySchemes: { validationToken: { type: "http", scheme: "bearer" } },
      schemas,
    },
  };
}
