import { expect, it } from "vitest";
import { normalizeLatinSpelling } from "../../latin/word-form";
import { approvedWordFormCandidates } from "../../lexical/eligibility";
import { wordFormEvidenceV1, wordFormV1, type WordForm } from "./word-form";

const evidence = {
  surfaceForm: "FI\u0304X",
  features: { Case: "Nom", Number: "Sing" },
  origin: "IMPORTED",
  sourceReference: "synthetic:row-1",
} as const;

const form: WordForm = {
  ...evidence,
  id: BigInt(1),
  lexemeId: BigInt(2),
  reviewStatus: "APPROVED",
};

it("preserves exact spelling and excludes the persistence search key", () => {
  expect(wordFormV1.parse(form)).toEqual(form);
  expect(wordFormV1.safeParse({ ...form, searchForm: "fix" }).success).toBe(false);
});

it("keeps import evidence independent of database identity and review", () => {
  expect(wordFormEvidenceV1.parse(evidence)).toEqual(evidence);
  expect(wordFormEvidenceV1.safeParse(form).success).toBe(false);
  expect(wordFormV1.safeParse(evidence).success).toBe(false);
});

it.each(["IMPORTED", "GENERATED", "MANUAL"])("retains %s provenance", (origin) => {
  expect(wordFormV1.parse({ ...form, origin }).origin).toBe(origin);
});

it.each([
  { reason: "empty search spelling", patch: { surfaceForm: "\u0304" } },
  { reason: "blank provenance", patch: { sourceReference: " " } },
  { reason: "unknown origin", patch: { origin: "OTHER" } },
  { reason: "unknown review state", patch: { reviewStatus: "TRUSTED" } },
  { reason: "unsupported case", patch: { features: { Case: "Other" } } },
  { reason: "lexical property", patch: { features: { declension: 1 } } },
])("rejects $reason", ({ patch }) => {
  expect(wordFormV1.safeParse({ ...form, ...patch }).success).toBe(false);
});

it("preserves incomplete analyses for review without inventing features", () => {
  const pending = wordFormV1.parse({ ...form, features: {}, reviewStatus: "PENDING" });
  expect(pending.features).toEqual({});
  expect(approvedWordFormCandidates(form.lexemeId, [pending])).toEqual([]);
});

it("retains ambiguous analyses and spelling variants without merging search hits", () => {
  const vocative = wordFormV1.parse({
    ...form,
    id: BigInt(3),
    features: { Case: "Voc", Number: "Sing" },
  });
  const variant = { ...form, id: BigInt(4), surfaceForm: "fix" };
  const candidates = approvedWordFormCandidates(form.lexemeId, [
    form,
    vocative,
    variant,
    { ...form, id: BigInt(5), lexemeId: BigInt(99) },
    { ...form, id: BigInt(6), reviewStatus: "REJECTED" },
  ]);
  expect(candidates.map((item) => normalizeLatinSpelling(item.surfaceForm))).toEqual([
    "fix",
    "fix",
    "fix",
  ]);
  expect(candidates).toEqual([form, vocative, variant]);
});
