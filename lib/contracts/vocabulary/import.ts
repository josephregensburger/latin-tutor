import { z } from "zod";
import { schoolCitationRoles } from "../../latin/principal-part.ts";
import {
  missingPrincipalPart,
  principalPartOrdinal,
} from "../lexical/principal-part.ts";
import { glossLanguageV1 } from "../lexical/lexical-sense.ts";
import {
  inherentFeaturesV1,
  latinClassificationV1,
  lemmaV1,
  textField,
} from "../latin/lexical.ts";
import { wordFormEvidenceV1 } from "../lexical/word-form.ts";

const key = textField.refine(
  (value) => value === value.trim(),
  "Whitespace around key",
);
const sense = z.strictObject({
  senseKey: key,
  gloss: textField,
  definition: textField.optional(),
  sourceReference: textField,
});
const principalPart = z.strictObject({
  ordinal: principalPartOrdinal,
  roleCode: key,
  citationText: textField,
  wordFormKey: key.optional(),
});
// Existing v2 citations with text imply PRESENT. Missing roles require explicit evidence.
const principalPartV2 = z.union([
  principalPart.extend({
    availability: z.literal("PRESENT").optional(),
    sourceReference: textField.optional(),
  }),
  z.strictObject({
    ordinal: principalPartOrdinal,
    roleCode: key,
    availability: missingPrincipalPart,
    sourceReference: textField,
  }),
]);

const form = wordFormEvidenceV1.extend({ formKey: key });

function unique(
  ctx: z.RefinementCtx,
  path: string[],
  values: (string | number)[],
  field?: string,
) {
  const seen = new Map<string | number, number>();
  values.forEach((value, index) => {
    const first = seen.get(value);
    if (first === undefined) seen.set(value, index);
    else
      ctx.addIssue({
        code: "custom",
        path: [...path, index, ...(field ? [field] : [])],
        message: `Duplicate of index ${first}`,
      });
  });
}

const entryShapeV1 = z.strictObject({
  lexemeKey: key,
  lemma: lemmaV1,
  sourceReference: textField,
  classification: latinClassificationV1,
  inherentFeatures: inherentFeaturesV1,
  senses: z.array(sense).min(1),
  principalParts: z.array(principalPart),
  wordForms: z.array(form),
});

type EntryForChecks = Omit<
  z.infer<typeof entryShapeV1>,
  "senses" | "principalParts"
> & {
  principalParts: z.infer<typeof principalPartV2>[];
  senses: { senseKey: string }[];
};

function checkEntry(entry: EntryForChecks, ctx: z.RefinementCtx) {
  const { senses, principalParts, wordForms, classification } = entry;
  if (classification.partOfSpeech === "NOUN") {
    const expected = schoolCitationRoles("NOUN", classification.numberRestriction);
    const knownRoles = [
      ...schoolCitationRoles("NOUN", "BOTH"),
      ...schoolCitationRoles("NOUN", "PLURAL_ONLY"),
    ];
    principalParts.forEach(({ roleCode, ordinal }, index) => {
      // Preserve the open role vocabulary, but never reinterpret a known noun slot.
      if (knownRoles.includes(roleCode) && roleCode !== expected[ordinal - 1]) {
        ctx.addIssue({
          code: "custom",
          path: ["principalParts", index, "roleCode"],
          message: "Noun citation role conflicts with number restriction or ordinal",
        });
      }
    });
  }
  unique(
    ctx,
    ["senses"],
    senses.map((s) => s.senseKey),
    "senseKey",
  );
  unique(
    ctx,
    ["principalParts"],
    principalParts.map((p) => p.roleCode),
    "roleCode",
  );
  unique(
    ctx,
    ["principalParts"],
    principalParts.map((p) => p.ordinal),
    "ordinal",
  );
  unique(
    ctx,
    ["wordForms"],
    wordForms.map((f) => f.formKey),
    "formKey",
  );
  unique(
    ctx,
    ["wordForms"],
    wordForms.map((f) =>
      JSON.stringify([
        f.surfaceForm.normalize("NFC"),
        Object.entries(f.features).sort(),
      ]),
    ),
  );
  const forms = new Set(wordForms.map((f) => f.formKey));
  principalParts.forEach((part, index) => {
    if ("wordFormKey" in part && part.wordFormKey && !forms.has(part.wordFormKey)) {
      ctx.addIssue({
        code: "custom",
        path: ["principalParts", index, "wordFormKey"],
        message: "Unknown form for this lexeme",
      });
    }
  });
  if (classification.partOfSpeech === "PREPOSITION") {
    const path = ["classification", "government"];
    unique(
      ctx,
      path,
      classification.government.map((g) =>
        JSON.stringify([g.senseKey, g.governedCase]),
      ),
    );
    classification.government.forEach((g, index) => {
      if (!senses.some((s) => s.senseKey === g.senseKey)) {
        ctx.addIssue({
          code: "custom",
          path: [...path, index, "senseKey"],
          message: "Unknown sense",
        });
      }
    });
  }
}

