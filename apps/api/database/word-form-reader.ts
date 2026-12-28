import type { Client, Pool, PoolClient } from "pg";
import { z } from "zod";
import { wordFormV1 } from "../../../lib/contracts/lexical/word-form";
import {
  wordFormFiltersV1,
  wordFormSearchCriteriaV1,
  type WordFormReader,
} from "../../../lib/contracts/lexical/word-form-reader";
import { normalizeLatinSpelling } from "../../../lib/latin/word-form";

const databaseId = z
  .string()
  .regex(/^-?\d+$/)
  .transform((value) => BigInt(value));
const formRow = wordFormV1.extend({ id: databaseId, lexemeId: databaseId });

const forms = `
  SELECT f.id::text AS id, f.lexeme_id::text AS "lexemeId",
    f.surface_form AS "surfaceForm", f.features, f.origin,
    f.source_reference AS "sourceReference", f.review_status AS "reviewStatus"
  FROM word_form f
  JOIN lexeme l ON l.id = f.lexeme_id
  WHERE l.language_code = 'la'`;

// A feature filter matches analyses containing every requested feature.
const filtersAndOrder = `
  AND f.features @> $2::jsonb
  AND ($3::text IS NULL OR f.review_status::text = $3)
  ORDER BY f.lexeme_id, f.id`;

export function createWordFormReader(db: Client | PoolClient | Pool): WordFormReader {
  return {
    async findFormById(formId) {
      const { rows } = await db.query(`${forms} AND f.id = $1`, [
        z.int64().parse(formId),
      ]);
      return rows.length ? formRow.parse(rows[0]) : null;
    },
    async findFormsByLexeme(lexemeId, filters = {}) {
      const { features, reviewStatus } = wordFormFiltersV1.parse(filters);
      const { rows } = await db.query(
        `${forms} AND f.lexeme_id = $1 ${filtersAndOrder}`,
        [z.int64().parse(lexemeId), features ?? {}, reviewStatus],
      );
      return formRow.array().parse(rows);
    },
    async search(criteria) {
      const { surfaceForm, matchMode, features, reviewStatus, limit, offset } =
        wordFormSearchCriteriaV1.parse(criteria);
      const normalized = matchMode === "NORMALIZED";
      const column = normalized ? "f.search_form" : "f.surface_form";
      const spelling = normalized ? normalizeLatinSpelling(surfaceForm) : surfaceForm;
      const { rows } = await db.query(
        `${forms} AND ${column} = $1 ${filtersAndOrder} LIMIT $4 OFFSET $5`,
        [spelling, features ?? {}, reviewStatus, limit, offset],
      );
      return formRow.array().parse(rows);
    },
  };
}
