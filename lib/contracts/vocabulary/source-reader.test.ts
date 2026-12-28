import { expect, it } from "vitest";
import { sourceDocumentV1, sourceEntryKeyV1, sourceEntryV1 } from "./source-reader.ts";

const key = { sourceKey: "fixture-v1", lexemeKey: "one" };
it.each([
  { reason: "missing entry key", input: { sourceKey: "fixture" } },
  { reason: "padded source key", input: { ...key, sourceKey: " fixture" } },
  { reason: "blank entry key", input: { ...key, lexemeKey: " " } },
  { reason: "NUL in source key", input: { ...key, sourceKey: "a\0b" } },
  { reason: "extra authority flag", input: { ...key, approved: true } },
])("rejects source lookup with $reason", ({ input }) => {
  expect(sourceEntryKeyV1.safeParse(input).success).toBe(false);
});
it("requires unknown document revision and reference to be explicit", () => {
  const document = { id: BigInt(-1), sourceKey: key.sourceKey, title: "Synthetic" };
  expect(sourceDocumentV1.safeParse(document).success).toBe(false);
  expect(
    sourceDocumentV1.safeParse({ ...document, revision: null, reference: null })
      .success,
  ).toBe(true);
});
it("rejects malformed stored sense review evidence", () => {
  expect(
    sourceEntryV1.safeParse({
      ...key,
      sourceDocumentId: BigInt(-1),
      lexemeId: BigInt(-2),
      sourceLemma: "xā",
      reviewedLemma: "xa",
      senses: [{ senseKey: "one", senseId: BigInt(-3), reviewedEvidence: "invalid" }],
    }).success,
  ).toBe(false);
});