export const vocabularyEntryV1 = entryShapeV1.superRefine(checkEntry);

const member = z
  .strictObject({
    ordinal: z.int32().positive(),
    lexemeKey: key,
    sourceText: textField.optional(),
    senseKeys: z.array(key),
  })
  .superRefine((m, ctx) => unique(ctx, ["senseKeys"], m.senseKeys));

const importShapeV1 = z.strictObject({
  schemaVersion: z.literal(1),
  languageCode: z.literal("la"),
  synthetic: z.boolean(),
  source: z.strictObject({
    sourceKey: key,
    title: textField,
    reference: textField.optional(),
    revision: textField.optional(),
  }),
  entries: z.array(vocabularyEntryV1).min(1),
  list: z
    .strictObject({
      courseKey: key,
      listKey: key,
      title: textField,
      textbookPage: textField.optional(),
      sourceLocator: textField.optional(),
      kind: z.enum([
        "VOCABULARY",
        "PRONOUNS",
        "VERB_POOL",
        "ADJECTIVES",
        "IDIOMS",
        "NUMERALS",
        "OTHER",
      ]),
      members: z.array(member).min(1),
    })
    .optional(),
});

type MemberLink = {
  lexemeKey: string;
  senseKeys: string[];
  glossSelections?: { senseKey: string; glossKey: string }[];
};
type ImportForChecks = {
  entries: {
    lexemeKey: string;
    senses: { senseKey: string; glosses?: { glossKey: string }[] }[];
  }[];
  list?: {
    members: ({ ordinal: number } & (MemberLink | { lexemes: MemberLink[] }))[];
  };
};

function checkImport({ entries, list }: ImportForChecks, ctx: z.RefinementCtx) {
  unique(
    ctx,
    ["entries"],
    entries.map((entry) => entry.lexemeKey),
    "lexemeKey",
  );
  if (!list) return;
  unique(
    ctx,
    ["list", "members"],
    list.members.map((member) => member.ordinal),
    "ordinal",
  );
  const lookup = new Map(
    entries.map((entry) => [
      entry.lexemeKey,
      new Map(
        entry.senses.map((sense) => [
          sense.senseKey,
          new Set(sense.glosses?.map((gloss) => gloss.glossKey)),
        ]),
      ),
    ]),
  );
  list.members.forEach((member, index) => {
    const position = ["list", "members", index];
    // Legacy files carry a single link directly on the source position.
    const links = "lexemes" in member ? member.lexemes : [member];
    links.forEach((link, linkIndex) => {
      const path = "lexemes" in member ? [...position, "lexemes", linkIndex] : position;
      const senses = lookup.get(link.lexemeKey);
      if (!senses) {
        ctx.addIssue({
          code: "custom",
          path: [...path, "lexemeKey"],
          message: "Unknown lexeme",
        });
        return;
      }
      link.senseKeys.forEach((senseKey, i) => {
        if (!senses.has(senseKey))
          ctx.addIssue({
            code: "custom",
            path: [...path, "senseKeys", i],
            message: "Unknown sense for this lexeme",
          });
      });
      link.glossSelections?.forEach(({ senseKey, glossKey }, i) => {
        if (
          !link.senseKeys.includes(senseKey) ||
          !senses.get(senseKey)?.has(glossKey)
        ) {
          ctx.addIssue({
            code: "custom",
            path: [...path, "glossSelections", i],
            message: "Gloss must belong to a selected sense of this lexeme",
          });
        }
      });
    });
  });
}

