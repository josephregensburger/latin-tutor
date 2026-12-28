import { resolveStoredWordForms } from "./word-form-resolution";
import { Client } from "pg";
import { expect, it } from "vitest";
import {
  LexemeMappingConflict,
  resolveStoredLexeme,
  saveVerifiedLexemeMapping,
} from "./lexeme-source-identity";

const incoming = {
  lexemeKey: "row-1",
  lemma: "Vīx",
  classification: {
    partOfSpeech: "ADVERB",
    irregular: false,
    comparisonAvailability: "NONE",
  },
  inherentFeatures: {},
} as const;
const first = { lexemeId: BigInt(-8801), reviewedLemma: "uix" };
const second = { lexemeId: BigInt(-8802), reviewedLemma: "Vīx" };

function testConnection() {
  const url = new URL(process.env.TEST_DATABASE_URL!);
  if (
    url.username !== "latin_test" ||
    !/^\/[a-z0-9_]+_test$/.test(url.pathname) ||
    url.search ||
    url.hash ||
    url.protocol !== "postgresql:"
  ) {
    throw new Error("Expected an isolated test database");
  }
  return new Client({ connectionString: url.href });
}

it.skipIf(!process.env.TEST_DATABASE_URL)(
  "retains homographs and preserves reviewed identities across retries and edits",
  async () => {
    const db = testConnection();
    await db.connect();
    try {
      await db.query(`BEGIN;
      INSERT INTO source_document(id,source_key,title) VALUES
        (-8801,'fixture-a','Synthetic'),(-8802,'fixture-b','Synthetic');
      INSERT INTO lexeme(id,language_code,lemma,part_of_speech) VALUES
        (-8801,'la','uix','ADVERB'),(-8802,'la','Vīx','ADVERB');`);
      const resolve = () => resolveStoredLexeme(db, "fixture-a", incoming);
      const save = () => saveVerifiedLexemeMapping(db, "fixture-a", incoming, first);
      expect((await resolve()).status).toBe("AMBIGUOUS");
      await expect(save()).resolves.toBe("CREATED");
      await expect(save()).resolves.toBe("UNCHANGED");
      await expect(
        saveVerifiedLexemeMapping(db, "fixture-a", incoming, second),
      ).rejects.toThrow(LexemeMappingConflict);
      expect(await resolve()).toEqual({ status: "MATCHED", lexemeId: first.lexemeId });
      await expect(
        saveVerifiedLexemeMapping(db, "fixture-b", incoming, second),
      ).resolves.toBe("CREATED");
      await expect(
        saveVerifiedLexemeMapping(
          db,
          "fixture-b",
          { ...incoming, lexemeKey: "row-2" },
          first,
        ),
      ).resolves.toBe("CREATED");
      await expect(
        saveVerifiedLexemeMapping(db, "unknown", incoming, first),
      ).rejects.toThrow(LexemeMappingConflict);
      expect(
        await resolveStoredLexeme(db, "fixture-a", { ...incoming, lemma: "Vix" }),
      ).toEqual({ status: "CONFLICT", reason: "SOURCE_LEMMA_CHANGED" });
      await db.query("UPDATE lexeme SET lemma='other' WHERE id=-8801");
      expect(await resolve()).toEqual({
        status: "CONFLICT",
        reason: "CANONICAL_LEMMA_CHANGED",
      });
      await expect(save()).rejects.toThrow(LexemeMappingConflict);
      expect(
        (
          await db.query(
            "SELECT FROM lexeme_source_identity WHERE source_document_id=-8801",
          )
        ).rowCount,
      ).toBe(1);
    } finally {
      await db.query("ROLLBACK");
      await db.end();
    }
  },
);

// Committed fixtures are confined to the throwaway container from db:check.
it.skipIf(
  !process.env.TEST_DATABASE_URL ||
    process.env.TEST_DATABASE_URL !== process.env.M15_DISPOSABLE_URL,
)("keeps exactly one winning identity when independent reviewers race", async () => {
  const a = testConnection();
  const b = testConnection();
  await a.connect();
  await b.connect();
  try {
    await a.query(`INSERT INTO source_document(id,source_key,title) VALUES (-8810,'fixture-race','Synthetic');
      INSERT INTO lexeme(id,language_code,lemma,part_of_speech) VALUES
        (-8810,'la','uix','ADVERB'),(-8811,'la','uix','ADVERB');`);
    const targets = [-8810, -8811].map((id) => ({
      lexemeId: BigInt(id),
      reviewedLemma: "uix",
    }));
    const results = await Promise.allSettled(
      [a, b].map((db, index) =>
        saveVerifiedLexemeMapping(db, "fixture-race", incoming, targets[index]),
      ),
    );
    const winner = results.findIndex((result) => result.status === "fulfilled");
    expect(winner).toBeGreaterThanOrEqual(0);
    expect(results[1 - winner]).toMatchObject({
      status: "rejected",
      reason: expect.any(LexemeMappingConflict),
    });
    expect(await resolveStoredLexeme(a, "fixture-race", incoming)).toEqual({
      status: "MATCHED",
      lexemeId: targets[winner].lexemeId,
    });
  } finally {
    await Promise.all([a.end(), b.end()]);
  }
});

it.skipIf(!process.env.TEST_DATABASE_URL)(
  "resolves both import versions against forms of the verified lexeme only",
  async () => {
    const db = testConnection();
    await db.connect();
    try {
      await db.query(`BEGIN;
      INSERT INTO source_document(id,source_key,title) VALUES (-8830,'fixture-forms','Synthetic');
      INSERT INTO lexeme(id,language_code,lemma,part_of_speech) VALUES
        (-8830,'la','uix','ADVERB'), (-8831,'la','uix','ADVERB');
      INSERT INTO word_form(id,lexeme_id,surface_form,search_form,features,origin,source_reference,review_status)
      VALUES (-8830,-8830,'Vīx','vix','{"Degree":"Pos"}','IMPORTED','fixture','PENDING'),
             (-8831,-8831,'Vīx','vix','{"Degree":"Cmp"}','IMPORTED','fixture','APPROVED');`);
      const form = {
        formKey: "a",
        surfaceForm: "Vīx",
        features: { Degree: "Pos" },
        origin: "IMPORTED",
        sourceReference: "fixture",
      } as const;
      const entry = {
        ...incoming,
        sourceReference: "fixture",
        principalParts: [],
        senses: [{ senseKey: "s", gloss: "fixture", sourceReference: "fixture" }],
        wordForms: [
          form,
          { ...form, formKey: "b", features: { Degree: "Cmp" as const } },
        ],
      };
      expect(await resolveStoredWordForms(db, "fixture-forms", entry)).toEqual({
        status: "BLOCKED",
        reason: "UNRESOLVED_LEXEME",
      });
      await saveVerifiedLexemeMapping(db, "fixture-forms", incoming, {
        lexemeId: BigInt(-8830),
        reviewedLemma: "uix",
      });
      const expected = {
        status: "RESOLVED",
        lexemeId: BigInt(-8830),
        forms: [
          {
            status: "MATCHED",
            formKey: "a",
            wordFormId: BigInt(-8830),
            reviewStatus: "PENDING",
          },
          { status: "NEW", formKey: "b" },
        ],
      };
      expect(await resolveStoredWordForms(db, "fixture-forms", entry)).toEqual(
        expected,
      );
      expect(
        await resolveStoredWordForms(db, "fixture-forms", {
          ...entry,
          senses: [{ senseKey: "s", sourceReference: "fixture", glosses: [] }],
        }),
      ).toEqual(expected);
    } finally {
      await db.query("ROLLBACK");
      await db.end();
    }
  },
);
