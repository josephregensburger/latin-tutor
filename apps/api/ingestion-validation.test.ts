import { readFileSync } from "node:fs";
import { beforeEach, expect, it, vi } from "vitest";
import {
  validationError,
  validationSummary,
} from "../../lib/contracts/vocabulary/validation";
import { POST } from "./app/internal/ingestion/vocabulary/validate/route";
import { ingestionOpenApi } from "./ingestion-openapi";

const token = "a".repeat(64);
const path = "/internal/ingestion/vocabulary/validate";
function request(body: string, contentType = "application/json", credential = token) {
  return POST(
    new Request("http://localhost" + path, {
      method: "POST",
      headers: { "Content-Type": contentType, Authorization: "Bearer " + credential },
      body,
    }),
  );
}
beforeEach(() => vi.stubEnv("INGESTION_VALIDATION_TOKEN", token));

it("keeps the OpenAPI document synchronized and resolves all local schema references", () => {
  const spec = ingestionOpenApi();
  expect(
    JSON.parse(
      readFileSync(
        new URL("../../docs/openapi/ingestion.json", import.meta.url),
        "utf8",
      ),
    ),
  ).toEqual(spec);
  for (const match of JSON.stringify(spec).matchAll(/"\$ref":"([^"]+)"/g)) {
    expect(match[1]).toMatch(/^#\/components\/schemas\//);
    expect(spec.components.schemas).toHaveProperty(match[1].split("/").at(-1)!);
  }
});

it("hides validation in production and without explicit local configuration", async () => {
  vi.stubEnv("NODE_ENV", "production");
  expect((await request("{}")).status).toBe(404);
  vi.stubEnv("NODE_ENV", "test");
  vi.stubEnv("INGESTION_VALIDATION_TOKEN", undefined);
  expect((await request("{}")).status).toBe(404);
});

it.each([
  { reason: "invalid token", status: 401, body: "{", credential: "b".repeat(64) },
  { reason: "unsupported media type", status: 415, body: "{}", media: "text/plain" },
  { reason: "malformed JSON", status: 400, body: "{" },
  { reason: "unsupported schema version", status: 422, body: '{"schemaVersion":99}' },
])(
  "reports $reason without accepting the batch",
  async ({ body, status, credential, media }) => {
    const response = await request(body, media, credential);
    expect(response.status).toBe(status);
    const error = validationError.parse(await response.json());
    if (status === 422) expect(error.issues[0].path).toEqual(["schemaVersion"]);
  },
);

it("returns counts without echoing private vocabulary or writing to storage", async () => {
  const batch = {
    schemaVersion: 3,
    synthetic: true,
    languageCode: "la",
    source: { sourceKey: "fixture", title: "Synthetic" },
    entries: [
      {
        lexemeKey: "x",
        lemma: "fixture",
        sourceReference: "synthetic",
        classification: {
          partOfSpeech: "ADVERB",
          irregular: false,
          comparisonAvailability: "NONE",
        },
        inherentFeatures: {},
        principalParts: [],
        wordForms: [],
        senses: [{ senseKey: "s", sourceReference: "fixture", glosses: [] }],
      },
    ],
  };
  const response = await request(
    JSON.stringify(batch),
    "application/json; charset=utf-8",
  );
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(validationSummary.parse(await response.json())).toEqual({
    synthetic: true,
    entries: 1,
    members: 0,
  });
});