export const vocabularyImportV1 = importShapeV1.superRefine(checkImport);

export type VocabularyEntry = z.infer<typeof vocabularyEntryV1>;
export type VocabularyImport = z.infer<typeof vocabularyImportV1>;

const glossV2 = z.strictObject({
  glossKey: key,
  languageCode: glossLanguageV1,
  gloss: textField,
  sourceReference: textField,
});

const senseV2 = sense
  .omit({ gloss: true })
  .extend({
    label: textField.optional(),
    glosses: z.array(glossV2),
  })
  .superRefine(({ glosses }, ctx) => {
    unique(
      ctx,
      ["glosses"],
      glosses.map((item) => item.glossKey),
      "glossKey",
    );
    unique(
      ctx,
      ["glosses"],
      glosses.map((item) =>
        JSON.stringify([item.languageCode, item.gloss.normalize("NFC")]),
      ),
    );
  });

export const incomingSense = z.union([sense, senseV2]);

export const vocabularyEntryV2 = entryShapeV1
  .extend({
    senses: z.array(senseV2).min(1),
    principalParts: z.array(principalPartV2),
  })
  .superRefine(checkEntry);

const linkV3 = z
  .strictObject({
    lexemeKey: key,
    senseKeys: z.array(key),
    glossSelections: z.array(z.strictObject({ senseKey: key, glossKey: key })),
  })
  .superRefine(({ senseKeys, glossSelections }, ctx) => {
    unique(ctx, ["senseKeys"], senseKeys);
    unique(
      ctx,
      ["glossSelections"],
      glossSelections.map((item) => JSON.stringify([item.senseKey, item.glossKey])),
    );
  });

const memberV2 = linkV3.safeExtend({
  ordinal: member.shape.ordinal,
  sourceText: member.shape.sourceText,
});
const memberV3 = z
  .strictObject({
    ordinal: member.shape.ordinal,
    sourceText: member.shape.sourceText,
    lexemes: z.array(linkV3).min(1),
  })
  .superRefine(({ lexemes }, ctx) =>
    unique(
      ctx,
      ["lexemes"],
      lexemes.map((link) => link.lexemeKey),
      "lexemeKey",
    ),
  );

const importShapeV2 = importShapeV1.extend({
  schemaVersion: z.literal(2),
  entries: z.array(vocabularyEntryV2).min(1),
  list: importShapeV1.shape.list
    .unwrap()
    .extend({ members: z.array(memberV2).min(1) })
    .optional(),
});
export const vocabularyImportV2 = importShapeV2.superRefine(checkImport);
export const vocabularyImportV3 = importShapeV2
  .extend({
    schemaVersion: z.literal(3),
    list: importShapeV2.shape.list
      .unwrap()
      .extend({ members: z.array(memberV3).min(1) })
      .optional(),
  })
  .superRefine(checkImport);

export type VocabularyImportV3 = z.infer<typeof vocabularyImportV3>;
export type VocabularyImportV2 = z.infer<typeof vocabularyImportV2>;
export const vocabularyImport = z.discriminatedUnion("schemaVersion", [
  vocabularyImportV1,
  vocabularyImportV2,
  vocabularyImportV3,
]);
