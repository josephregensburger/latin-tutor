import { Client } from "pg";
import { expect, it } from "vitest";
import { createCurriculumVocabularyReader } from "./curriculum-reader";

it.skipIf(!process.env.TEST_DATABASE_URL)(
  "keeps synthetic Latin selections scoped to course, list, ordinal and sense",
  async () => {
    const url = new URL(process.env.TEST_DATABASE_URL!);
    if (
      url.username !== "latin_test" ||
      !/^\/[a-z0-9_]+_test$/.test(url.pathname) ||
      url.search ||
      url.hash ||
      url.protocol !== "postgresql:"
    )
      throw new Error("Expected an isolated test database");
    const db = new Client({ connectionString: url.href });
    await db.connect();
    try {
      await db.query(`BEGIN;
 INSERT INTO course_run(id,course_key,name,academic_year,language_code) VALUES
 (-9711,'synthetic-a','Fixture','synthetic','la'),(-9712,'synthetic-b','Fixture','synthetic','la'),
 (-9713,'synthetic-c','Fixture','synthetic','en');
 INSERT INTO source_document(id,source_key,title) VALUES (9007199254741993,'synthetic-list','Fixture');
 INSERT INTO curriculum_list(id,course_run_id,language_code,list_key,title,kind,source_document_id,source_locator,textbook_page) VALUES
 (-9721,-9711,'la','shared','Fixture','PRONOUNS',9007199254741993,'fixture locator','iii'),
 (-9722,-9712,'la','shared','Empty','VOCABULARY',NULL,NULL,NULL),
 (-9723,-9713,'en','shared','Excluded','OTHER',NULL,NULL,NULL);
 INSERT INTO lexeme(id,language_code,lemma,part_of_speech) VALUES (-9731,'la','fixture','ADVERB'),(-9732,'la','fixture','PREPOSITION');
 INSERT INTO lexical_sense(id,lexeme_id,label) VALUES (-9741,-9731,'one'),(-9742,-9731,'two'),(-9743,-9732,'other');
 INSERT INTO lexical_gloss(id,sense_id,language_code,gloss) VALUES
 (9007199254741995,-9741,'en','fixture'),(-9752,-9741,'en','second'),(-9753,-9742,'en','third'),(-9754,-9743,'en','fourth');
 INSERT INTO curriculum_list_member(list_id,ordinal,language_code,lexeme_id,source_text) VALUES
 (-9721,7,'la',-9731,NULL),(-9721,3,'la',-9731,'xā'),(-9721,9,'la',-9731,NULL);
 INSERT INTO curriculum_list_member_lexeme(list_id,ordinal,language_code,lexeme_id) VALUES
 (-9721,7,'la',-9731),(-9721,3,'la',-9731),(-9721,9,'la',-9731),(-9721,3,'la',-9732);
 SET CONSTRAINTS member_required_link_fk IMMEDIATE;
 INSERT INTO curriculum_list_member_sense(list_id,ordinal,lexeme_id,sense_id) VALUES
 (-9721,3,-9731,-9741),(-9721,3,-9731,-9742),(-9721,7,-9731,-9741),(-9721,3,-9732,-9743);
 INSERT INTO curriculum_list_member_gloss(list_id,ordinal,sense_id,gloss_id) VALUES
 (-9721,3,-9741,9007199254741995),(-9721,3,-9741,-9752),(-9721,3,-9742,-9753),(-9721,3,-9743,-9754);`);
      const reader = createCurriculumVocabularyReader(db);
      const lookup = (courseKey: string, listKey = "shared") =>
        reader.findByKey({ courseKey, listKey });
      const lexemeId = BigInt(-9731);
      expect(await lookup("synthetic-a")).toEqual({
        id: BigInt(-9721),
        courseRunId: BigInt(-9711),
        courseKey: "synthetic-a",
        listKey: "shared",
        languageCode: "la",
        title: "Fixture",
        kind: "PRONOUNS",
        textbookPage: "iii",
        sourceDocumentId: BigInt("9007199254741993"),
        sourceLocator: "fixture locator",
        members: [
          {
            ordinal: 3,
            sourceText: "xā",
            lexemes: [
              {
                lexemeId: BigInt(-9732),
                selections: [{ senseId: BigInt(-9743), glossIds: [BigInt(-9754)] }],
              },
              {
                lexemeId,
                selections: [
                  { senseId: BigInt(-9742), glossIds: [BigInt(-9753)] },
                  {
                    senseId: BigInt(-9741),
                    glossIds: [BigInt(-9752), BigInt("9007199254741995")],
                  },
                ],
              },
            ],
          },
          {
            ordinal: 7,
            sourceText: null,
            lexemes: [
              { lexemeId, selections: [{ senseId: BigInt(-9741), glossIds: [] }] },
            ],
          },
          { ordinal: 9, sourceText: null, lexemes: [{ lexemeId, selections: [] }] },
        ],
      });
      expect(await lookup("synthetic-b")).toMatchObject({
        members: [],
        sourceDocumentId: null,
        sourceLocator: null,
        textbookPage: null,
      });
      expect(await lookup("synthetic-c")).toBeNull();
      expect(await lookup("synthetic-a", "missing")).toBeNull();
    } finally {
      await db.query("ROLLBACK");
      await db.end();
    }
  },
);
