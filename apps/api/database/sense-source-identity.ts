import type { Client, PoolClient } from "pg";
import { z } from "zod";
import { lexicalGlossV1, lexicalSenseV1 } from "../../../lib/contracts/lexical/lexical-sense";
import { incomingSense } from "../../../lib/contracts/vocabulary/import";
import { resolveGlosses, type GlossResolution } from "../../../lib/lexical/gloss-resolution";
import type { IncomingIdentity } from "../../../lib/lexical/identity-resolution";
import {
  resolveSenseIdentity,
  senseReviewFingerprint,
  type IncomingSense,
  type SenseResolution,
  type VerifiedSenseMapping,
} from "../../../lib/lexical/sense-resolution";
import { resolveStoredLexeme } from "./lexeme-source-identity";

type SourceSense = {
  sourceKey: string;
  entry: IncomingIdentity;
  sense: IncomingSense;
};

const databaseId = z
  .string()
  .regex(/^-?\d+$/)
  .transform((value) => BigInt(value));
const storedSense = lexicalSenseV1.omit({ sources: true }).extend({
  id: databaseId,
  lexemeId: databaseId,
  glosses: z.array(
    lexicalGlossV1
      .pick({ languageCode: true, gloss: true, reviewStatus: true })
      .extend({ id: databaseId }),
  ),
  reviewedEvidence: z.string().nullable(),
});

// Recheck the parent in the same transaction as the child. Never accept a
// parent ID or a claim of approval from the import document.
async function loadSenseContext(db: Client | PoolClient, input: SourceSense) {
  const { sourceKey, entry } = input;
  const sense = incomingSense.parse(input.sense);
  const parent = await resolveStoredLexeme(db, sourceKey, entry);
  if (parent.status !== "MATCHED") return null;

  const result = await db.query(
    `SELECT s.id::text, s.lexeme_id::text AS "lexemeId", s.label, s.definition,
            s.review_status AS "reviewStatus", m.reviewed_evidence AS "reviewedEvidence",
            COALESCE((
              SELECT json_agg(json_build_object('id',g.id::text,'languageCode',g.language_code,
                                                'gloss',g.gloss,'reviewStatus',g.review_status) ORDER BY g.id)
              FROM lexical_gloss g WHERE g.sense_id=s.id
            ), '[]'::json) AS glosses
       FROM lexical_sense s
       LEFT JOIN lexical_sense_source_identity m
         ON m.sense_id=s.id AND m.source_lexeme_key=$2 AND m.source_sense_key=$3
        AND m.source_document_id=(SELECT id FROM source_document WHERE source_key=$1)
      WHERE s.lexeme_id=$4`,
    [sourceKey, entry.lexemeKey, sense.senseKey, parent.lexemeId],
  );

  const source = { sourceKey, lexemeKey: entry.lexemeKey };
  const mappings: VerifiedSenseMapping[] = [];
  const senses = result.rows.map((row) => {
    const { reviewedEvidence, ...record } = storedSense.parse(row);
    if (reviewedEvidence !== null) {
      mappings.push({
        ...source,
        senseKey: sense.senseKey,
        lexemeId: parent.lexemeId,
        senseId: record.id,
        reviewedEvidence,
      });
    }
    return record;
  });
  const resolution = resolveSenseIdentity(source, parent, sense, mappings, senses);
  return { resolution, parent, sense, senses };
}

export async function resolveStoredSense(
  db: Client | PoolClient,
  input: SourceSense,
): Promise<SenseResolution> {
  const context = await loadSenseContext(db, input);
  return context?.resolution ?? { status: "BLOCKED", reason: "UNRESOLVED_LEXEME" };
}

// Use the exact same sense snapshot for fingerprint verification and gloss lookup.
export async function resolveStoredGlosses(
  db: Client | PoolClient,
  input: SourceSense,
): Promise<GlossResolution> {
  const context = await loadSenseContext(db, input);
  if (!context || context.resolution.status !== "MATCHED") {
    return { status: "BLOCKED", reason: "UNRESOLVED_SENSE" };
  }
  const { resolution, senses, sense } = context;
  const target = senses.find((item) => item.id === resolution.senseId);
  if (!target) throw new SenseMappingConflict("MISSING_TARGET");
  return resolveGlosses(
    resolution,
    sense,
    target.glosses.map((gloss) => ({
      ...gloss,
      senseId: target.id,
    })),
  );
}

export class SenseMappingConflict extends Error {}

// Pass the evidence fingerprint from the trusted review snapshot. Recompute it
// before writing so an edit between review and submission cannot be accepted.
export async function saveVerifiedSenseMapping(
  db: Client | PoolClient,
  input: SourceSense,
  reviewed: { senseId: bigint; reviewedEvidence: string },
): Promise<"CREATED" | "UNCHANGED"> {
  const context = await loadSenseContext(db, input);
  if (!context) throw new SenseMappingConflict("UNRESOLVED_LEXEME");
  const { parent, sense, senses, resolution } = context;
  if (resolution.status === "CONFLICT")
    throw new SenseMappingConflict(resolution.reason);
  const target = senses.find((item) => item.id === reviewed.senseId);
  if (!target) throw new SenseMappingConflict("MISSING_TARGET");
  const evidence = senseReviewFingerprint(sense, target);
  if (reviewed.reviewedEvidence !== evidence)
    throw new SenseMappingConflict("EVIDENCE_CHANGED");
  if (resolution.status === "MATCHED") {
    if (resolution.senseId !== target.id)
      throw new SenseMappingConflict("DIFFERENT_TARGET");
    return "UNCHANGED";
  }

  const inserted = await db.query(
    `INSERT INTO lexical_sense_source_identity
       (source_document_id,source_lexeme_key,source_sense_key,lexeme_id,sense_id,reviewed_evidence)
     SELECT d.id,p.source_lexeme_key,$3,p.lexeme_id,s.id,$6
       FROM lexeme_source_identity p
       JOIN source_document d ON d.id=p.source_document_id
       JOIN lexeme l ON l.id=p.lexeme_id
       JOIN lexical_sense s ON s.lexeme_id=l.id
      WHERE d.source_key=$1 AND p.source_lexeme_key=$2 AND p.lexeme_id=$4 AND s.id=$5
        AND s.label IS NOT DISTINCT FROM $7 AND s.definition IS NOT DISTINCT FROM $8
        AND p.source_lemma=$9 AND p.reviewed_lemma=l.lemma AND l.part_of_speech=$10
        AND l.language_code='la'
        AND ($11::text IS NULL OR l.inherent_features->>'lwnMorphology' IS NULL
             OR l.inherent_features->>'lwnMorphology'=$11)
      FOR SHARE OF d,p,l,s
     ON CONFLICT (source_document_id,source_lexeme_key,source_sense_key) DO NOTHING`,
    [
      input.sourceKey,
      input.entry.lexemeKey,
      sense.senseKey,
      parent.lexemeId,
      target.id,
      evidence,
      target.label,
      target.definition,
      input.entry.lemma,
      input.entry.classification.partOfSpeech,
      input.entry.inherentFeatures.lwnMorphology ?? null,
    ],
  );
  if (inserted.rowCount) return "CREATED";
  const winner = await resolveStoredSense(db, input);
  if (winner.status === "MATCHED" && winner.senseId === reviewed.senseId)
    return "UNCHANGED";
  throw new SenseMappingConflict("Mapping or evidence changed during review");
}
