import { expect, it } from "vitest";
import { vocabularyImport, vocabularyImportV1, type VocabularyImport } from "./import";

// Synthetic contract examples only. No school data or morphological oracle.
const fixture = {
  schemaVersion: 1,
  synthetic: true,
  languageCode: "la",
  source: { sourceKey: "fixture", title: "Synthetic" },
  entries: [
    {
      lexemeKey: "x",
      lemma: "xā",
      sourceReference: "row 1",
      classification: {
        partOfSpeech: "NOUN",
        gender: "COMMON",
        numberRestriction: "BOTH",
        irregular: false,
        indeclinable: false,
        declension: 1,
      },
      inherentFeatures: {},
      senses: [{ senseKey: "s", gloss: "synthetic", sourceReference: "row 1" }],
      principalParts: [
        { ordinal: 1, roleCode: "fixture", citationText: "xā", wordFormKey: "a" },
      ],
      wordForms: [
        {
          formKey: "a",
          surfaceForm: "xa\u0304",
          features: { Number: "Sing", Case: "Nom" },
          origin: "IMPORTED",
          sourceReference: "row 1",
        },
        {
          formKey: "b",
          surfaceForm: "xa\u0304",
          features: { Case: "Voc" },
          origin: "MANUAL",
          sourceReference: "fixture",
        },
      ],
    },
  ],
  list: {
    courseKey: "c",
    listKey: "l",
    title: "Synthetic",
    kind: "VOCABULARY",
    members: [{ ordinal: 3, lexemeKey: "x", senseKeys: ["s"] }],
  },
} satisfies VocabularyImport;
const [entry] = fixture.entries;
const [member] = fixture.list.members;
const [first] = entry.wordForms;

it("preserves source text, sparse order, homographs and ambiguous forms across repeated parses", () => {
  const input = {
    ...fixture,
    entries: [...fixture.entries, { ...entry, lexemeKey: "y" }],
  };
  const parsed = vocabularyImportV1.parse(input);
  expect(parsed).toEqual(input);
  expect(vocabularyImportV1.parse(parsed)).toEqual(parsed);
});

it("reports malformed rows together and rejects untrusted approvals and extra fields", () => {
  const result = vocabularyImportV1.safeParse({
    ...fixture,
    entries: [
      {
        ...entry,
        lemma: " ",
        senses: [{ ...entry.senses[0], reviewStatus: "APPROVED" }],
      },
      {
        ...entry,
        sourceReference: undefined,
        wordForms: [{ ...first, reviewStatus: "APPROVED" }],
      },
    ],
  });
  expect(result.success).toBe(false);
  expect(result.error?.issues.map((i) => i.path.join("."))).toEqual(
    expect.arrayContaining([
      "entries.0.lemma",
      "entries.0.senses.0",
      "entries.1.sourceReference",
      "entries.1.wordForms.0",
    ]),
  );
});

it.each([
  { reason: "an unsupported schema version", patch: { schemaVersion: 2 } },
  { reason: "missing synthetic designation", patch: { synthetic: undefined } },
  { reason: "a source without a key", patch: { source: { title: "fixture" } } },
  { reason: "duplicate lexeme keys", patch: { entries: [entry, entry] } },
  {
    reason: "duplicate list positions",
    patch: { list: { ...fixture.list, members: [member, member] } },
  },
  {
    reason: "an unknown list lexeme",
    patch: {
      list: { ...fixture.list, members: [{ ...member, lexemeKey: "unknown" }] },
    },
  },
  {
    reason: "an unknown list sense",
    patch: {
      list: { ...fixture.list, members: [{ ...member, senseKeys: ["missing"] }] },
    },
  },
])("rejects $reason", ({ patch }) => {
  expect(vocabularyImportV1.safeParse({ ...fixture, ...patch }).success).toBe(false);
});

