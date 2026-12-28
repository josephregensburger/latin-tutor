import { expect, it } from "vitest";
import { lexicalEntryV1, type LexicalEntry } from "./lexical-entry";

const lexemeId = BigInt(1);
const senseId = BigInt(2);
const formId = BigInt(3);
const roleId = BigInt(4);
const other = BigInt(99);
const scope = { languageCode: "la", partOfSpeech: "NOUN" } as const;
const review = { reviewStatus: "PENDING" } as const;
const gloss = {
  ...review,
  sources: [],
  id: BigInt(5),
  senseId,
  languageCode: "en",
  gloss: "fixture",
};
const sense = {
  ...review,
  sources: [],
  id: senseId,
  lexemeId,
  label: null,
  definition: null,
  glosses: [gloss],
};
const role = {
  ...scope,
  id: roleId,
  code: "GENITIVE_SINGULAR",
  description: "Synthetic",
};
const part = {
  ...scope,
  lexemeId,
  roleId,
  ordinal: 2,
  availability: "PRESENT" as const,
  citationText: "-fixture",
  wordFormId: formId,
  reviewStatus: "APPROVED" as const,
  sources: [],
};
const entry: LexicalEntry = {
  lexeme: {
    id: lexemeId,
    languageCode: "la",
    lemma: "fixture",
    inherentFeatures: {},
    classification: {
      partOfSpeech: "NOUN",
      gender: "COMMON",
      irregular: false,
      indeclinable: false,
      numberRestriction: "BOTH",
    },
  },
  senses: [sense],
  principalParts: [{ part, role }],
  wordForms: [
    {
      id: formId,
      lexemeId,
      surfaceForm: "fixture",
      features: { Case: "Gen", Number: "Sing" },
      origin: "MANUAL",
      sourceReference: "synthetic",
      reviewStatus: "PENDING",
    },
  ],
};
const [form] = entry.wordForms;

it("preserves mixed review states, alternate analyses and sparse citation order", () => {
  const alternate = { ...form, id: other, features: { Case: "Dat" } };
  const input = { ...entry, wordForms: [form, alternate] };
  expect(lexicalEntryV1.parse(input)).toEqual(input);
});

it("allows a classified entry with no verified content yet", () => {
  const input = {
    ...entry,
    senses: [{ ...sense, glosses: [] }],
    principalParts: [],
    wordForms: [],
  };
  expect(lexicalEntryV1.parse(input)).toEqual(input);
});

it.each([
  ["senses.0.lexemeId", { senses: [{ ...sense, lexemeId: other }] }],
  ["senses.1.id", { senses: [sense, sense] }],
  [
    "senses.0.glosses.0.senseId",
    { senses: [{ ...sense, glosses: [{ ...gloss, senseId: other }] }] },
  ],
  [
    "senses.0.glosses.1",
    { senses: [{ ...sense, glosses: [gloss, { ...gloss, id: other }] }] },
  ],
  ["wordForms.0.lexemeId", { wordForms: [{ ...form, lexemeId: other }] }],
  [
    "wordForms.1",
    {
      wordForms: [
        form,
        { ...form, id: other, features: { Number: "Sing", Case: "Gen" } },
      ],
    },
  ],
  ["principalParts.0.part.wordFormId", { wordForms: [] }],
  [
    "principalParts.0.part.lexemeId",
    { principalParts: [{ role, part: { ...part, lexemeId: other } }] },
  ],
  [
    "principalParts.0.part.roleId",
    { principalParts: [{ part, role: { ...role, id: other } }] },
  ],
  [
    "principalParts.0.role.languageCode",
    { principalParts: [{ part, role: { ...role, languageCode: "xx" } }] },
  ],
  [
    "principalParts.0.role.partOfSpeech",
    { principalParts: [{ part, role: { ...role, partOfSpeech: "VERB" } }] },
  ],
  [
    "principalParts.1.part.ordinal",
    {
      principalParts: [
        { part, role },
        { part, role },
      ],
    },
  ],
] as const)("reports an inconsistent record at %s", (path, patch) => {
  const result = lexicalEntryV1.safeParse({ ...entry, ...patch });
  expect(result.error?.issues.map((issue) => issue.path.join("."))).toContain(path);
});

it("resolves preposition government only against this entry's senses", () => {
  const rule = { senseId, governedCase: "ABLATIVE" };
  const classification = {
    partOfSpeech: "PREPOSITION",
    placement: "BOTH",
    government: [rule],
  };
  const input = {
    ...entry,
    lexeme: { ...entry.lexeme, classification },
    principalParts: [],
    wordForms: [],
  };
  expect(lexicalEntryV1.parse(input)).toEqual(input);
  expect(lexicalEntryV1.safeParse({ ...input, senses: [] }).success).toBe(false);
});
