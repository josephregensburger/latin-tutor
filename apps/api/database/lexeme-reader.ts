import type { Client, Pool, PoolClient } from "pg";
import { z } from "zod";
import { lexemeIdentityV1, lexemeV1 } from "../../../lib/contracts/lexical/lexeme";
import {
  lexemeSearchCriteriaV1,
  type LexemeReader,
} from "../../../lib/contracts/lexical/lexeme-reader";
import { normalizeLatinLemma } from "../../../lib/latin/word-form";

const databaseId = z
  .string()
  .regex(/^-?\d+$/)
  .transform((value) => BigInt(value));
const identityRow = lexemeIdentityV1.extend({ id: databaseId });
const identityColumns = `
  l.id::text AS id, l.language_code AS "languageCode", l.lemma,
  l.part_of_speech AS "partOfSpeech", l.inherent_features AS "inherentFeatures"`;

// Read the subtype and sense-specific government in the same statement.
// Cast bigint references to text before JSON transport to avoid precision loss.
const classifiedLookup = `
  SELECT ${identityColumns},
    jsonb_strip_nulls(CASE
      WHEN n.lexeme_id IS NOT NULL THEN jsonb_build_object(
        'irregular', n.irregular, 'paradigmKey', n.paradigm_key,
        'gender', n.gender, 'declension', n.declension,
        'declensionSubtype', n.declension_subtype,
        'numberRestriction', n.number_restriction, 'indeclinable', n.indeclinable)
      WHEN v.lexeme_id IS NOT NULL THEN jsonb_build_object(
        'irregular', v.irregular, 'paradigmKey', v.paradigm_key,
        'conjugation', v.conjugation, 'conjugationSubtype', v.conjugation_subtype,
        'voiceBehavior', v.voice_behavior, 'personBehavior', v.person_behavior,
        'defective', v.defective)
      WHEN a.lexeme_id IS NOT NULL THEN jsonb_build_object(
        'irregular', a.irregular, 'paradigmKey', a.paradigm_key,
        'declensionPattern', a.declension_pattern, 'terminationCount', a.termination_count,
        'comparisonAvailability', a.comparison_availability,
        'comparisonIrregular', a.comparison_irregular, 'indeclinable', a.indeclinable,
        'possessive', CASE WHEN poss.lexeme_id IS NOT NULL THEN jsonb_build_object(
          'possessorPerson', poss.possessor_person, 'possessorNumber', poss.possessor_number,
          'reflexive', poss.reflexive) END)
      WHEN pron.lexeme_id IS NOT NULL THEN jsonb_build_object(
        'irregular', pron.irregular, 'paradigmKey', pron.paradigm_key,
        'pronounType', pron.pronoun_type, 'grammaticalPerson', pron.grammatical_person,
        'reflexiveBehavior', pron.reflexive_behavior, 'usage', pron.usage,
        'defective', pron.defective, 'indeclinable', pron.indeclinable)
      WHEN adv.lexeme_id IS NOT NULL THEN jsonb_build_object(
        'irregular', adv.irregular, 'paradigmKey', adv.paradigm_key,
        'comparisonAvailability', adv.comparison_availability)
      WHEN prep.lexeme_id IS NOT NULL THEN jsonb_build_object(
        'placement', prep.placement, 'government', COALESCE((
          SELECT jsonb_agg(jsonb_build_object(
            'senseId', g.sense_id::text, 'governedCase', g.governed_case)
            ORDER BY g.sense_id, g.governed_case)
          FROM latin_preposition_government g WHERE g.lexeme_id = l.id
        ), '[]'::jsonb))
    END) AS subtype
  FROM lexeme l
  LEFT JOIN latin_noun n ON n.lexeme_id = l.id
  LEFT JOIN latin_verb v ON v.lexeme_id = l.id
  LEFT JOIN latin_adjective a ON a.lexeme_id = l.id
  LEFT JOIN latin_possessive poss ON poss.lexeme_id = a.lexeme_id
  LEFT JOIN latin_pronoun pron ON pron.lexeme_id = l.id
  LEFT JOIN latin_adverb adv ON adv.lexeme_id = l.id
  LEFT JOIN latin_preposition prep ON prep.lexeme_id = l.id
  WHERE l.language_code = 'la' AND l.id = $1`;

const classifiedRow = identityRow.extend({
  subtype: z.record(z.string(), z.unknown()).nullable(),
});
const governmentRows = z.array(
  z.strictObject({ senseId: databaseId, governedCase: z.string() }),
);

export function createLexemeReader(db: Client | PoolClient | Pool): LexemeReader {
  return {
    async findIdentityById(lexemeId) {
      const { rows } = await db.query(
        `SELECT ${identityColumns} FROM lexeme l WHERE l.language_code = 'la' AND l.id = $1`,
        [z.int64().parse(lexemeId)],
      );
      return rows.length ? identityRow.parse(rows[0]) : null;
    },

    async findById(lexemeId) {
      const { rows } = await db.query(classifiedLookup, [z.int64().parse(lexemeId)]);
      if (!rows.length) return { status: "NOT_FOUND" };
      const { subtype, ...identity } = classifiedRow.parse(rows[0]);
      if (subtype === null) return { status: "UNCLASSIFIED", identity };

      const { partOfSpeech, ...fields } = identity;
      if (partOfSpeech === "PREPOSITION") {
        subtype.government = governmentRows.parse(subtype.government);
      }
      const lexeme = lexemeV1.parse({
        ...fields,
        classification: { partOfSpeech, ...subtype },
      });
      return { status: "FOUND", lexeme };
    },

    async search(criteria) {
      const { languageCode, lemma, partOfSpeech, matchMode, limit, offset } =
        lexemeSearchCriteriaV1.parse(criteria);
      const normalized = matchMode === "NORMALIZED";
      const column = normalized ? "l.search_lemma" : "l.lemma";
      const spelling = normalized && lemma ? normalizeLatinLemma(lemma) : lemma;
      const { rows } = await db.query(
        `SELECT ${identityColumns} FROM lexeme l
          WHERE l.language_code = $1
            AND ($2::text IS NULL OR ${column} = $2)
            AND ($3::text IS NULL OR l.part_of_speech = $3)
          ORDER BY l.lemma, l.part_of_speech, l.id
          LIMIT $4 OFFSET $5`,
        [languageCode, spelling, partOfSpeech, limit, offset],
      );
      return identityRow.array().parse(rows);
    },
  };
}
