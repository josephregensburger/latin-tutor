import type { Client, Pool, PoolClient } from "pg";
import { z } from "zod";
import {
  curriculumKeyV1,
  curriculumVocabularyV2,
  type CurriculumVocabularyReader,
} from "../../../lib/contracts/vocabulary/curriculum-reader";

// PostgreSQL bigint values must cross the JSON boundary as decimal strings.
const databaseId = z
  .string()
  .regex(/^-?\d+$/)
  .transform((value) => BigInt(value));
const member = curriculumVocabularyV2.shape.members.element;
const link = member.shape.lexemes.element;
const selection = link.shape.selections.element;
const linkRow = link.extend({
  lexemeId: databaseId,
  selections: z.array(
    selection.extend({ senseId: databaseId, glossIds: z.array(databaseId) }),
  ),
});
const row = curriculumVocabularyV2
  .extend({
    id: databaseId,
    courseRunId: databaseId,
    sourceDocumentId: databaseId.nullable(),
    members: z.array(member.extend({ lexemes: z.array(linkRow) })),
  })
  .pipe(curriculumVocabularyV2);

// Correlate on the exact list position, even when a lexeme occurs repeatedly.
const query = `
 SELECT l.id::text, l.course_run_id::text AS "courseRunId", c.course_key AS "courseKey",
   l.language_code AS "languageCode", l.list_key AS "listKey", l.title, l.kind,
   l.textbook_page AS "textbookPage", l.source_document_id::text AS "sourceDocumentId",
   l.source_locator AS "sourceLocator",
   ARRAY(SELECT json_build_object(
     'ordinal', m.ordinal, 'sourceText', m.source_text,
     'lexemes', ARRAY(SELECT json_build_object(
       'lexemeId', link.lexeme_id::text,
       'selections', ARRAY(SELECT json_build_object(
         'senseId', s.sense_id::text,
         'glossIds', ARRAY(SELECT g.gloss_id::text
           FROM curriculum_list_member_gloss g
           WHERE g.list_id = s.list_id AND g.ordinal = s.ordinal AND g.sense_id = s.sense_id
           ORDER BY g.gloss_id)
         ) FROM curriculum_list_member_sense s
         WHERE s.list_id = link.list_id AND s.ordinal = link.ordinal
           AND s.lexeme_id = link.lexeme_id
         ORDER BY s.sense_id)
       ) FROM curriculum_list_member_lexeme link
       WHERE link.list_id = m.list_id AND link.ordinal = m.ordinal
       ORDER BY link.lexeme_id)
     ) FROM curriculum_list_member m WHERE m.list_id = l.id ORDER BY m.ordinal
   ) AS members
 FROM curriculum_list l JOIN course_run c ON c.id = l.course_run_id
 WHERE c.course_key = $1 AND l.list_key = $2 AND l.language_code = 'la'`;

export function createCurriculumVocabularyReader(
  db: Client | Pool | PoolClient,
): CurriculumVocabularyReader {
  return {
    async findByKey(input) {
      const { courseKey, listKey } = curriculumKeyV1.parse(input);
      const { rows } = await db.query(query, [courseKey, listKey]);
      return rows.length ? row.parse(rows[0]) : null;
    },
  };
}