it.each([
  { reason: "an empty sense list", patch: { senses: [] } },
  {
    reason: "duplicate sense keys",
    patch: { senses: [...entry.senses, ...entry.senses] },
  },
  {
    reason: "an unknown principal part form",
    patch: { principalParts: [{ ...entry.principalParts[0], wordFormKey: "unknown" }] },
  },
  {
    reason: "duplicate principal parts",
    patch: { principalParts: [...entry.principalParts, ...entry.principalParts] },
  },
  {
    reason: "a repeated analysis with equivalent Unicode spelling",
    patch: {
      wordForms: [
        first,
        {
          ...first,
          formKey: "other",
          surfaceForm: "xā",
          features: { Case: "Nom", Number: "Sing" },
        },
      ],
    },
  },
  {
    reason: "a relational field in inherent features",
    patch: { inherentFeatures: { numberRestriction: "BOTH" } },
  },
  {
    reason: "missing regularity information",
    patch: { classification: { ...entry.classification, irregular: undefined } },
  },
  {
    reason: "a declension on an indeclinable noun",
    patch: { classification: { ...entry.classification, indeclinable: true } },
  },
  {
    reason: "THIRD_IO on a second conjugation verb",
    patch: {
      classification: {
        partOfSpeech: "VERB",
        conjugation: 2,
        conjugationSubtype: "THIRD_IO",
        irregular: false,
        defective: false,
        personBehavior: "BOTH",
        voiceBehavior: "STANDARD",
      },
    },
  },
  {
    reason: "government referencing an unknown sense",
    patch: {
      classification: {
        partOfSpeech: "PREPOSITION",
        placement: "BOTH",
        government: [{ senseKey: "missing", governedCase: "GENITIVE" }],
      },
    },
  },
])("rejects $reason", ({ patch }) => {
  expect(
    vocabularyImportV1.safeParse({ ...fixture, entries: [{ ...entry, ...patch }] })
      .success,
  ).toBe(false);
});

const gloss = {
  glossKey: "g",
  languageCode: "en",
  gloss: "fixture",
  sourceReference: "row 1",
};
const senseV2 = {
  senseKey: "s",
  sourceReference: "row 1",
  glosses: [gloss, { ...gloss, glossKey: "other", gloss: "alternative" }],
};
const selected = { senseKey: "s", glossKey: "g" };
const memberV2 = { ...member, glossSelections: [selected] };
const batchV2 = {
  ...fixture,
  schemaVersion: 2,
  entries: [{ ...entry, senses: [senseV2] }],
  list: { ...fixture.list, members: [memberV2] },
};

it("accepts legacy files and preserves multiple translations in version 2", () => {
  expect(vocabularyImport.parse(fixture)).toEqual(fixture);
  expect(vocabularyImport.parse(batchV2)).toEqual(batchV2);
});

it("permits incomplete senses for review", () => {
  const incomplete = {
    ...batchV2,
    list: undefined,
    entries: [{ ...entry, senses: [{ ...senseV2, glosses: [] }] }],
  };
  expect(vocabularyImport.parse(incomplete)).toEqual(incomplete);
});

it.each([
  { reason: "unselected sense", patch: { senseKeys: [] } },
  {
    reason: "unknown gloss",
    patch: { glossSelections: [{ ...selected, glossKey: "missing" }] },
  },
  { reason: "duplicate selection", patch: { glossSelections: [selected, selected] } },
  { reason: "duplicate sense", patch: { senseKeys: ["s", "s"] } },
])("rejects curriculum $reason", ({ patch }) => {
  const list = { ...batchV2.list, members: [{ ...memberV2, ...patch }] };
  expect(vocabularyImport.safeParse({ ...batchV2, list }).success).toBe(false);
});

it.each([
  { reason: "self-approval", glosses: [{ ...gloss, reviewStatus: "APPROVED" }] },
  { reason: "missing language", glosses: [{ ...gloss, languageCode: undefined }] },
  { reason: "missing citation", glosses: [{ ...gloss, sourceReference: " " }] },
  { reason: "duplicate wording", glosses: [gloss, { ...gloss, glossKey: "other" }] },
  { reason: "duplicate key", glosses: [gloss, { ...gloss, gloss: "other" }] },
])("rejects gloss $reason", ({ glosses }) => {
  const entries = [{ ...entry, senses: [{ ...senseV2, glosses }] }];
  expect(vocabularyImport.safeParse({ ...batchV2, entries }).success).toBe(false);
});

