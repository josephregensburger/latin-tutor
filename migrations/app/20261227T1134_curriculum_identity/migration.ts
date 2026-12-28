#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/7ceeb11e3439b789235d2eefc0eb7731199ae4cdfb147a96a929fd3663f166b9/contract';
import startContract from '../../snapshots/7ceeb11e3439b789235d2eefc0eb7731199ae4cdfb147a96a929fd3663f166b9/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/98d5a5682bb8bcfc336748515907025d900e57a65915f87ba2415c25fc9c8de4/contract';
import endContract from '../../snapshots/98d5a5682bb8bcfc336748515907025d900e57a65915f87ba2415c25fc9c8de4/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'course_day',
        columns: [
          col('calendar_date', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('course_run_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('day_number', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('quarter_number', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'course_run',
        columns: [
          col('academic_year', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('course_key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('language_code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'source_document',
        columns: [
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('reference', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('revision', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('source_key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'course_day',
        index: 'course_day_course_run_id_quarter_number_day_number_key',
        columns: ['course_run_id', 'quarter_number', 'day_number'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'course_run',
        index: 'course_run_course_key_key',
        columns: ['course_key'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'source_document',
        index: 'source_document_source_key_key',
        columns: ['source_key'],
        extras: { unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'course_day',
        foreignKey: {
          name: 'course_day_course_run_id_fkey',
          columns: ['course_run_id'],
          references: { schema: 'public', table: 'course_run', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      rawSql({
        id: 'curriculum.identity.v1',
        label: 'Protect source keys and validate course identity',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Curriculum identity tables exist',
          sql: `SELECT to_regclass('public.course_run') IS NOT NULL
            AND to_regclass('public.course_day') IS NOT NULL
            AND to_regclass('public.source_document') IS NOT NULL AS result`,
        }],
        execute: [{
          description: 'Reject blank course metadata',
          sql: `ALTER TABLE public.course_run ADD CONSTRAINT course_run_nonblank CHECK (
            course_key ~ '[^[:space:]]' AND name ~ '[^[:space:]]'
            AND academic_year ~ '[^[:space:]]' AND language_code ~ '[^[:space:]]')`,
        }, {
          description: 'Require positive instructional coordinates',
          sql: `ALTER TABLE public.course_day ADD CONSTRAINT course_day_positive
            CHECK (quarter_number > 0 AND day_number > 0)`,
        }, {
          description: 'Use null for unknown reference or revision',
          sql: `ALTER TABLE public.source_document ADD CONSTRAINT source_document_nonblank CHECK (
            source_key ~ '[^[:space:]]' AND title ~ '[^[:space:]]'
            AND (reference IS NULL OR reference ~ '[^[:space:]]')
            AND (revision IS NULL OR revision ~ '[^[:space:]]'))`,
        }, {
          description: 'Reject source key reassignment',
          sql: `CREATE FUNCTION public.reject_source_key_change() RETURNS trigger
            LANGUAGE plpgsql AS $$
            BEGIN
              RAISE EXCEPTION 'Source keys are immutable' USING ERRCODE = '23514';
            END $$`,
        }, {
          description: 'Protect source keys on update',
          sql: `CREATE TRIGGER source_key_immutable AFTER UPDATE ON public.source_document
            FOR EACH ROW WHEN (OLD.source_key IS DISTINCT FROM NEW.source_key)
            EXECUTE FUNCTION public.reject_source_key_change()`,
        }],
        postcheck: [{
          description: 'Identity checks and source key trigger installed',
          sql: `SELECT count(*) = 3 AND EXISTS (SELECT FROM pg_trigger
            WHERE tgrelid = 'public.source_document'::regclass
              AND tgname = 'source_key_immutable' AND tgenabled = 'O') AS result
            FROM pg_constraint WHERE convalidated AND (conrelid, conname) IN (
              ('public.course_run'::regclass, 'course_run_nonblank'),
              ('public.course_day'::regclass, 'course_day_positive'),
              ('public.source_document'::regclass, 'source_document_nonblank'))`,
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
