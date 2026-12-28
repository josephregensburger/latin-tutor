import type { Client, Pool, PoolClient } from "pg";
import { z } from "zod";
import { lexicalGlossV1, lexicalSenseV1 } from "../../../lib/contracts/lexical/lexical-sense";
import { attestation } from "../../../lib/contracts/lexical/review";
import {
  glossFiltersV1,
  glossSearchCriteriaV1,
  type SenseReader,
} from "../../../lib/contracts/lexical/sense-reader";

const databaseId = z
  .string()
  .regex(/^-?\d+$/)
  .transform((value) => BigInt(value));
const sources = z.array(
  attestation.extend({ sourceDocumentId: databaseId.nullable() }),
);
const senseRow = lexicalSenseV1.extend({
  id: databaseId,
  lexemeId: databaseId,
  sources,
});
const glossRow = lexicalGlossV1.extend({
  id: databaseId,
  senseId: databaseId,
  sources,
});

// Keep bigint document IDs exact through JSON transport.
const citations = `json_agg(json_build_object(
    'sourceDocumentId', a.source_document_id::text,
    'sourceReference', a.source_reference
  ) ORDER BY a.id)`;

const senses = `
  SELECT s.id::text AS id, s.lexeme_id::text AS "lexemeId",
    s.label, s.definition, s.review_status AS "reviewStatus",
    COALESCE((SELECT ${citations}
      FROM lexical_sense_source a WHERE a.sense_id = s.id), '[]'::json) AS sources
  FROM lexical_sense s
  JOIN lexeme l ON l.id = s.lexeme_id
  WHERE l.language_code = 'la'`;

const glosses = `
  SELECT g.id::text AS id, g.sense_id::text AS "senseId",
    g.language_code AS "languageCode", g.gloss, g.review_status AS "reviewStatus",
    COALESCE((SELECT ${citations}
      FROM lexical_gloss_source a WHERE a.gloss_id = g.id), '[]'::json) AS sources
  FROM lexical_gloss g
  JOIN lexical_sense s ON s.id = g.sense_id
  JOIN lexeme l ON l.id = s.lexeme_id
  WHERE l.language_code = 'la'`;

const filteredGlosses = `
  AND ($2::text IS NULL OR g.language_code = $2)
  AND ($3::text IS NULL OR g.review_status::text = $3)
  ORDER BY g.language_code, g.sense_id, g.id`;

export function createSenseReader(db: Client | PoolClient | Pool): SenseReader {
  return {
    async findSenseById(senseId) {
      const { rows } = await db.query(`${senses} AND s.id = $1`, [
        z.int64().parse(senseId),
      ]);
      return rows.length ? senseRow.parse(rows[0]) : null;
    },
    async findGlossById(glossId) {
      const { rows } = await db.query(`${glosses} AND g.id = $1`, [
        z.int64().parse(glossId),
      ]);
      return rows.length ? glossRow.parse(rows[0]) : null;
    },
    async findSensesByLexeme(lexemeId) {
      const { rows } = await db.query(`${senses} AND s.lexeme_id = $1 ORDER BY s.id`, [
        z.int64().parse(lexemeId),
      ]);
      return senseRow.array().parse(rows);
    },
    async findGlossesBySense(senseId, filters = {}) {
      const { languageCode, reviewStatus } = glossFiltersV1.parse(filters);
      const { rows } = await db.query(
        `${glosses} AND g.sense_id = $1 ${filteredGlosses}`,
        [z.int64().parse(senseId), languageCode, reviewStatus],
      );
      return glossRow.array().parse(rows);
    },
    async searchGlosses(criteria) {
      const { gloss, languageCode, reviewStatus, limit, offset } =
        glossSearchCriteriaV1.parse(criteria);
      const { rows } = await db.query(
        `${glosses} AND g.gloss = $1 ${filteredGlosses} LIMIT $4 OFFSET $5`,
        [gloss, languageCode, reviewStatus, limit, offset],
      );
      return glossRow.array().parse(rows);
    },
  };
}

// Batch the entire entry without paginating or issuing one query per sense.
export async function readGlossesForLexeme(db: Client | PoolClient, lexemeId: bigint) {
  const { rows } = await db.query(
    `${glosses} AND s.lexeme_id = $1 ORDER BY g.sense_id, g.language_code, g.id`,
    [z.int64().parse(lexemeId)],
  );
  return glossRow.array().parse(rows);
}
