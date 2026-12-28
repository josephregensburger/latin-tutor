import { Client } from "pg";
import { expect, it } from "vitest";
import { senseReviewFingerprint } from "../../../lib/lexical/sense-resolution";
import {
  resolveStoredGlosses,
  resolveStoredSense,
  saveVerifiedSenseMapping,
  SenseMappingConflict,
} from "./sense-source-identity";

const input = {
  sourceKey: "synthetic-senses",
  entry: {
    lexemeKey: "entry",
    lemma: "synthetic",
    classification: {
      partOfSpeech: "ADVERB" as const,
      irregular: false,
      comparisonAvailability: "NONE" as const,
    },
    inherentFeatures: {},
  },
  sense: {
    senseKey: "one",
    sourceReference: "fixture",
    glosses: [
      {
        glossKey: "g",
        languageCode: "en",
        gloss: "example",
        sourceReference: "fixture",
      },
    ],
  },
};
const reviewedEvidence = senseReviewFingerprint(input.sense, {
  label: null,
  definition: null,
});
const review = { senseId: BigInt(-8901), reviewedEvidence };

function connection() {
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

const fixtures = `
  INSERT INTO source_document(id,source_key,title) VALUES
    (-8901,'synthetic-senses','Synthetic'),(-8902,'synthetic-other','Other');
  INSERT INTO lexeme(id,language_code,lemma,part_of_speech) VALUES
    (-8901,'la','synthetic','ADVERB'),(-8902,'la','synthetic','ADVERB');
  INSERT INTO lexeme_source_identity(source_document_id,source_lexeme_key,lexeme_id,source_lemma,reviewed_lemma)
    VALUES (-8901,'entry',-8901,'synthetic','synthetic'),(-8902,'entry',-8901,'synthetic','synthetic');
  INSERT INTO lexical_sense(id,lexeme_id) VALUES (-8901,-8901),(-8902,-8901),(-8903,-8902);
  INSERT INTO lexical_gloss(id,sense_id,language_code,gloss) VALUES
    (-8901,-8901,'en','example'),(-8902,-8902,'en','example');`;

it.skipIf(!process.env.TEST_DATABASE_URL)(
  "persists only reviewed source senses under the correct lexeme",
  async () => {
    const db = connection();
    await db.connect();
    try {
      await db.query("BEGIN");
      await db.query(fixtures);
      expect(await resolveStoredSense(db, input)).toMatchObject({
        status: "AMBIGUOUS",
        candidates: [
          { senseId: BigInt(-8902), sharedGlossIds: [BigInt(-8902)] },
          { senseId: BigInt(-8901), sharedGlossIds: [BigInt(-8901)] },
        ],
      });
      expect(await resolveStoredGlosses(db, input)).toEqual({
        status: "BLOCKED",
        reason: "UNRESOLVED_SENSE",
      });
      const save = () => saveVerifiedSenseMapping(db, input, review);
      await expect(
        saveVerifiedSenseMapping(db, input, { ...review, reviewedEvidence: "stale" }),
      ).rejects.toThrow("EVIDENCE_CHANGED");
      await expect(save()).resolves.toBe("CREATED");
      await expect(save()).resolves.toBe("UNCHANGED");
      expect(await resolveStoredGlosses(db, input)).toEqual({
        status: "RESOLVED",
        senseId: review.senseId,
        glosses: [
          {
            glossKey: "g",
            status: "MATCHED",
            glossId: BigInt(-8901),
            reviewStatus: "PENDING",
          },
        ],
      });
      const revised = {
        ...input,
        sense: {
          ...input.sense,
          glosses: [{ ...input.sense.glosses[0], gloss: "revised" }],
        },
      };
      expect(await resolveStoredGlosses(db, revised)).toEqual({
        status: "BLOCKED",
        reason: "UNRESOLVED_SENSE",
      });
      await expect(
        saveVerifiedSenseMapping(db, input, { ...review, senseId: BigInt(-8902) }),
      ).rejects.toThrow("DIFFERENT_TARGET");
      expect(
        await resolveStoredSense(db, { ...input, sourceKey: "unknown" }),
      ).toMatchObject({ status: "BLOCKED" });
      const other = { ...input, sourceKey: "synthetic-other" };
      expect((await resolveStoredSense(db, other)).status).toBe("AMBIGUOUS");
      await expect(saveVerifiedSenseMapping(db, other, review)).resolves.toBe(
        "CREATED",
      );
      const relocated = {
        ...input,
        sense: { ...input.sense, sourceReference: "other page" },
      };
      expect(await resolveStoredSense(db, relocated)).toEqual({
        status: "MATCHED",
        senseId: review.senseId,
      });
      const changed = { ...input, sense: { ...input.sense, definition: "changed" } };
      expect(await resolveStoredSense(db, changed)).toEqual({
        status: "CONFLICT",
        reason: "EVIDENCE_CHANGED",
      });
      await db.query("UPDATE lexical_sense SET label='changed' WHERE id=-8901");
      await expect(save()).rejects.toThrow("EVIDENCE_CHANGED");
      expect(
        (await db.query("SELECT review_status FROM lexical_sense WHERE id=-8901")).rows,
      ).toEqual([{ review_status: "PENDING" }]);

      for (const [lexeme, sense, constraint] of [
        [-8901, -8903, "sense_identity_target_fk"],
        [-8902, -8903, "sense_identity_entry_fk"],
        [-8901, -8901, "sense_identity_evidence_chk"],
      ] as const) {
        await db.query("SAVEPOINT invalid");
        await expect(
          db.query(
            `INSERT INTO lexical_sense_source_identity
        (source_document_id,source_lexeme_key,source_sense_key,lexeme_id,sense_id,reviewed_evidence)
        VALUES(-8901,'entry','invalid',$1,$2,$3)`,
            [lexeme, sense, sense === -8901 ? "bad" : reviewedEvidence],
          ),
        ).rejects.toMatchObject({ constraint });
        await db.query("ROLLBACK TO invalid");
      }
    } finally {
      await db.query("ROLLBACK");
      await db.end();
    }
  },
);

it.skipIf(
  !process.env.TEST_DATABASE_URL ||
    process.env.TEST_DATABASE_URL !== process.env.M15_DISPOSABLE_URL,
)("prevents concurrent reviewers from replacing a chosen sense", async () => {
  const a = connection();
  const b = connection();
  await a.connect();
  await b.connect();
  try {
    await a.query(fixtures);
    const results = await Promise.allSettled(
      [a, b].map((db, index) =>
        saveVerifiedSenseMapping(db, input, {
          senseId: BigInt(-8901 - index),
          reviewedEvidence,
        }),
      ),
    );
    const winner = results.findIndex((result) => result.status === "fulfilled");
    expect(winner).toBeGreaterThanOrEqual(0);
    expect(results[1 - winner]).toMatchObject({
      status: "rejected",
      reason: expect.any(SenseMappingConflict),
    });
    expect(await resolveStoredSense(a, input)).toEqual({
      status: "MATCHED",
      senseId: BigInt(-8901 - winner),
    });
  } finally {
    await Promise.all([a.end(), b.end()]);
  }
});
