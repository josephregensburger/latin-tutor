#!/usr/bin/env -S node
import type {
  Contract as End,
  Contract as Start,
} from '../../snapshots/29288d64596b3940ef7868e475e3d94e001c94b5b788593fcd65e7e541eed5db/contract';
import endContract from '../../snapshots/29288d64596b3940ef7868e475e3d94e001c94b5b788593fcd65e7e541eed5db/contract.json' with { type: 'json' };
import startContract from '../../snapshots/29288d64596b3940ef7868e475e3d94e001c94b5b788593fcd65e7e541eed5db/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, rawSql } from '@prisma/orm-postgres/migration';

// Frozen v2 rules. Keep migration replay independent of future app schemas.
const schema = JSON.stringify({
  type: 'object',
  properties: { lwnMorphology: { type: 'string', pattern: '\\S' } },
  propertyNames: { pattern: '^[a-z][A-Za-z0-9]*$' },
  additionalProperties: { type: ['boolean', 'number', 'string'] },
});
const reserved = [
  'id', 'lemma', 'searchlemma', 'languagecode', 'partofspeech',
  'classification', 'inherentfeatures', 'lexemeid', 'gloss', 'definition',
  'reviewstatus', 'origin', 'source', 'sourcekey', 'sourcereference',
  'sourcedocumentid', 'sourcelemma', 'sourcelexemekey', 'sourcepos', 'sourcemorphology',
  'externaluri', 'uri', 'morpho', 'morphology', 'lwnmorphology',
  'lwnuri', 'pos', 'government', 'case', 'mood',
  'tense', 'aspect', 'traditionaltense', 'voice', 'verbform',
  'degree', 'numtype', 'surfaceform', 'searchform', 'wordforms',
  'senses', 'principalparts', 'verbframes', 'lexemekey', 'gender',
  'number', 'person', 'prontype', 'reflex', 'poss',
  'irregular', 'indeclinable', 'defective', 'declension', 'conjugation',
  'usage', 'declensionsubtype', 'conjugationsubtype', 'declensionpattern', 'terminationcount',
  'numberrestriction', 'grammaticalperson', 'personbehavior', 'voicebehavior', 'reflexivebehavior',
  'pronountype', 'comparisonavailability', 'comparisonirregular', 'possessorperson', 'possessornumber',
  'reflexive', 'placement', 'paradigmkey', 'governedcase', 'possessive',
];
const valid = `public.jsonb_matches_schema('${schema}'::json, inherent_features)
  AND public.lexeme_feature_names_v2(inherent_features)`;

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      rawSql({
        id: 'lexeme.inherent.v2',
        invariantId: 'lexeme:inherent-v2',
        label: 'Restrict inherent features to scalar linguistic properties',
        operationClass: 'data',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Existing features must be scalar camelCase properties. Review incompatible lexemes before retrying.',
          sql: `SELECT NOT EXISTS (SELECT FROM public.lexeme
            WHERE NOT public.jsonb_matches_schema('${schema}'::json, inherent_features)) AS result`,
        }],
        execute: [
          {
            description: 'Reject case variants of reserved properties',
            sql: `CREATE FUNCTION public.lexeme_feature_names_v2(bundle jsonb)
              RETURNS boolean LANGUAGE sql IMMUTABLE STRICT AS $$
              SELECT NOT EXISTS (
                SELECT FROM jsonb_object_keys(CASE WHEN jsonb_typeof(bundle) = 'object'
                  THEN bundle ELSE '{}'::jsonb END) AS names(key)
                WHERE key <> 'lwnMorphology' AND lower(key COLLATE "C") = ANY(ARRAY['${reserved.join("','")}'])
              )
            $$`,
          },
          {
            description: 'Validate existing rows and enforce the scalar contract',
            sql: `ALTER TABLE public.lexeme ADD CONSTRAINT lexeme_inherent_scalar_v2_chk CHECK (${valid})`,
          },
        ],
        postcheck: [{
          description: 'Validated scalar constraint installed',
          sql: `SELECT EXISTS (SELECT FROM pg_constraint WHERE conname = 'lexeme_inherent_scalar_v2_chk'
            AND conrelid = 'public.lexeme'::regclass AND convalidated) AS result`,
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
