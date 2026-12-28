#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/395605285f9280fbe739df49da2fb7b32ee8ebb3f343475f41e2487fc35f55a2/contract';
import endContract from '../../snapshots/395605285f9280fbe739df49da2fb7b32ee8ebb3f343475f41e2487fc35f55a2/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/98d5a5682bb8bcfc336748515907025d900e57a65915f87ba2415c25fc9c8de4/contract';
import startContract from '../../snapshots/98d5a5682bb8bcfc336748515907025d900e57a65915f87ba2415c25fc9c8de4/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'CurriculumListKind',
        members: [
          'VOCABULARY',
          'PRONOUNS',
          'VERB_POOL',
          'ADJECTIVES',
          'IDIOMS',
          'NUMERALS',
          'OTHER',
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'curriculum_list',
        columns: [
          col('course_run_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('kind', '"CurriculumListKind"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'CurriculumListKind' } },
          }),
          col('language_code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('list_key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('source_document_id', 'int8', { codecRef: { codecId: 'pg/int8@1' } }),
          col('source_locator', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('textbook_page', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'curriculum_list_member',
        columns: [
          col('language_code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('list_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('ordinal', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('source_text', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['list_id', 'ordinal'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'curriculum_list_member_sense',
        columns: [
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('list_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('ordinal', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('sense_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
        ],
        constraints: [primaryKey(['list_id', 'ordinal', 'sense_id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'course_run',
        index: 'course_run_id_language_code_key',
        columns: ['id', 'language_code'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'curriculum_list',
        index: 'curriculum_list_course_run_id_list_key_key',
        columns: ['course_run_id', 'list_key'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'curriculum_list',
        index: 'curriculum_list_id_language_code_key',
        columns: ['id', 'language_code'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'curriculum_list_member',
        index: 'curriculum_list_member_lexeme_id_idx',
        columns: ['lexeme_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'curriculum_list_member',
        index: 'curriculum_list_member_list_id_ordinal_lexeme_id_key',
        columns: ['list_id', 'ordinal', 'lexeme_id'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'curriculum_list_member_sense',
        index: 'curriculum_list_member_sense_lexeme_id_sense_id_idx',
        columns: ['lexeme_id', 'sense_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'lexeme',
        index: 'lexeme_id_language_code_key',
        columns: ['id', 'language_code'],
        extras: { unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'curriculum_list',
        foreignKey: {
          name: 'curriculum_list_course_run_id_language_code_fkey',
          columns: ['course_run_id', 'language_code'],
          references: { schema: 'public', table: 'course_run', columns: ['id', 'language_code'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'curriculum_list',
        foreignKey: {
          name: 'curriculum_list_source_document_id_fkey',
          columns: ['source_document_id'],
          references: { schema: 'public', table: 'source_document', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'curriculum_list_member',
        foreignKey: {
          name: 'curriculum_list_member_lexeme_id_language_code_fkey',
          columns: ['lexeme_id', 'language_code'],
          references: { schema: 'public', table: 'lexeme', columns: ['id', 'language_code'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'curriculum_list_member',
        foreignKey: {
          name: 'curriculum_list_member_list_id_language_code_fkey',
          columns: ['list_id', 'language_code'],
          references: {
            schema: 'public',
            table: 'curriculum_list',
            columns: ['id', 'language_code'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'curriculum_list_member_sense',
        foreignKey: {
          name: 'curriculum_list_member_sense_lexeme_id_sense_id_fkey',
          columns: ['lexeme_id', 'sense_id'],
          references: { schema: 'public', table: 'lexical_sense', columns: ['lexeme_id', 'id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'curriculum_list_member_sense',
        foreignKey: {
          name: 'curriculum_list_member_sense_list_id_ordinal_lexeme_id_fkey',
          columns: ['list_id', 'ordinal', 'lexeme_id'],
          references: {
            schema: 'public',
            table: 'curriculum_list_member',
            columns: ['list_id', 'ordinal', 'lexeme_id'],
          },
          onDelete: 'restrict',
        },
      }),
      rawSql({
        id: 'curriculum.lists.v1',
        label: 'Validate curriculum list metadata and source positions',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'List and membership tables exist',
          sql: `SELECT to_regclass('public.curriculum_list') IS NOT NULL
            AND to_regclass('public.curriculum_list_member') IS NOT NULL AS result`,
        }],
        execute: [{
          description: 'Require list identity and a document for any locator',
          sql: `ALTER TABLE public.curriculum_list ADD CONSTRAINT curriculum_list_metadata_chk
            CHECK (list_key ~ '[^[:space:]]' AND title ~ '[^[:space:]]'
              AND (textbook_page IS NULL OR textbook_page ~ '[^[:space:]]')
              AND (source_locator IS NULL OR
                (source_document_id IS NOT NULL AND source_locator ~ '[^[:space:]]')))`,
        }, {
          description: 'Require positive source positions',
          sql: `ALTER TABLE public.curriculum_list_member ADD CONSTRAINT curriculum_list_ordinal_chk
            CHECK (ordinal > 0)`,
        }],
        postcheck: [{
          description: 'List constraints are validated',
          sql: `SELECT count(*) = 2 AS result FROM pg_constraint WHERE convalidated AND
            (conrelid, conname) IN (('public.curriculum_list'::regclass, 'curriculum_list_metadata_chk'),
              ('public.curriculum_list_member'::regclass, 'curriculum_list_ordinal_chk'))`,
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
