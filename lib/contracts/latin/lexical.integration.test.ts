import { normalizeLatinLemma } from "../../latin/word-form";
import { Client } from "pg";
import { expect, it } from "vitest";
import { z } from "zod";
import { inherentFeaturesV1, wordFormFeaturesV1 } from "./lexical";

it.skipIf(!process.env.TEST_DATABASE_URL)(
  "checks synthetic feature bundles against migrated constraints",
  async () => {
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
    const db = new Client({ connectionString: url.href });
    await db.connect();
    try {
      await db.query(`BEGIN;
      INSERT INTO lexeme(id, language_code, lemma, part_of_speech)
      VALUES (-811, 'la', 'synthetic', 'NOUN')`);
      for (const lemma of ["Vīrtus", "uirtus", "Jūs", "ius", "Xā", "Xā  Test"]) {
        const { rows } = await db.query(
          "UPDATE lexeme SET lemma=$1, search_lemma='stale' WHERE id=-811 RETURNING lemma, search_lemma",
          [lemma],
        );
        expect(rows).toEqual([{ lemma, search_lemma: normalizeLatinLemma(lemma) }]);
      }
      const schema = z.toJSONSchema(wordFormFeaturesV1);
      async function check(kind: "form" | "inherent", bundle: unknown, valid: boolean) {
        const form = kind === "form";
        const contract = form ? wordFormFeaturesV1 : inherentFeaturesV1;
        expect(contract.safeParse(bundle).success).toBe(valid);
        const args = [JSON.stringify(bundle)];
        if (form) {
          const { rows } = await db.query(
            "SELECT jsonb_matches_schema($1::json,$2::jsonb) AS ok",
            [JSON.stringify(schema), ...args],
          );
          expect(rows[0].ok).toBe(valid);
        }
        await db.query("SAVEPOINT fixture");
        const write = form
          ? db.query(
              `INSERT INTO word_form(id,lexeme_id,surface_form,search_form,features,origin,source_reference)
          VALUES(-811,-811,'synthetic','synthetic',$1,'IMPORTED','fixture')`,
              args,
            )
          : db.query("UPDATE lexeme SET inherent_features=$1 WHERE id=-811", args);
        if (valid) await expect(write).resolves.toMatchObject({ rowCount: 1 });
        else
          await expect(write).rejects.toMatchObject({
            code: "23514",
            constraint: form
              ? "word_form_features_schema_chk"
              : expect.stringMatching(
                  /^lexeme_inherent_(features_schema|scalar_v2)_chk$/,
                ),
          });
        await db.query("ROLLBACK TO fixture");
      }
      for (const [name, field] of Object.entries(wordFormFeaturesV1.shape)) {
        for (const value of field.unwrap().options)
          await check("form", { [name]: value }, true);
        await check("form", { [name]: "unknown" }, false);
      }
      await check("form", {}, true);
      await check("form", { Case: "Nom", Number: "Sing" }, true);
      await check("form", { Unknown: true }, false);
      await check("form", { Person: 1 }, false);
      await check(
        "inherent",
        { syntheticFeature: false, count: 0, label: "test" },
        true,
      );
      await check("inherent", { lwnMorphology: "v1spid--1-" }, true);
      for (const value of [
        [],
        { syntheticFeature: null },
        { syntheticFeature: [] },
        { syntheticFeature: {} },
        { SyntheticFeature: true },
        { numberRestriction: "BOTH" },
        { lwnMorphology: false },
        { lwnMorphology: " " },
        { lwnmorphology: "test" },
        { tense: "Pres" },
        { Gender: "Masc" },
        { irregular: true },
        { pronoun_type: "PERSONAL" },
      ]) {
        await check("inherent", value, false);
      }
    } finally {
      await db.query("ROLLBACK");
      await db.end();
    }
  },
);
