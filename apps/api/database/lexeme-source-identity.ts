import type { Client, Pool, PoolClient } from "pg";
import { z } from "zod";
import {
  inherentFeaturesV1,
  latinClassificationV1,
  lemmaV1,
  textField,
} from "../../../lib/contracts/latin/lexical";
import { lexemeIdentityV1 } from "../../../lib/contracts/lexical/lexeme";
import { normalizeLatinLemma } from "../../../lib/latin/word-form";
import {
  resolveLexemeIdentity,
  type IncomingIdentity,
  type LexemeResolution,
  type VerifiedLexemeMapping,
} from "../../../lib/lexical/identity-resolution";

const key = textField.refine(
  (value) => value.trim() === value,
  "Whitespace around key",
);
const incomingV1 = z.object({
  lexemeKey: key,
  lemma: lemmaV1,
  classification: latinClassificationV1,
  inherentFeatures: inherentFeaturesV1,
});

const storedIdentity = lexemeIdentityV1.extend({
  id: z
    .string()
    .regex(/^-?\d+$/)
    .transform((value) => BigInt(value)),
  sourceLemma: z.string().nullable(),
  reviewedLemma: z.string().nullable(),
});

// Read mapping and candidates in one snapshot. A changed lemma or part of
// speech must not hide an existing link and turn a conflict into a new row.
export async function resolveStoredLexeme(
  db: Client | PoolClient | Pool,
  sourceKey: string,
  incoming: IncomingIdentity,
): Promise<LexemeResolution> {
  key.parse(sourceKey);
  incomingV1.parse(incoming);
  const result = await db.query(
    `WITH mapping AS (
       SELECT m.lexeme_id, m.source_lemma, m.reviewed_lemma
       FROM lexeme_source_identity m
       JOIN source_document d ON d.id = m.source_document_id
       WHERE d.source_key = $1 AND m.source_lexeme_key = $2
     )
     SELECT l.id::text, l.language_code AS "languageCode", l.lemma,
            l.part_of_speech AS "partOfSpeech", l.inherent_features AS "inherentFeatures",
            m.source_lemma AS "sourceLemma", m.reviewed_lemma AS "reviewedLemma"
     FROM lexeme l LEFT JOIN mapping m ON m.lexeme_id = l.id
     WHERE l.id IN (SELECT lexeme_id FROM mapping)
        OR (l.language_code = 'la' AND l.search_lemma = $3 AND l.part_of_speech = $4)`,
    [
      sourceKey,
      incoming.lexemeKey,
      normalizeLatinLemma(incoming.lemma),
      incoming.classification.partOfSpeech,
    ],
  );

  const mappings: VerifiedLexemeMapping[] = [];
  const records = result.rows.map((row) => {
    const { sourceLemma, reviewedLemma, ...identity } = storedIdentity.parse(row);
    if (sourceLemma !== null && reviewedLemma !== null) {
      mappings.push({
        sourceKey,
        lexemeKey: incoming.lexemeKey,
        lexemeId: identity.id,
        sourceLemma,
        reviewedLemma,
      });
    }
    return identity;
  });
  return resolveLexemeIdentity(sourceKey, incoming, mappings, records);
}

export class LexemeMappingConflict extends Error {}

// Server-side review action only. Pass the import transaction's connection so
// a conflict also rolls back any newly created lexical records.
export async function saveVerifiedLexemeMapping(
  db: Client | PoolClient,
  sourceKey: string,
  incoming: IncomingIdentity,
  reviewed: { lexemeId: bigint; reviewedLemma: string },
): Promise<"CREATED" | "UNCHANGED"> {
  key.parse(sourceKey);
  incomingV1.parse(incoming);
  lemmaV1.parse(reviewed.reviewedLemma);
  z.bigint().parse(reviewed.lexemeId);
  const mapping = {
    sourceKey,
    lexemeKey: incoming.lexemeKey,
    sourceLemma: incoming.lemma,
    lexemeId: reviewed.lexemeId,
    reviewedLemma: reviewed.reviewedLemma,
  };
  const target = await db.query(
    `SELECT l.id::text, l.language_code AS "languageCode", l.lemma,
            l.part_of_speech AS "partOfSpeech", l.inherent_features AS "inherentFeatures",
            d.id::text AS "documentId"
     FROM lexeme l CROSS JOIN source_document d
     WHERE d.source_key = $1 AND l.id = $2 FOR SHARE OF d, l`,
    [sourceKey, reviewed.lexemeId],
  );
  if (!target.rowCount) throw new LexemeMappingConflict("Missing source or lexeme");
  const { documentId, ...fields } = target.rows[0];
  const identity = lexemeIdentityV1.parse({ ...fields, id: BigInt(fields.id) });
  const resolution = resolveLexemeIdentity(sourceKey, incoming, [mapping], [identity]);
  if (resolution.status !== "MATCHED") {
    throw new LexemeMappingConflict(
      resolution.status === "CONFLICT" ? resolution.reason : "Unverified mapping",
    );
  }

  const inserted = await db.query(
    `INSERT INTO lexeme_source_identity
       (source_document_id,source_lexeme_key,lexeme_id,source_lemma,reviewed_lemma)
     SELECT d.id,$2,l.id,$4,$5 FROM source_document d CROSS JOIN lexeme l
     WHERE d.id=$1 AND l.id=$3 AND l.lemma=$5 AND l.language_code='la'
       AND l.part_of_speech=$6 AND l.inherent_features=$7::jsonb AND d.source_key=$8
     FOR SHARE OF d,l
     ON CONFLICT (source_document_id,source_lexeme_key) DO NOTHING`,
    [
      documentId,
      incoming.lexemeKey,
      reviewed.lexemeId,
      incoming.lemma,
      reviewed.reviewedLemma,
      identity.partOfSpeech,
      JSON.stringify(identity.inherentFeatures),
      sourceKey,
    ],
  );
  if (inserted.rowCount) return "CREATED";

  // A concurrent insert can win the unique key. Read its committed decision
  // with a fresh statement instead of replacing it.
  const existing = await resolveStoredLexeme(db, sourceKey, incoming);
  if (existing.status === "MATCHED" && existing.lexemeId === reviewed.lexemeId) {
    return "UNCHANGED";
  }
  throw new LexemeMappingConflict("Source entry already has a different mapping");
}
