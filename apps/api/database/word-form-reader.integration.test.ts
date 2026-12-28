import { Client } from "pg";
import { expect, it } from "vitest";
import { createWordFormReader } from "./word-form-reader";

it.skipIf(!process.env.TEST_DATABASE_URL)(
  "retains synthetic alternate analyses and spelling collisions across Latin lexemes",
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
        INSERT INTO lexeme(id,language_code,lemma,part_of_speech) VALUES
          (-9453,'la','fixture','NOUN'),(-9452,'la','fixture','NOUN'),(-9451,'en','fixture','NOUN');
        INSERT INTO word_form(id,lexeme_id,surface_form,search_form,features,origin,source_reference,review_status) VALUES
          (-9464,-9453,'Jūsa','jusa','{"Case":"Nom","Number":"Plur"}','IMPORTED','synthetic','APPROVED'),
          (-9463,-9453,'Jūsa','jusa','{"Case":"Acc","Number":"Plur"}','MANUAL','synthetic','PENDING'),
          (-9462,-9452,'jusa','jusa','{"Case":"Nom","Number":"Sing"}','GENERATED','synthetic','REJECTED'),
          (-9461,-9451,'Jūsa','jusa','{"Case":"Nom"}','MANUAL','synthetic','PENDING');`);
      const reader = createWordFormReader(db);
      const lexemeId = BigInt(-9453);
      const first = await reader.findFormById(BigInt(-9464));
      expect(first).toEqual({
        id: BigInt(-9464),
        lexemeId,
        surfaceForm: "Jūsa",
        features: { Case: "Nom", Number: "Plur" },
        origin: "IMPORTED",
        sourceReference: "synthetic",
        reviewStatus: "APPROVED",
      });
      const second = await reader.findFormById(BigInt(-9463));
      const third = await reader.findFormById(BigInt(-9462));
      expect(await reader.findFormsByLexeme(lexemeId)).toEqual([first, second]);
      expect(
        await reader.findFormsByLexeme(lexemeId, { features: { Case: "Acc" } }),
      ).toEqual([second]);
      expect(await reader.search({ surfaceForm: "Jūsa" })).toEqual([first, second]);
      expect(await reader.search({ surfaceForm: "JUSA" })).toEqual([]);
      const query = { surfaceForm: " JŪSA ", matchMode: "NORMALIZED" } as const;
      expect(await reader.search(query)).toEqual([first, second, third]);
      expect(
        await reader.search({ ...query, features: { Case: "Nom", Number: "Sing" } }),
      ).toEqual([third]);
      expect(await reader.search({ ...query, reviewStatus: "APPROVED" })).toEqual([
        first,
      ]);
      expect(await reader.search({ ...query, limit: 1, offset: 1 })).toEqual([second]);
      expect(await reader.search({ ...query, surfaceForm: "iusa" })).toEqual([]);
      expect(await reader.findFormById(BigInt(-9461))).toBeNull();
      expect(await reader.findFormsByLexeme(BigInt(-9451))).toEqual([]);
    } finally {
      await db.query("ROLLBACK");
      await db.end();
    }
  },
);
