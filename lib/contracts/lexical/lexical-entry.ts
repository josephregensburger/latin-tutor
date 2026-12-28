import { z } from "zod";
import { lexemeV1 } from "./lexeme.ts";
import { lexicalGlossV1, lexicalSenseV1 } from "./lexical-sense.ts";
import { principalPartRoleV1, principalPartV1 } from "./principal-part.ts";
import { wordFormV1 } from "./word-form.ts";

const entrySense = lexicalSenseV1.extend({
  glosses: z.array(lexicalGlossV1),
});

const entryCitation = z.strictObject({
  part: principalPartV1,
  role: principalPartRoleV1,
});

type Path = (string | number)[];

function report(ctx: z.RefinementCtx, path: Path, message: string) {
  ctx.addIssue({ code: "custom", path, message });
}

function recordUnique<T>(ctx: z.RefinementCtx, seen: Set<T>, value: T, path: Path) {
  if (seen.has(value)) report(ctx, path, "Duplicate within lexical entry");
  seen.add(value);
}

// Includes all review states. Exercise eligibility is evaluated separately.
export const lexicalEntryV1 = z
  .strictObject({
    lexeme: lexemeV1,
    senses: z.array(entrySense),
    principalParts: z.array(entryCitation),
    wordForms: z.array(wordFormV1),
  })
  .superRefine(({ lexeme, senses, principalParts, wordForms }, ctx) => {
    const { classification } = lexeme;
    const senseIds = new Set<bigint>();
    const glossIds = new Set<bigint>();
    const formIds = new Set<bigint>();
    const analyses = new Set<string>();

    function checkOwner(lexemeId: bigint, path: Path) {
      if (lexemeId !== lexeme.id) {
        report(ctx, [...path, "lexemeId"], "Record belongs to another lexeme");
      }
    }

    senses.forEach((sense, index) => {
      const path = ["senses", index];
      checkOwner(sense.lexemeId, path);
      recordUnique(ctx, senseIds, sense.id, [...path, "id"]);
      const translations = new Set<string>();
      sense.glosses.forEach((gloss, position) => {
        const glossPath = [...path, "glosses", position];
        if (gloss.senseId !== sense.id) {
          report(ctx, [...glossPath, "senseId"], "Gloss belongs to another sense");
        }
        recordUnique(ctx, glossIds, gloss.id, [...glossPath, "id"]);
        recordUnique(
          ctx,
          translations,
          JSON.stringify([gloss.languageCode, gloss.gloss]),
          glossPath,
        );
      });
    });

    if (classification.partOfSpeech === "PREPOSITION") {
      const rules = new Set<string>();
      classification.government.forEach((rule, index) => {
        const path = ["lexeme", "classification", "government", index];
        if (!senseIds.has(rule.senseId)) {
          report(ctx, [...path, "senseId"], "Government references an unknown sense");
        }
        recordUnique(ctx, rules, `${rule.senseId}:${rule.governedCase}`, path);
      });
    }

    wordForms.forEach((form, index) => {
      const path = ["wordForms", index];
      checkOwner(form.lexemeId, path);
      recordUnique(ctx, formIds, form.id, [...path, "id"]);
      // Match persisted uniqueness without folding spelling variants into a search key.
      const analysis = JSON.stringify([
        form.surfaceForm,
        Object.entries(form.features).sort(),
      ]);
      recordUnique(ctx, analyses, analysis, path);
    });

    const roleIds = new Set<bigint>();
    const roleCodes = new Set<string>();
    const ordinals = new Set<number>();
    principalParts.forEach(({ part, role }, index) => {
      const path = ["principalParts", index];
      checkOwner(part.lexemeId, [...path, "part"]);
      for (const field of ["part", "role"] as const) {
        const record = field === "part" ? part : role;
        if (record.languageCode !== lexeme.languageCode) {
          report(ctx, [...path, field, "languageCode"], "Language differs from lexeme");
        }
        if (record.partOfSpeech !== classification.partOfSpeech) {
          report(
            ctx,
            [...path, field, "partOfSpeech"],
            "Part of speech differs from lexeme",
          );
        }
      }
      if (part.roleId !== role.id) {
        report(
          ctx,
          [...path, "part", "roleId"],
          "Citation references a different role",
        );
      }
      if (part.wordFormId !== null && !formIds.has(part.wordFormId)) {
        report(
          ctx,
          [...path, "part", "wordFormId"],
          "Citation references an unknown form",
        );
      }
      recordUnique(ctx, roleIds, role.id, [...path, "role", "id"]);
      recordUnique(ctx, roleCodes, role.code, [...path, "role", "code"]);
      recordUnique(ctx, ordinals, part.ordinal, [...path, "part", "ordinal"]);
    });
  });

export type LexicalEntry = z.infer<typeof lexicalEntryV1>;
