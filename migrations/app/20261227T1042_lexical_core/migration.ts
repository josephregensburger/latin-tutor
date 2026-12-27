#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/0022876948c44f8b24855ee025175c3396a4c8cb3971748fc7cc3dffaabe846d/contract';
import startContract from '../../snapshots/0022876948c44f8b24855ee025175c3396a4c8cb3971748fc7cc3dffaabe846d/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/fb38134c3e84c789cd3e99fa810357306357acd6bb8dfc8692ee45e13e2950dd/contract';
import endContract from '../../snapshots/fb38134c3e84c789cd3e99fa810357306357acd6bb8dfc8692ee45e13e2950dd/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, primaryKey, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LatinAdjectiveDeclension',
        members: ['FIRST_SECOND', 'THIRD'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LatinCase',
        members: [
          'NOMINATIVE',
          'GENITIVE',
          'DATIVE',
          'ACCUSATIVE',
          'ABLATIVE',
          'VOCATIVE',
          'LOCATIVE',
        ],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LatinComparisonAvailability',
        members: ['FULL', 'PARTIAL', 'NONE'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LatinGender',
        members: ['MASCULINE', 'FEMININE', 'NEUTER', 'COMMON'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LatinPersonBehavior',
        members: ['PERSONAL', 'IMPERSONAL', 'BOTH'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LatinPossessorNumber',
        members: ['SINGULAR', 'PLURAL', 'BOTH'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LatinPrepositionPlacement',
        members: ['PREPOSITIVE', 'POSTPOSITIVE', 'BOTH'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LatinPronounType',
        members: [
          'PERSONAL',
          'REFLEXIVE',
          'DEMONSTRATIVE',
          'RELATIVE',
          'INTERROGATIVE',
          'INDEFINITE',
          'INTENSIVE',
          'IDENTITY',
          'NEGATIVE',
        ],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LatinPronounUsage',
        members: ['SUBSTANTIVAL', 'ADJECTIVAL', 'BOTH'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LatinReflexiveBehavior',
        members: ['REFLEXIVE', 'NON_REFLEXIVE', 'BOTH'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LatinVerbSubtype',
        members: ['THIRD_IO'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LatinVoiceBehavior',
        members: ['STANDARD', 'DEPONENT', 'SEMI_DEPONENT'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'NumberRestriction',
        members: ['BOTH', 'SINGULAR_ONLY', 'PLURAL_ONLY'],
      }),
      this.createTable({
        schema: 'public',
        table: 'latin_adjective',
        columns: [
          col('comparison_availability', '"LatinComparisonAvailability"', {
            notNull: true,
            codecRef: {
              codecId: 'pg/enum@1',
              typeParams: { typeName: 'LatinComparisonAvailability' },
            },
          }),
          col('comparison_irregular', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('declension_pattern', '"LatinAdjectiveDeclension"', {
            codecRef: {
              codecId: 'pg/enum@1',
              typeParams: { typeName: 'LatinAdjectiveDeclension' },
            },
          }),
          col('indeclinable', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('irregular', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('language_code', 'text', {
            notNull: true,
            default: lit('la'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('paradigm_key', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('part_of_speech', 'text', {
            notNull: true,
            default: lit('ADJECTIVE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('termination_count', 'int2', { codecRef: { codecId: 'pg/int2@1' } }),
        ],
        constraints: [primaryKey(['lexeme_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'latin_adverb',
        columns: [
          col('comparison_availability', '"LatinComparisonAvailability"', {
            notNull: true,
            codecRef: {
              codecId: 'pg/enum@1',
              typeParams: { typeName: 'LatinComparisonAvailability' },
            },
          }),
          col('irregular', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('language_code', 'text', {
            notNull: true,
            default: lit('la'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('paradigm_key', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('part_of_speech', 'text', {
            notNull: true,
            default: lit('ADVERB'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [primaryKey(['lexeme_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'latin_noun',
        columns: [
          col('declension', 'int2', { codecRef: { codecId: 'pg/int2@1' } }),
          col('declension_subtype', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('gender', '"LatinGender"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'LatinGender' } },
          }),
          col('indeclinable', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('irregular', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('language_code', 'text', {
            notNull: true,
            default: lit('la'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('number_restriction', '"NumberRestriction"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'NumberRestriction' } },
          }),
          col('paradigm_key', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('part_of_speech', 'text', {
            notNull: true,
            default: lit('NOUN'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [primaryKey(['lexeme_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'latin_possessive',
        columns: [
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('possessor_number', '"LatinPossessorNumber"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'LatinPossessorNumber' } },
          }),
          col('possessor_person', 'int2', { notNull: true, codecRef: { codecId: 'pg/int2@1' } }),
          col('reflexive', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
        ],
        constraints: [primaryKey(['lexeme_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'latin_preposition',
        columns: [
          col('language_code', 'text', {
            notNull: true,
            default: lit('la'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('part_of_speech', 'text', {
            notNull: true,
            default: lit('PREPOSITION'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('placement', '"LatinPrepositionPlacement"', {
            notNull: true,
            codecRef: {
              codecId: 'pg/enum@1',
              typeParams: { typeName: 'LatinPrepositionPlacement' },
            },
          }),
        ],
        constraints: [primaryKey(['lexeme_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'latin_preposition_government',
        columns: [
          col('governed_case', '"LatinCase"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'LatinCase' } },
          }),
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('sense_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
        ],
        constraints: [primaryKey(['lexeme_id', 'sense_id', 'governed_case'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'latin_pronoun',
        columns: [
          col('defective', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('grammatical_person', 'int2', { codecRef: { codecId: 'pg/int2@1' } }),
          col('indeclinable', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('irregular', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('language_code', 'text', {
            notNull: true,
            default: lit('la'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('paradigm_key', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('part_of_speech', 'text', {
            notNull: true,
            default: lit('PRONOUN'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('pronoun_type', '"LatinPronounType"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'LatinPronounType' } },
          }),
          col('reflexive_behavior', '"LatinReflexiveBehavior"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'LatinReflexiveBehavior' } },
          }),
          col('usage', '"LatinPronounUsage"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'LatinPronounUsage' } },
          }),
        ],
        constraints: [primaryKey(['lexeme_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'latin_verb',
        columns: [
          col('conjugation', 'int2', { codecRef: { codecId: 'pg/int2@1' } }),
          col('conjugation_subtype', '"LatinVerbSubtype"', {
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'LatinVerbSubtype' } },
          }),
          col('defective', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('irregular', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('language_code', 'text', {
            notNull: true,
            default: lit('la'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('paradigm_key', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('part_of_speech', 'text', {
            notNull: true,
            default: lit('VERB'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('person_behavior', '"LatinPersonBehavior"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'LatinPersonBehavior' } },
          }),
          col('voice_behavior', '"LatinVoiceBehavior"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'LatinVoiceBehavior' } },
          }),
        ],
        constraints: [primaryKey(['lexeme_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'lexeme',
        columns: [
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('inherent_features', 'jsonb', {
            notNull: true,
            default: lit({}),
            codecRef: { codecId: 'pg/jsonb@1' },
          }),
          col('language_code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('lemma', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('part_of_speech', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'lexical_sense',
        columns: [
          col('definition', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('gloss', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('source_reference', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'paradigm',
        columns: [
          col('code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('language_code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('part_of_speech', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['language_code', 'part_of_speech', 'code'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'principal_part',
        columns: [
          col('citation_text', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('language_code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('ordinal', 'int2', { notNull: true, codecRef: { codecId: 'pg/int2@1' } }),
          col('part_of_speech', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('role_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('word_form_id', 'int8', { codecRef: { codecId: 'pg/int8@1' } }),
        ],
        constraints: [primaryKey(['lexeme_id', 'role_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'principal_part_role',
        columns: [
          col('code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('description', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('language_code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('part_of_speech', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'word_form',
        columns: [
          col('features', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('origin', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('review_status', 'text', {
            notNull: true,
            default: lit('pending'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('search_form', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('surface_form', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'latin_adjective',
        index: 'latin_adjective_lexeme_id_language_code_part_of_speech_key',
        columns: ['lexeme_id', 'language_code', 'part_of_speech'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'latin_adverb',
        index: 'latin_adverb_lexeme_id_language_code_part_of_speech_key',
        columns: ['lexeme_id', 'language_code', 'part_of_speech'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'latin_noun',
        index: 'latin_noun_lexeme_id_language_code_part_of_speech_key',
        columns: ['lexeme_id', 'language_code', 'part_of_speech'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'latin_preposition',
        index: 'latin_preposition_lexeme_id_language_code_part_of_speech_key',
        columns: ['lexeme_id', 'language_code', 'part_of_speech'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'latin_pronoun',
        index: 'latin_pronoun_lexeme_id_language_code_part_of_speech_key',
        columns: ['lexeme_id', 'language_code', 'part_of_speech'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'latin_verb',
        index: 'latin_verb_lexeme_id_language_code_part_of_speech_key',
        columns: ['lexeme_id', 'language_code', 'part_of_speech'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'lexeme',
        index: 'lexeme_id_language_code_part_of_speech_key',
        columns: ['id', 'language_code', 'part_of_speech'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'lexeme',
        index: 'lexeme_lookup_idx',
        columns: ['language_code', 'lemma'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'lexical_sense',
        index: 'lexical_sense_lexeme_id_id_key',
        columns: ['lexeme_id', 'id'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'principal_part',
        index: 'principal_part_lexeme_id_ordinal_key',
        columns: ['lexeme_id', 'ordinal'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'principal_part_role',
        index: 'principal_part_role_id_language_code_part_of_speech_key',
        columns: ['id', 'language_code', 'part_of_speech'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'principal_part_role',
        index: 'principal_part_role_language_code_part_of_speech_code_key',
        columns: ['language_code', 'part_of_speech', 'code'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'word_form',
        index: 'word_form_lexeme_id_id_key',
        columns: ['lexeme_id', 'id'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'word_form',
        index: 'word_form_search_form_idx',
        columns: ['search_form'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'latin_adjective',
        foreignKey: {
          name: 'latin_adjective_lexeme_id_language_code_part_of_speech_fkey',
          columns: ['lexeme_id', 'language_code', 'part_of_speech'],
          references: {
            schema: 'public',
            table: 'lexeme',
            columns: ['id', 'language_code', 'part_of_speech'],
          },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'latin_adjective',
        foreignKey: {
          name: 'latin_adjective_language_code_part_of_speech_paradigm_key_fkey',
          columns: ['language_code', 'part_of_speech', 'paradigm_key'],
          references: {
            schema: 'public',
            table: 'paradigm',
            columns: ['language_code', 'part_of_speech', 'code'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'latin_adverb',
        foreignKey: {
          name: 'latin_adverb_lexeme_id_language_code_part_of_speech_fkey',
          columns: ['lexeme_id', 'language_code', 'part_of_speech'],
          references: {
            schema: 'public',
            table: 'lexeme',
            columns: ['id', 'language_code', 'part_of_speech'],
          },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'latin_adverb',
        foreignKey: {
          name: 'latin_adverb_language_code_part_of_speech_paradigm_key_fkey',
          columns: ['language_code', 'part_of_speech', 'paradigm_key'],
          references: {
            schema: 'public',
            table: 'paradigm',
            columns: ['language_code', 'part_of_speech', 'code'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'latin_noun',
        foreignKey: {
          name: 'latin_noun_lexeme_id_language_code_part_of_speech_fkey',
          columns: ['lexeme_id', 'language_code', 'part_of_speech'],
          references: {
            schema: 'public',
            table: 'lexeme',
            columns: ['id', 'language_code', 'part_of_speech'],
          },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'latin_noun',
        foreignKey: {
          name: 'latin_noun_language_code_part_of_speech_paradigm_key_fkey',
          columns: ['language_code', 'part_of_speech', 'paradigm_key'],
          references: {
            schema: 'public',
            table: 'paradigm',
            columns: ['language_code', 'part_of_speech', 'code'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'latin_possessive',
        foreignKey: {
          name: 'latin_possessive_lexeme_id_fkey',
          columns: ['lexeme_id'],
          references: { schema: 'public', table: 'latin_adjective', columns: ['lexeme_id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'latin_preposition',
        foreignKey: {
          name: 'latin_preposition_lexeme_id_language_code_part_of_speech_fkey',
          columns: ['lexeme_id', 'language_code', 'part_of_speech'],
          references: {
            schema: 'public',
            table: 'lexeme',
            columns: ['id', 'language_code', 'part_of_speech'],
          },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'latin_preposition_government',
        foreignKey: {
          name: 'latin_preposition_government_lexeme_id_fkey',
          columns: ['lexeme_id'],
          references: { schema: 'public', table: 'latin_preposition', columns: ['lexeme_id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'latin_preposition_government',
        foreignKey: {
          name: 'latin_preposition_government_lexeme_id_sense_id_fkey',
          columns: ['lexeme_id', 'sense_id'],
          references: { schema: 'public', table: 'lexical_sense', columns: ['lexeme_id', 'id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'latin_pronoun',
        foreignKey: {
          name: 'latin_pronoun_lexeme_id_language_code_part_of_speech_fkey',
          columns: ['lexeme_id', 'language_code', 'part_of_speech'],
          references: {
            schema: 'public',
            table: 'lexeme',
            columns: ['id', 'language_code', 'part_of_speech'],
          },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'latin_pronoun',
        foreignKey: {
          name: 'latin_pronoun_language_code_part_of_speech_paradigm_key_fkey',
          columns: ['language_code', 'part_of_speech', 'paradigm_key'],
          references: {
            schema: 'public',
            table: 'paradigm',
            columns: ['language_code', 'part_of_speech', 'code'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'latin_verb',
        foreignKey: {
          name: 'latin_verb_lexeme_id_language_code_part_of_speech_fkey',
          columns: ['lexeme_id', 'language_code', 'part_of_speech'],
          references: {
            schema: 'public',
            table: 'lexeme',
            columns: ['id', 'language_code', 'part_of_speech'],
          },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'latin_verb',
        foreignKey: {
          name: 'latin_verb_language_code_part_of_speech_paradigm_key_fkey',
          columns: ['language_code', 'part_of_speech', 'paradigm_key'],
          references: {
            schema: 'public',
            table: 'paradigm',
            columns: ['language_code', 'part_of_speech', 'code'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'lexical_sense',
        foreignKey: {
          name: 'lexical_sense_lexeme_id_fkey',
          columns: ['lexeme_id'],
          references: { schema: 'public', table: 'lexeme', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'principal_part',
        foreignKey: {
          name: 'principal_part_lexeme_id_language_code_part_of_speech_fkey',
          columns: ['lexeme_id', 'language_code', 'part_of_speech'],
          references: {
            schema: 'public',
            table: 'lexeme',
            columns: ['id', 'language_code', 'part_of_speech'],
          },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'principal_part',
        foreignKey: {
          name: 'principal_part_lexeme_id_word_form_id_fkey',
          columns: ['lexeme_id', 'word_form_id'],
          references: { schema: 'public', table: 'word_form', columns: ['lexeme_id', 'id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'principal_part',
        foreignKey: {
          name: 'principal_part_role_id_language_code_part_of_speech_fkey',
          columns: ['role_id', 'language_code', 'part_of_speech'],
          references: {
            schema: 'public',
            table: 'principal_part_role',
            columns: ['id', 'language_code', 'part_of_speech'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'word_form',
        foreignKey: {
          name: 'word_form_lexeme_id_fkey',
          columns: ['lexeme_id'],
          references: { schema: 'public', table: 'lexeme', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      rawSql({
        id: 'lexical.integrity.v1',
        label: 'Validate Latin subtypes and grammatical features',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'pg_jsonschema is available on PostgreSQL',
          sql: "SELECT EXISTS (SELECT FROM pg_available_extensions WHERE name = 'pg_jsonschema') AS result",
        }],
        execute: [
          { description: "CREATE EXTENSION IF NOT EXISTS pg_jsonschema WITH SCHEMA public", sql: `CREATE EXTENSION IF NOT EXISTS pg_jsonschema WITH SCHEMA public` },
          { description: "ALTER TABLE public.lexeme ADD CONSTRAINT lexeme_inherent_features_schema_chk", sql: `ALTER TABLE public.lexeme ADD CONSTRAINT lexeme_inherent_features_schema_chk CHECK (
  public.jsonb_matches_schema('{"type":"object"}'::json, inherent_features)
  AND NOT (inherent_features ?| ARRAY['Gender','Number','Person','PronType','Reflex','Poss','Irregular',
    'gender','number','irregular','indeclinable','defective','declension','conjugation','usage',
    'declension_subtype','conjugation_subtype','declension_pattern','termination_count','number_restriction',
    'grammatical_person','person_behavior','voice_behavior','reflexive_behavior','pronoun_type',
    'comparison_availability','comparison_irregular','possessor_person','possessor_number',
    'reflexive','placement','paradigm_key','governed_case'])
)` },
          { description: "Check word form features v1", sql: `ALTER TABLE public.word_form
    ADD CONSTRAINT word_form_features_schema_chk CHECK (
        public.jsonb_matches_schema(
            '{
                "type": "object",
                "additionalProperties": false,
                "properties": {
                    "Case": {"enum": ["Nom", "Gen", "Dat", "Acc", "Abl", "Voc", "Loc"]},
                    "Gender": {"enum": ["Masc", "Fem", "Neut", "Com"]},
                    "Number": {"enum": ["Sing", "Plur", "Dual"]},
                    "Person": {"enum": ["1", "2", "3"]},
                    "Mood": {"enum": ["Ind", "Sub", "Imp"]},
                    "Tense": {"enum": ["Pres", "Imp", "Past", "Pqp", "Fut"]},
                    "Aspect": {"enum": ["Imp", "Perf", "Prog", "Prosp"]},
                    "TraditionalTense": {"enum": ["Pres", "Imp", "Fut", "Perf", "Pqp", "FutPerf"]},
                    "Voice": {"enum": ["Act", "Pass"]},
                    "VerbForm": {"enum": ["Fin", "Inf", "Part", "Ger", "Gdv", "Sup"]},
                    "Degree": {"enum": ["Pos", "Cmp", "Sup"]},
                    "PronType": {"enum": ["Prs", "Dem", "Int", "Rel", "Ind", "Tot", "Neg"]},
                    "Reflex": {"enum": ["Yes"]},
                    "Poss": {"enum": ["Yes"]},
                    "NumType": {"enum": ["Card", "Ord"]}
                }
            }'::json,
            features
        )
    )` },
          { description: "ALTER TABLE public.word_form ADD CONSTRAINT word_form_lexeme_surface_features_key", sql: `ALTER TABLE public.word_form ADD CONSTRAINT word_form_lexeme_surface_features_key UNIQUE (lexeme_id, surface_form, features)` },
          { description: "CREATE INDEX word_form_features_idx", sql: `CREATE INDEX word_form_features_idx ON public.word_form USING gin (features jsonb_path_ops)` },
          { description: "ALTER TABLE public.principal_part ADD CONSTRAINT principal_part_ordinal_positive_chk", sql: `ALTER TABLE public.principal_part ADD CONSTRAINT principal_part_ordinal_positive_chk CHECK (ordinal > 0)` },
          { description: "ALTER TABLE public.latin_possessive ADD CONSTRAINT latin_possessor_person_chk", sql: `ALTER TABLE public.latin_possessive ADD CONSTRAINT latin_possessor_person_chk CHECK (possessor_person BETWEEN 1 AND 3)` },
          { description: "ALTER TABLE public.latin_noun ADD CONSTRAINT latin_noun_scope_chk", sql: `ALTER TABLE public.latin_noun ADD CONSTRAINT latin_noun_scope_chk CHECK (language_code = 'la' AND part_of_speech = 'NOUN' AND (declension BETWEEN 1 AND 5) AND (NOT indeclinable OR declension IS NULL))` },
          { description: "ALTER TABLE public.latin_verb ADD CONSTRAINT latin_verb_scope_chk", sql: `ALTER TABLE public.latin_verb ADD CONSTRAINT latin_verb_scope_chk CHECK (language_code = 'la' AND part_of_speech = 'VERB' AND (conjugation BETWEEN 1 AND 4) AND (conjugation_subtype IS DISTINCT FROM 'THIRD_IO' OR conjugation IS NOT DISTINCT FROM 3))` },
          { description: "ALTER TABLE public.latin_adjective ADD CONSTRAINT latin_adjective_scope_chk", sql: `ALTER TABLE public.latin_adjective ADD CONSTRAINT latin_adjective_scope_chk CHECK (language_code = 'la' AND part_of_speech = 'ADJECTIVE' AND (termination_count BETWEEN 1 AND 3) AND (NOT indeclinable OR declension_pattern IS NULL))` },
          { description: "ALTER TABLE public.latin_pronoun ADD CONSTRAINT latin_pronoun_scope_chk", sql: `ALTER TABLE public.latin_pronoun ADD CONSTRAINT latin_pronoun_scope_chk CHECK (language_code = 'la' AND part_of_speech = 'PRONOUN' AND (grammatical_person BETWEEN 1 AND 3) AND (pronoun_type <> 'REFLEXIVE' OR reflexive_behavior = 'REFLEXIVE') AND (NOT indeclinable OR paradigm_key IS NULL))` },
          { description: "ALTER TABLE public.latin_adverb ADD CONSTRAINT latin_adverb_scope_chk", sql: `ALTER TABLE public.latin_adverb ADD CONSTRAINT latin_adverb_scope_chk CHECK (language_code = 'la' AND part_of_speech = 'ADVERB')` },
          { description: "ALTER TABLE public.latin_preposition ADD CONSTRAINT latin_preposition_scope_chk", sql: `ALTER TABLE public.latin_preposition ADD CONSTRAINT latin_preposition_scope_chk CHECK (language_code = 'la' AND part_of_speech = 'PREPOSITION')` },
        ],
        postcheck: [{
          description: 'All lexical constraints and the GIN index exist',
          sql: `SELECT count(*) = 11 AND to_regclass('public.word_form_features_idx') IS NOT NULL AS result
            FROM pg_constraint WHERE connamespace = 'public'::regnamespace AND convalidated
              AND conname IN ('lexeme_inherent_features_schema_chk', 'word_form_features_schema_chk', 'word_form_lexeme_surface_features_key', 'principal_part_ordinal_positive_chk', 'latin_possessor_person_chk', 'latin_noun_scope_chk', 'latin_verb_scope_chk', 'latin_adjective_scope_chk', 'latin_pronoun_scope_chk', 'latin_adverb_scope_chk', 'latin_preposition_scope_chk')`,
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
