import type { Client, Pool, PoolClient } from "pg";
import { z } from "zod";
import { textField } from "../../../lib/contracts/latin/lexical";
import {
  principalPartOrdinal,
  principalPartRoleV1,
  principalPartV1,
} from "../../../lib/contracts/lexical/principal-part";
import type { PrincipalPartReader } from "../../../lib/contracts/lexical/principal-part-reader";
import { attestation } from "../../../lib/contracts/lexical/review";

const databaseId = z
  .string()
  .regex(/^-?\d+$/)
  .transform((value) => BigInt(value));
const roleRow = principalPartRoleV1.extend({ id: databaseId });

// Decode PostgreSQL bigint strings before validating the availability union.
const partRow = z
  .looseObject({
    lexemeId: databaseId,
    roleId: databaseId,
    wordFormId: databaseId.nullable(),
    sources: z.array(attestation.extend({ sourceDocumentId: databaseId.nullable() })),
  })
  .transform((row) => principalPartV1.parse(row));

const parts = `
  SELECT p.lexeme_id::text AS "lexemeId", p.role_id::text AS "roleId",
    p.language_code AS "languageCode", p.part_of_speech AS "partOfSpeech",
    p.ordinal, p.availability, p.citation_text AS "citationText",
    p.word_form_id::text AS "wordFormId", p.review_status AS "reviewStatus",
    COALESCE((
      SELECT json_agg(json_build_object(
        'sourceDocumentId', a.source_document_id::text,
        'sourceReference', a.source_reference
      ) ORDER BY a.id)
      FROM principal_part_source a
      WHERE a.lexeme_id = p.lexeme_id AND a.role_id = p.role_id
    ), '[]'::json) AS sources
  FROM principal_part p
  WHERE p.language_code = 'la' AND p.lexeme_id = $1`;

const roles = `
  SELECT r.id::text AS id, r.language_code AS "languageCode",
    r.part_of_speech AS "partOfSpeech", r.code, r.description
  FROM principal_part_role r WHERE r.language_code = 'la'`;

export function createPrincipalPartReader(
  db: Client | PoolClient | Pool,
): PrincipalPartReader {
  return {
    async findPartsByLexeme(lexemeId) {
      const { rows } = await db.query(`${parts} ORDER BY p.ordinal`, [
        z.int64().parse(lexemeId),
      ]);
      return partRow.array().parse(rows);
    },
    async findPartByRole(lexemeId, roleId) {
      const { rows } = await db.query(`${parts} AND p.role_id = $2`, [
        z.int64().parse(lexemeId),
        z.int64().parse(roleId),
      ]);
      return rows.length ? partRow.parse(rows[0]) : null;
    },
    async findPartByOrdinal(lexemeId, ordinal) {
      const { rows } = await db.query(`${parts} AND p.ordinal = $2`, [
        z.int64().parse(lexemeId),
        principalPartOrdinal.parse(ordinal),
      ]);
      return rows.length ? partRow.parse(rows[0]) : null;
    },
    async findRoleById(roleId) {
      const { rows } = await db.query(`${roles} AND r.id = $1`, [
        z.int64().parse(roleId),
      ]);
      return rows.length ? roleRow.parse(rows[0]) : null;
    },
    async findRolesByPartOfSpeech(partOfSpeech) {
      const { rows } = await db.query(
        `${roles} AND r.part_of_speech = $1 ORDER BY r.code`,
        [textField.parse(partOfSpeech)],
      );
      return roleRow.array().parse(rows);
    },
  };
}