it("accepts explicit missing citations in v2 without permitting invented forms or approvals", () => {
  const missing = {
    ordinal: 2,
    roleCode: "GENITIVE_SINGULAR",
    availability: "UNKNOWN",
    sourceReference: "fixture",
  };
  function parsePart(citation: unknown) {
    const entries = [{ ...batchV2.entries[0], principalParts: [citation] }];
    return vocabularyImport.safeParse({ ...batchV2, entries }).success;
  }
  expect(parsePart(missing)).toBe(true);
  expect(parsePart({ ...missing, wordFormKey: "a" })).toBe(false);
  expect(parsePart({ ...missing, citationText: "-fixture" })).toBe(false);
  expect(parsePart({ ...missing, reviewStatus: "APPROVED" })).toBe(false);
  expect(parsePart({ ...missing, sourceReference: undefined })).toBe(false);
});

const sharedEntry = {
  ...batchV2.entries[0],
  principalParts: [],
  wordForms: [],
};
const adverb = {
  ...sharedEntry,
  lexemeKey: "adverb",
  classification: {
    partOfSpeech: "ADVERB",
    irregular: false,
    comparisonAvailability: "NONE",
  },
};
const preposition = {
  ...sharedEntry,
  lexemeKey: "preposition",
  classification: {
    partOfSpeech: "PREPOSITION",
    placement: "PREPOSITIVE",
    government: [{ senseKey: "s", governedCase: "ACCUSATIVE" }],
  },
  senses: [{ ...senseV2, glosses: [{ ...gloss, glossKey: "prep-only" }] }],
};
const adverbLink = {
  lexemeKey: adverb.lexemeKey,
  senseKeys: ["s"],
  glossSelections: [selected],
};
const prepositionLink = {
  lexemeKey: preposition.lexemeKey,
  senseKeys: ["s"],
  glossSelections: [{ senseKey: "s", glossKey: "prep-only" }],
};
const position = {
  ordinal: 10,
  sourceText: "synthetic",
  lexemes: [adverbLink, prepositionLink],
};
const batchV3 = {
  ...batchV2,
  schemaVersion: 3,
  entries: [adverb, preposition],
  list: { ...batchV2.list, members: [position] },
};

it("preserves two parts of speech at one v3 source position with local sense keys", () => {
  expect(vocabularyImport.parse(batchV3)).toEqual(batchV3);
});

it.each([
  { reason: "no lexemes", lexemes: [] },
  { reason: "duplicate lexeme", lexemes: [adverbLink, adverbLink] },
  { reason: "missing identity", lexemes: [{ ...adverbLink, lexemeKey: "missing" }] },
  {
    reason: "unrelated gloss",
    lexemes: [adverbLink, { ...prepositionLink, glossSelections: [selected] }],
  },
  { reason: "unselected sense", lexemes: [{ ...adverbLink, senseKeys: [] }] },
  {
    reason: "unknown sense",
    lexemes: [{ ...adverbLink, senseKeys: ["s", "missing"] }],
  },
])("rejects v3 position with $reason", ({ lexemes }) => {
  const list = { ...batchV3.list, members: [{ ...position, lexemes }] };
  expect(vocabularyImport.safeParse({ ...batchV3, list }).success).toBe(false);
});

it.each([
  { restriction: "PLURAL_ONLY", role: "GENITIVE_PLURAL", valid: true },
  { restriction: "PLURAL_ONLY", role: "GENITIVE_SINGULAR", valid: false },
  { restriction: "PLURAL_ONLY", role: "NOMINATIVE_PLURAL", valid: false },
  { restriction: "BOTH", role: "GENITIVE_PLURAL", valid: false },
  { restriction: "SINGULAR_ONLY", role: "GENITIVE_SINGULAR", valid: true },
])(
  "checks $restriction noun import with $role in the second slot",
  ({ restriction, role, valid }) => {
    const noun = {
      ...batchV2.entries[0],
      classification: { ...entry.classification, numberRestriction: restriction },
      principalParts: [{ ordinal: 2, roleCode: role, citationText: "fixture" }],
    };
    expect(vocabularyImport.safeParse({ ...batchV2, entries: [noun] }).success).toBe(
      valid,
    );
  },
);
