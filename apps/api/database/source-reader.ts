import type { Client, Pool, PoolClient } from "pg";
import { z } from "zod";
import {
  sourceDocumentV1,
  sourceEntryV1,
  sourceEntryKeyV1,
  sourceKeyV1,
  type SourceReader,
} from "../../../lib/contracts/vocabulary/source-reader";

const databaseId = z
  .string()
  .regex(/^-?\d+$/)
  .transform((value) => BigInt(value));
const documentRow = sourceDocumentV1.extend({ id: databaseId });
const entryRow = sourceEntryV1.extend({
  sourceDocumentId: databaseId,
  lexemeId: databaseId,
  senses: z.array(sourceEntryV1.shape.senses.element.extend({ senseId: databaseId })),
});

const documents = `
 SELECT id::text AS id, source_key AS "sourceKey", title, reference, revision
 FROM source_document`;

// A source sense key is local to a single entry, even when several entries
// point at the same lexeme. Cast IDs before JSON transport to avoid rounding.
const entries = `
 SELECT d.id::text AS "sourceDocumentId", d.source_key AS "sourceKey",
   m.source_lexeme_key AS "lexemeKey", m.lexeme_id::text AS "lexemeId",
   m.source_lemma AS "sourceLemma", m.reviewed_lemma AS "reviewedLemma",
   ARRAY(
     SELECT json_build_object(
       'senseKey', s.source_sense_key, 'senseId', s.sense_id::text,
       'reviewedEvidence', s.reviewed_evidence)
     FROM lexical_sense_source_identity s
     WHERE s.source_document_id = m.source_document_id
       AND s.source_lexeme_key = m.source_lexeme_key
       AND s.lexeme_id = m.lexeme_id
     ORDER BY s.source_sense_key COLLATE "C"
   ) AS senses
 FROM lexeme_source_identity m
 JOIN source_document d ON d.id = m.source_document_id
 JOIN lexeme l ON l.id = m.lexeme_id
 WHERE l.language_code = 'la'`;

export function createSourceReader(db: Client | PoolClient | Pool): SourceReader {
  async function findDocumentsByIds(ids: readonly bigint[]) {
    const validated = z.array(z.int64()).parse(ids);
    if (!validated.length) return [];
    const { rows } = await db.query(
      `${documents} WHERE id = ANY($1::bigint[]) ORDER BY source_document.id`,
      [validated],
    );
    return rows.map((row) => documentRow.parse(row));
  }
  return {
    findDocumentsByIds,
    async findDocumentById(id) {
      return (await findDocumentsByIds([id]))[0] ?? null;
    },
    async findDocumentByKey(sourceKey) {
      const { rows } = await db.query(`${documents} WHERE source_key = $1`, [
        sourceKeyV1.parse(sourceKey),
      ]);
      return rows.length ? documentRow.parse(rows[0]) : null;
    },
    async findEntry(key) {
      const { sourceKey, lexemeKey } = sourceEntryKeyV1.parse(key);
      const { rows } = await db.query(
        `${entries} AND d.source_key = $1 AND m.source_lexeme_key = $2`,
        [sourceKey, lexemeKey],
      );
      return rows.length ? entryRow.parse(rows[0]) : null;
    },
    async findEntriesByLexeme(lexemeId) {
      const { rows } = await db.query(
        `${entries} AND m.lexeme_id = $1 ORDER BY d.id, m.source_lexeme_key COLLATE "C"`,
        [z.int64().parse(lexemeId)],
      );
      return rows.map((row) => entryRow.parse(row));
    },
  };
}
