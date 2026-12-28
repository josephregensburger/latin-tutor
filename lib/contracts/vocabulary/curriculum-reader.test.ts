import { expect, it } from "vitest";
import { curriculumKeyV1, curriculumVocabularyV2 } from "./curriculum-reader.ts";

const key = { courseKey: "synthetic-course", listKey: "synthetic-list" };

it.each([
  { reason: "missing course", input: { listKey: key.listKey } },
  { reason: "blank list", input: { ...key, listKey: " " } },
  { reason: "padded course", input: { ...key, courseKey: " course" } },
  { reason: "embedded NUL", input: { ...key, listKey: "a\0b" } },
  { reason: "unknown filter", input: { ...key, approvedOnly: true } },
])("rejects curriculum lookup with $reason", ({ input }) => {
  expect(curriculumKeyV1.safeParse(input).success).toBe(false);
});

const fixture = {
  ...key,
  id: BigInt(-1),
  courseRunId: BigInt(-2),
  languageCode: "la",
  title: "Synthetic list",
  kind: "VOCABULARY",
  sourceDocumentId: null,
  sourceLocator: null,
  textbookPage: null,
  members: [],
};

it("represents an existing empty curriculum list without inferred provenance", () => {
  expect(curriculumVocabularyV2.parse(fixture)).toEqual(fixture);
});

const link = { lexemeId: BigInt(-3), selections: [] };
const member = { ordinal: 1, sourceText: null, lexemes: [link] };
it.each([
  { reason: "zero ordinal", patch: { ordinal: 0 } },
  {
    reason: "unsafe numeric ID",
    patch: { lexemes: [{ ...link, lexemeId: Number.MAX_SAFE_INTEGER + 1 }] },
  },
  { reason: "no linked lexemes", patch: { lexemes: [] } },
  { reason: "duplicate lexeme", patch: { lexemes: [link, link] } },
])("rejects a curriculum position with $reason", ({ patch }) => {
  expect(
    curriculumVocabularyV2.safeParse({ ...fixture, members: [{ ...member, ...patch }] })
      .success,
  ).toBe(false);
});
