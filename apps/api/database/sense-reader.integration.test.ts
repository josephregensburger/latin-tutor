import { Client } from "pg";
import { expect, it } from "vitest";
import { createSenseReader } from "./sense-reader";

it.skipIf(!process.env.TEST_DATABASE_URL)(
  "preserves independent sense and gloss evidence across synthetic homographs",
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
          (-9251,'la','fixture','NOUN'),(-9252,'en','fixture','NOUN');
        INSERT INTO lexical_sense(id,lexeme_id,label,review_status) VALUES
          (-9263,-9251,NULL,'PENDING'),(-9262,-9251,'second','APPROVED'),
          (-9261,-9252,NULL,'PENDING');
        INSERT INTO lexical_gloss(id,sense_id,language_code,gloss,review_status) VALUES
          (-9274,-9263,'en','fixture','APPROVED'),(-9273,-9263,'und','legacy','PENDING'),
          (-9272,-9262,'en','fixture','REJECTED'),(-9271,-9261,'en','fixture','PENDING');
        INSERT INTO source_document(id,source_key,title) VALUES
          (9007199254740993,'reader-fixture','Synthetic');
        INSERT INTO lexical_sense_source(sense_id,source_document_id,source_reference)
          VALUES (-9263,9007199254740993,'sense');
        INSERT INTO lexical_gloss_source(gloss_id,source_reference)
          VALUES (-9274,'first'),(-9274,'second');`);
      const reader = createSenseReader(db);
      const sense = await reader.findSenseById(BigInt("-9263"));
      expect(sense).toEqual({
        id: BigInt("-9263"),
        lexemeId: BigInt("-9251"),
        label: null,
        definition: null,
        reviewStatus: "PENDING",
        sources: [
          { sourceDocumentId: BigInt("9007199254740993"), sourceReference: "sense" },
        ],
      });
      expect(await reader.findSensesByLexeme(BigInt("-9251"))).toEqual([
        sense,
        expect.objectContaining({ id: BigInt("-9262"), sources: [] }),
      ]);
      const gloss = await reader.findGlossById(BigInt("-9274"));
      expect(gloss).toMatchObject({
        id: BigInt("-9274"),
        senseId: BigInt("-9263"),
        reviewStatus: "APPROVED",
        sources: [
          { sourceDocumentId: null, sourceReference: "first" },
          { sourceDocumentId: null, sourceReference: "second" },
        ],
      });
      expect(await reader.findGlossesBySense(BigInt("-9263"))).toEqual([
        gloss,
        expect.objectContaining({ languageCode: "und" }),
      ]);
      expect(
        await reader.findGlossesBySense(BigInt("-9263"), { languageCode: "en" }),
      ).toEqual([gloss]);
      const query = { gloss: "fixture" };
      const rejected = await reader.findGlossById(BigInt("-9272"));
      expect(await reader.searchGlosses(query)).toEqual([gloss, rejected]);
      expect(await reader.searchGlosses({ ...query, limit: 1, offset: 1 })).toEqual([
        rejected,
      ]);
      expect(
        await reader.searchGlosses({ ...query, reviewStatus: "APPROVED" }),
      ).toEqual([gloss]);
      expect(await reader.searchGlosses({ gloss: "Fixture" })).toEqual([]);
      expect(await reader.findSenseById(BigInt("-9261"))).toBeNull();
      expect(await reader.findGlossById(BigInt("-9271"))).toBeNull();
      expect(await reader.findSensesByLexeme(BigInt("-9999"))).toEqual([]);
    } finally {
      await db.query("ROLLBACK");
      await db.end();
    }
  },
);
