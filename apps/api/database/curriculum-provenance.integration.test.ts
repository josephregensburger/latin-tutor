import { Client } from "pg";
import { expect, it } from "vitest";
import { eligibleRecallGlosses } from "../../../lib/lexical/eligibility";
import { createCurriculumVocabularyReader } from "./curriculum-reader";
import { readLexicalEntryInTransaction } from "./lexical-entry-reader";
import { createSourceReader } from "./source-reader";

it.skipIf(!process.env.TEST_DATABASE_URL)(
  "traces a synthetic list to independent citations and restricts recall to each position's approved glosses",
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
      await db.query(`BEGIN ISOLATION LEVEL REPEATABLE READ;
   INSERT INTO course_run(id,course_key,name,academic_year,language_code)
     VALUES (-9910,'trace-course','Fixture','synthetic','la');
   INSERT INTO source_document(id,source_key,title,revision) VALUES
     (-9911,'trace-list','Synthetic list',NULL),
     (-9912,'trace-dictionary','Synthetic dictionary','rev-2');
   INSERT INTO curriculum_list
     (id,course_run_id,language_code,list_key,title,kind,source_document_id,source_locator)
     VALUES (-9920,-9910,'la','trace','Synthetic','VOCABULARY',-9911,'section A');
   INSERT INTO lexeme(id,language_code,lemma,part_of_speech)
     VALUES (-9930,'la','fixture','NOUN');
   INSERT INTO latin_noun(lexeme_id,gender,number_restriction)
     VALUES (-9930,'COMMON','BOTH');
   INSERT INTO lexeme_source_identity
     (source_document_id,source_lexeme_key,lexeme_id,source_lemma,reviewed_lemma)
     VALUES (-9912,'entry',-9930,'fixture','fixture');
   INSERT INTO lexical_sense(id,lexeme_id,review_status)
     VALUES (-9940,-9930,'APPROVED');
   INSERT INTO lexical_sense_source(sense_id,source_document_id,source_reference)
     VALUES (-9940,-9912,'entry citation');
   INSERT INTO lexical_gloss(id,sense_id,language_code,gloss,review_status) VALUES
     (-9951,-9940,'en','selected','APPROVED'),
     (-9952,-9940,'en','alternative','APPROVED'),
     (-9953,-9940,'en','awaiting review','PENDING'),
     (-9954,-9940,'en','uncited','APPROVED');
   INSERT INTO lexical_gloss_source(gloss_id,source_document_id,source_reference) VALUES
     (-9951,-9911,'row A'),(-9952,-9912,'alternative citation'),(-9953,-9911,'row B');
   INSERT INTO curriculum_list_member(list_id,ordinal,language_code,lexeme_id)
     VALUES (-9920,1,'la',-9930),(-9920,3,'la',-9930),(-9920,4,'la',-9930);
   INSERT INTO curriculum_list_member_lexeme(list_id,ordinal,language_code,lexeme_id)
     VALUES (-9920,1,'la',-9930),(-9920,3,'la',-9930),(-9920,4,'la',-9930);
   SET CONSTRAINTS member_required_link_fk IMMEDIATE;
   INSERT INTO curriculum_list_member_sense(list_id,ordinal,lexeme_id,sense_id)
     VALUES (-9920,1,-9930,-9940),(-9920,3,-9930,-9940),(-9920,4,-9930,-9940);
   INSERT INTO curriculum_list_member_gloss(list_id,ordinal,sense_id,gloss_id) VALUES
     (-9920,1,-9940,-9951),(-9920,1,-9940,-9953),(-9920,1,-9940,-9954),
     (-9920,3,-9940,-9952);`);

      const list = await createCurriculumVocabularyReader(db).findByKey({
        courseKey: "trace-course",
        listKey: "trace",
      });
      if (!list || list.sourceDocumentId === null)
        throw new Error("Missing synthetic list provenance");
      const result = await readLexicalEntryInTransaction(
        db,
        list.members[0].lexemes[0].lexemeId,
      );
      if (result.status !== "FOUND") throw new Error("Missing synthetic lexical entry");
      const { entry } = result;
      const sources = createSourceReader(db);
      const citations = entry.senses.flatMap((sense) => [
        ...sense.sources,
        ...sense.glosses.flatMap((gloss) => gloss.sources),
      ]);
      const documents = await sources.findDocumentsByIds([
        list.sourceDocumentId,
        ...citations.flatMap((citation) =>
          citation.sourceDocumentId === null ? [] : [citation.sourceDocumentId],
        ),
      ]);
      const byId = new Map(documents.map((doc) => [doc.id, doc]));
      expect(byId.get(list.sourceDocumentId)?.sourceKey).toBe("trace-list");
      expect(list.sourceLocator).toBe("section A");
      const dictionary = documents.find((doc) => doc.sourceKey === "trace-dictionary");
      if (!dictionary) throw new Error("Missing dictionary citation");
      expect(dictionary.revision).toBe("rev-2");
      expect(entry.senses[0].sources).toEqual([
        { sourceDocumentId: dictionary.id, sourceReference: "entry citation" },
      ]);
      expect(await sources.findEntriesByLexeme(entry.lexeme.id)).toMatchObject([
        { sourceDocumentId: dictionary.id, lexemeKey: "entry", senses: [] },
      ]);

      const recall = list.members.map((member) => {
        expect(member.lexemes).toHaveLength(1);
        expect(member.lexemes[0].lexemeId).toBe(entry.lexeme.id);
        const glosses = entry.senses.flatMap((sense) =>
          eligibleRecallGlosses(sense, sense.glosses, "en", {
            kind: "curriculum",
            selections: member.lexemes[0].selections,
          }),
        );
        return {
          ordinal: member.ordinal,
          answers: glosses.map((gloss) => ({
            text: gloss.gloss,
            sources: gloss.sources,
          })),
        };
      });
      expect(recall).toEqual([
        {
          ordinal: 1,
          answers: [
            {
              text: "selected",
              sources: [
                { sourceDocumentId: list.sourceDocumentId, sourceReference: "row A" },
              ],
            },
          ],
        },
        {
          ordinal: 3,
          answers: [
            {
              text: "alternative",
              sources: [
                {
                  sourceDocumentId: dictionary.id,
                  sourceReference: "alternative citation",
                },
              ],
            },
          ],
        },
        { ordinal: 4, answers: [] },
      ]);
    } finally {
      await db.query("ROLLBACK");
      await db.end();
    }
  },
);
