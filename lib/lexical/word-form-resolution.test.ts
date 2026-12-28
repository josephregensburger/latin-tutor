import { expect, it } from "vitest";
import type { WordForm } from "../contracts/lexical/word-form";
import { resolveWordForms } from "./word-form-resolution";

const parent = { status: "MATCHED", lexemeId: BigInt(1) } as const;
const evidence = {
  surfaceForm: "FĪX",
  features: { Case: "Nom", Number: "Sing" },
  origin: "IMPORTED",
  sourceReference: "synthetic:1",
} as const;
const incoming = { ...evidence, formKey: "local" };
const stored: WordForm = {
  ...evidence,
  id: BigInt(20),
  lexemeId: parent.lexemeId,
  reviewStatus: "PENDING",
};

it.each(["APPROVED", "PENDING", "REJECTED"] as const)(
  "matches reordered features without changing %s",
  (reviewStatus) => {
    const record = {
      ...stored,
      reviewStatus,
      features: { Number: "Sing", Case: "Nom" },
    } as const;
    expect(resolveWordForms(parent, [incoming], [record])).toEqual({
      status: "RESOLVED",
      lexemeId: parent.lexemeId,
      forms: [
        { formKey: "local", status: "MATCHED", wordFormId: stored.id, reviewStatus },
      ],
    });
  },
);

it("preserves ambiguous analyses and never equates partial feature bundles", () => {
  const forms = [
    incoming,
    {
      ...incoming,
      formKey: "vocative",
      features: { Case: "Voc" as const, Number: "Sing" as const },
    },
    { ...incoming, formKey: "partial", features: { Case: "Nom" as const } },
  ];
  expect(resolveWordForms(parent, forms, [stored])).toMatchObject({
    forms: [{ status: "MATCHED" }, { status: "NEW" }, { status: "NEW" }],
  });
});

it.each([
  { surfaceForm: "FI\u0304X", reason: "UNICODE" },
  { surfaceForm: "FIX", reason: "SPELLING" },
  { surfaceForm: "fīx", reason: "SPELLING" },
])("flags $surfaceForm for $reason review", ({ surfaceForm, reason }) => {
  const result = resolveWordForms(parent, [{ ...incoming, surfaceForm }], [stored]);
  expect(result).toMatchObject({
    forms: [{ status: "REVIEW", reason, candidateIds: [stored.id] }],
  });
});

it.each([{ origin: "MANUAL" as const }, { sourceReference: "another" }])(
  "flags conflicting provenance %j",
  (patch) => {
    expect(
      resolveWordForms(parent, [{ ...incoming, ...patch }], [stored]),
    ).toMatchObject({
      forms: [{ status: "REVIEW", reason: "PROVENANCE", candidateIds: [stored.id] }],
    });
  },
);

it("prioritizes exact spelling over normalized variants", () => {
  const variant = { ...stored, id: BigInt(4), surfaceForm: "fix" };
  expect(resolveWordForms(parent, [incoming], [variant, stored])).toMatchObject({
    forms: [{ status: "MATCHED", wordFormId: stored.id }],
  });
  expect(
    resolveWordForms(parent, [{ ...incoming, surfaceForm: "FIX" }], [stored, variant]),
  ).toMatchObject({
    forms: [{ status: "REVIEW", candidateIds: [variant.id, stored.id] }],
  });
});

it("keeps word-form search distinct from lemma folding", () => {
  expect(
    resolveWordForms(
      parent,
      [{ ...incoming, surfaceForm: "Jūs" }],
      [{ ...stored, surfaceForm: "ius" }],
    ),
  ).toMatchObject({ forms: [{ status: "NEW" }] });
});

it("blocks unresolved lexemes and excludes homographs from other lexemes", () => {
  expect(resolveWordForms({ status: "NEW" }, [incoming], [])).toEqual({
    status: "BLOCKED",
    reason: "UNRESOLVED_LEXEME",
  });
  expect(
    resolveWordForms(parent, [incoming], [{ ...stored, lexemeId: BigInt(2) }]),
  ).toMatchObject({ forms: [{ status: "NEW" }] });
});
