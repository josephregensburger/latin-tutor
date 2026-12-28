#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/022e2a2fb54efccc79b426ac3169e4ab7875ddf8002434933f405c0b79c0c443/contract';
import endContract from '../../snapshots/022e2a2fb54efccc79b426ac3169e4ab7875ddf8002434933f405c0b79c0c443/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/395605285f9280fbe739df49da2fb7b32ee8ebb3f343475f41e2487fc35f55a2/contract';
import startContract from '../../snapshots/395605285f9280fbe739df49da2fb7b32ee8ebb3f343475f41e2487fc35f55a2/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, primaryKey, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'ActivityOrigin',
        members: ['DOCUMENT', 'VERBAL', 'MANUAL', 'GENERATED'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'CountUnit',
        members: [
          'LEXICAL_ENTRIES',
          'PARADIGMS',
          'FORM_CELLS',
          'PHRASES',
          'SENTENCES',
          'ITEMS',
          'UNSPECIFIED',
        ],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'DrillType',
        members: [
          'LEXICAL_RECALL',
          'PRINCIPAL_PARTS',
          'STEM_IDENTIFICATION',
          'FORM_PRODUCTION',
          'FORM_ANALYSIS',
          'CONJUGATION',
          'SYNOPSIS',
          'DECLENSION',
          'ENDINGS_CHART',
          'CASE_FUNCTION',
          'CONCEPT_CONTRAST',
          'INFINITIVE_IMPERATIVE',
          'IDIOM_RECALL',
          'NUMERAL_RECALL',
          'SENTENCE_PARSING',
          'TRANSLATION',
          'OTHER',
        ],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'SchoolActivityKind',
        members: ['HOMEWORK', 'QUIZ', 'TEST'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'SelectionMode',
        members: ['ALL', 'SUBSET', 'FIXED_ITEMS', 'UNSPECIFIED'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'SourceCoverage',
        members: [
          'ANNOUNCEMENT_ONLY',
          'STUDY_SPECIFICATION',
          'ASSIGNED_PROMPTS',
          'ACTUAL_ASSESSMENT',
          'SYLLABUS_ONLY',
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'activity_section',
        columns: [
          col('activity_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('count_unit', '"CountUnit"', {
            notNull: true,
            default: lit('UNSPECIFIED'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'CountUnit' } },
          }),
          col('course_run_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('expected_count', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('instructions', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('label', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('max_points', 'numeric(10,2)', {
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 10, scale: 2 },
            },
          }),
          col('ordinal', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('selection_mode', '"SelectionMode"', {
            notNull: true,
            default: lit('UNSPECIFIED'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'SelectionMode' } },
          }),
          col('source_locator', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('task_type', '"DrillType"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'DrillType' } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'school_activity',
        columns: [
          col('course_day_id', 'int8', { codecRef: { codecId: 'pg/int8@1' } }),
          col('course_run_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('coverage', '"SourceCoverage"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'SourceCoverage' } },
          }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('kind', '"SchoolActivityKind"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'SchoolActivityKind' } },
          }),
          col('origin', '"ActivityOrigin"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ActivityOrigin' } },
          }),
          col('source_code', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('source_document_id', 'int8', { codecRef: { codecId: 'pg/int8@1' } }),
          col('source_locator', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'school_item',
        columns: [
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('max_points', 'numeric(10,2)', {
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 10, scale: 2 },
            },
          }),
          col('ordinal', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('prompt', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('section_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('source_locator', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'section_curriculum_list',
        columns: [
          col('course_run_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('list_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('section_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
        ],
        constraints: [primaryKey(['section_id', 'list_id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'activity_section',
        index: 'activity_section_activity_id_ordinal_key',
        columns: ['activity_id', 'ordinal'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'activity_section',
        index: 'activity_section_id_course_run_id_key',
        columns: ['id', 'course_run_id'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'course_day',
        index: 'course_day_id_course_run_id_key',
        columns: ['id', 'course_run_id'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'curriculum_list',
        index: 'curriculum_list_id_course_run_id_key',
        columns: ['id', 'course_run_id'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'school_activity',
        index: 'school_activity_course_day_id_kind_source_code_key',
        columns: ['course_day_id', 'kind', 'source_code'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'school_activity',
        index: 'school_activity_course_run_id_idx',
        columns: ['course_run_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'school_activity',
        index: 'school_activity_id_course_run_id_key',
        columns: ['id', 'course_run_id'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'school_item',
        index: 'school_item_section_id_ordinal_key',
        columns: ['section_id', 'ordinal'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'section_curriculum_list',
        index: 'section_curriculum_list_list_id_idx',
        columns: ['list_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'activity_section',
        foreignKey: {
          name: 'activity_section_activity_id_course_run_id_fkey',
          columns: ['activity_id', 'course_run_id'],
          references: {
            schema: 'public',
            table: 'school_activity',
            columns: ['id', 'course_run_id'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'school_activity',
        foreignKey: {
          name: 'school_activity_course_run_id_fkey',
          columns: ['course_run_id'],
          references: { schema: 'public', table: 'course_run', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'school_activity',
        foreignKey: {
          name: 'school_activity_course_day_id_course_run_id_fkey',
          columns: ['course_day_id', 'course_run_id'],
          references: { schema: 'public', table: 'course_day', columns: ['id', 'course_run_id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'school_activity',
        foreignKey: {
          name: 'school_activity_source_document_id_fkey',
          columns: ['source_document_id'],
          references: { schema: 'public', table: 'source_document', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'school_item',
        foreignKey: {
          name: 'school_item_section_id_fkey',
          columns: ['section_id'],
          references: { schema: 'public', table: 'activity_section', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'section_curriculum_list',
        foreignKey: {
          name: 'section_curriculum_list_list_id_course_run_id_fkey',
          columns: ['list_id', 'course_run_id'],
          references: {
            schema: 'public',
            table: 'curriculum_list',
            columns: ['id', 'course_run_id'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'section_curriculum_list',
        foreignKey: {
          name: 'section_curriculum_list_section_id_course_run_id_fkey',
          columns: ['section_id', 'course_run_id'],
          references: {
            schema: 'public',
            table: 'activity_section',
            columns: ['id', 'course_run_id'],
          },
          onDelete: 'restrict',
        },
      }),
      rawSql({
        id: 'school.activities.v1',
        label: 'Enforce school provenance, coverage and stated scope',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'School tables exist',
          sql: `SELECT to_regclass('public.school_activity') IS NOT NULL
            AND to_regclass('public.activity_section') IS NOT NULL
            AND to_regclass('public.school_item') IS NOT NULL AS result`,
        }],
        execute: [{
          description: 'Apply ADR 006 to school activities',
          sql: `ALTER TABLE public.school_activity ADD CONSTRAINT school_activity_source_chk CHECK (
            origin <> 'GENERATED' AND title ~ '[^[:space:]]'
            AND (source_code IS NULL OR source_code ~ '[^[:space:]]')
            AND (source_locator IS NULL OR source_locator ~ '[^[:space:]]')
            AND (source_document_id IS NOT NULL OR (origin <> 'DOCUMENT' AND source_locator IS NULL)))`,
        }, {
          description: 'Validate section order and known quantities',
          sql: `ALTER TABLE public.activity_section ADD CONSTRAINT activity_section_scope_chk CHECK (
            ordinal > 0 AND expected_count >= 0 AND max_points >= 0 AND max_points <> 'NaN'::numeric
            AND (source_locator IS NULL OR source_locator ~ '[^[:space:]]'))`,
        }, {
          description: 'Reject empty prompts and invalid item quantities',
          sql: `ALTER TABLE public.school_item ADD CONSTRAINT school_item_scope_chk CHECK (
            ordinal > 0 AND prompt ~ '[^[:space:]]' AND max_points >= 0 AND max_points <> 'NaN'::numeric
            AND (source_locator IS NULL OR source_locator ~ '[^[:space:]]'))`,
        }, {
          description: 'Check prompt coverage and inherited document links after edits at any level',
          sql: `CREATE FUNCTION public.check_school_material() RETURNS trigger
            LANGUAGE plpgsql AS $$
            DECLARE target_id bigint;
                    documented boolean;
                    supplied boolean;
            BEGIN
              -- Lock the containing rows before reading their current source and coverage.
              IF TG_TABLE_NAME = 'school_item' THEN
                SELECT activity_id INTO target_id FROM public.activity_section
                  WHERE id = NEW.section_id FOR SHARE;
              ELSIF TG_TABLE_NAME = 'activity_section' THEN
                target_id := NEW.activity_id;
              ELSE
                target_id := NEW.id;
              END IF;
              SELECT source_document_id IS NOT NULL, coverage IN ('ASSIGNED_PROMPTS','ACTUAL_ASSESSMENT')
                INTO documented, supplied FROM public.school_activity WHERE id = target_id FOR SHARE;
              IF EXISTS (
                SELECT FROM public.activity_section s LEFT JOIN public.school_item i ON i.section_id = s.id
                WHERE s.activity_id = target_id AND (
                  (NOT supplied AND i.id IS NOT NULL) OR
                  (NOT documented AND (s.source_locator IS NOT NULL OR i.source_locator IS NOT NULL)))
              ) THEN
                RAISE EXCEPTION 'School material requires compatible coverage and document references'
                  USING ERRCODE = '23514';
              END IF;
              RETURN NEW;
            END $$`,
        }, {
          description: 'Prevent incompatible coverage or document removal',
          sql: `CREATE TRIGGER school_activity_material AFTER UPDATE OF coverage, source_document_id
            ON public.school_activity FOR EACH ROW EXECUTE FUNCTION public.check_school_material()`,
        }, {
          description: 'Check section moves and citations',
          sql: `CREATE TRIGGER school_section_material AFTER INSERT OR UPDATE OF activity_id, source_locator
            ON public.activity_section FOR EACH ROW EXECUTE FUNCTION public.check_school_material()`,
        }, {
          description: 'Check supplied items and citations',
          sql: `CREATE TRIGGER school_item_material AFTER INSERT OR UPDATE OF section_id, source_locator
            ON public.school_item FOR EACH ROW EXECUTE FUNCTION public.check_school_material()`,
        }],
        postcheck: [{
          description: 'All school checks and triggers installed',
          sql: `SELECT count(*) = 3 AND (SELECT count(*) = 3 FROM pg_trigger WHERE tgenabled = 'O'
            AND tgfoid = to_regprocedure('public.check_school_material()')) AS result
            FROM pg_constraint WHERE convalidated AND connamespace = 'public'::regnamespace
            AND conname IN ('school_activity_source_chk','activity_section_scope_chk','school_item_scope_chk')`,
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
