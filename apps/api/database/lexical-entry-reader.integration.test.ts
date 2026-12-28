import { Pool } from "pg";
import { expect, it } from "vitest";
import {
  createLexicalEntryReader,
  readLexicalEntryInTransaction,
} from "./lexical-entry-reader";

it.skipIf(!process.env.TEST_DATABASE_URL)(
  "loads a synthetic entry without losing links, review states or incomplete senses",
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
    const pool = new Pool({ connectionString: url.href, max: 2 });
    const db = await pool.connect();
    try {
      await db.query(`BEGIN ISOLATION LEVEL REPEATABLE READ;
        INSERT INTO lexeme(id,language_code,lemma,part_of_speech) VALUES
          (-9551,'la','fixture','NOUN'),(-9552,'la','fixture','NOUN'),(-9553,'la','fixture','NOUN');
        INSERT INTO latin_noun(lexeme_id,gender,number_restriction)
          VALUES (-9551,'COMMON','BOTH'),(-9553,'COMMON','BOTH');
        INSERT INTO lexical_sense(id,lexeme_id) VALUES (-9562,-9551),(-9561,-9551),(-9560,-9553);
        INSERT INTO lexical_gloss(sense_id,language_code,gloss,review_status) VALUES
          (-9562,'en','first','APPROVED'),(-9562,'fr','second','REJECTED'),(-9560,'en','other','PENDING');
        INSERT INTO word_form(id,lexeme_id,surface_form,search_form,features,origin,source_reference)
          VALUES (-9571,-9551,'fixture','fixture','{"Case":"Nom"}','MANUAL','synthetic');
        INSERT INTO principal_part_role(id,language_code,part_of_speech,code,description)
          VALUES (-9581,'la','NOUN','TEST_ENTRY','Synthetic');
        INSERT INTO principal_part(lexeme_id,language_code,part_of_speech,role_id,ordinal,citation_text,word_form_id)
          VALUES (-9551,'la','NOUN',-9581,1,'fixture',-9571);`);
      const id = BigInt(-9551);
      const reader = createLexicalEntryReader(pool);
      expect(await reader.findById(id)).toEqual({ status: "NOT_FOUND" });
      await expect(reader.findById(BigInt(2) ** BigInt(64))).rejects.toThrow();
      expect(await reader.findById(id)).toEqual({ status: "NOT_FOUND" });
      expect(await readLexicalEntryInTransaction(db, BigInt(-9552))).toMatchObject({
        status: "UNCLASSIFIED",
        identity: { id: BigInt(-9552) },
      });
      const result = await readLexicalEntryInTransaction(db, id);
      expect(result).toMatchObject({
        status: "FOUND",
        entry: {
          lexeme: { id, classification: { partOfSpeech: "NOUN" } },
          senses: [
            {
              id: BigInt(-9562),
              reviewStatus: "PENDING",
              glosses: [
                { gloss: "first", reviewStatus: "APPROVED" },
                { gloss: "second", reviewStatus: "REJECTED" },
              ],
            },
            { id: BigInt(-9561), glosses: [] },
          ],
          principalParts: [
            { part: { wordFormId: BigInt(-9571) }, role: { code: "TEST_ENTRY" } },
          ],
          wordForms: [{ id: BigInt(-9571), features: { Case: "Nom" } }],
        },
      });
      expect(await readLexicalEntryInTransaction(db, BigInt(-9553))).toMatchObject({
        status: "FOUND",
        entry: {
          principalParts: [],
          wordForms: [],
          senses: [{ glosses: [{ gloss: "other" }] }],
        },
      });
    } finally {
      await db.query("ROLLBACK");
      db.release();
      await pool.end();
    }
  },
);
