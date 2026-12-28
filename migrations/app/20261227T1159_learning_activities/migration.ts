#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1f422f84608935a0c04dc440ce6f1be22fc0bb269763f53d3359abf618ebb31b/contract';
import endContract from '../../snapshots/1f422f84608935a0c04dc440ce6f1be22fc0bb269763f53d3359abf618ebb31b/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/8fb0e0a8d547af264d4c2f8bc28ecad92b8af95f9f89f2c6227f3b85d5551c98/contract';
import startContract from '../../snapshots/8fb0e0a8d547af264d4c2f8bc28ecad92b8af95f9f89f2c6227f3b85d5551c98/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, primaryKey, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LearningActivityReviewStatus',
        members: ['PENDING', 'APPROVED', 'REJECTED'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LearningFormat',
        members: ['LESSON', 'EXERCISE_SET', 'WORKED_EXAMPLE', 'INTERACTIVE_INVESTIGATION'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LearningMode',
        members: ['LEARN', 'GUIDED', 'INDEPENDENT', 'EXAM'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LearningPurpose',
        members: [
          'ACQUISITION',
          'REINFORCEMENT',
          'REMEDIATION',
          'EXPLORATION',
          'DIAGNOSIS',
          'EVALUATION',
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'learning_activity',
        columns: [
          col('activity_key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('format', '"LearningFormat"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'LearningFormat' } },
          }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('origin', '"ActivityOrigin"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ActivityOrigin' } },
          }),
          col('purpose', '"LearningPurpose"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'LearningPurpose' } },
          }),
          col('review_status', '"LearningActivityReviewStatus"', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: {
              codecId: 'pg/enum@1',
              typeParams: { typeName: 'LearningActivityReviewStatus' },
            },
          }),
          col('source_document_id', 'int8', { codecRef: { codecId: 'pg/int8@1' } }),
          col('source_locator', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('version', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'learning_activity_competency',
        columns: [
          col('activity_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('competency_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
        ],
        constraints: [primaryKey(['activity_id', 'competency_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'learning_activity_section',
        columns: [
          col('activity_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('section_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
        ],
        constraints: [primaryKey(['activity_id', 'section_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'learning_activity_step',
        columns: [
          col('activity_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('instruction', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('mode', '"LearningMode"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'LearningMode' } },
          }),
          col('ordinal', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('template_key', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('template_version', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['activity_id', 'ordinal'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'learning_step_competency',
        columns: [
          col('activity_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('cognitive_level', '"CognitiveLevel"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'CognitiveLevel' } },
          }),
          col('competency_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('knowledge_type', '"KnowledgeType"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'KnowledgeType' } },
          }),
          col('ordinal', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey([
            'activity_id',
            'ordinal',
            'competency_id',
            'cognitive_level',
            'knowledge_type',
          ]),
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'learning_activity',
        index: 'learning_activity_activity_key_version_key',
        columns: ['activity_key', 'version'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'learning_activity_competency',
        index: 'learning_activity_competency_competency_id_idx',
        columns: ['competency_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'learning_activity_section',
        index: 'learning_activity_section_section_id_idx',
        columns: ['section_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'learning_step_competency',
        index: 'learning_step_competency_activity_id_competency_id_idx',
        columns: ['activity_id', 'competency_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'learning_activity',
        foreignKey: {
          name: 'learning_activity_source_document_id_fkey',
          columns: ['source_document_id'],
          references: { schema: 'public', table: 'source_document', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'learning_activity_competency',
        foreignKey: {
          name: 'learning_activity_competency_competency_id_fkey',
          columns: ['competency_id'],
          references: { schema: 'public', table: 'competency', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'learning_activity_competency',
        foreignKey: {
          name: 'learning_activity_competency_activity_id_fkey',
          columns: ['activity_id'],
          references: { schema: 'public', table: 'learning_activity', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'learning_activity_section',
        foreignKey: {
          name: 'learning_activity_section_section_id_fkey',
          columns: ['section_id'],
          references: { schema: 'public', table: 'activity_section', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'learning_activity_section',
        foreignKey: {
          name: 'learning_activity_section_activity_id_fkey',
          columns: ['activity_id'],
          references: { schema: 'public', table: 'learning_activity', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'learning_activity_step',
        foreignKey: {
          name: 'learning_activity_step_activity_id_fkey',
          columns: ['activity_id'],
          references: { schema: 'public', table: 'learning_activity', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'learning_step_competency',
        foreignKey: {
          name: 'learning_step_competency_activity_id_competency_id_fkey',
          columns: ['activity_id', 'competency_id'],
          references: {
            schema: 'public',
            table: 'learning_activity_competency',
            columns: ['activity_id', 'competency_id'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'learning_step_competency',
        foreignKey: {
          name: 'learning_step_competency_activity_id_ordinal_fkey',
          columns: ['activity_id', 'ordinal'],
          references: {
            schema: 'public',
            table: 'learning_activity_step',
            columns: ['activity_id', 'ordinal'],
          },
          onDelete: 'restrict',
        },
      }),
      rawSql({
        id: 'learning.activities.v1',
        label: 'Protect reviewed lessons and validate step content',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Learning tables exist',
          sql: `SELECT to_regclass('public.learning_activity') IS NOT NULL
            AND to_regclass('public.learning_activity_step') IS NOT NULL AS result`,
        }],
        execute: [{
          description: 'Require revision identity and valid provenance',
          sql: `ALTER TABLE public.learning_activity ADD CONSTRAINT learning_activity_identity_chk CHECK (
            version > 0 AND activity_key ~ '[^[:space:]]' AND title ~ '[^[:space:]]'
            AND (source_locator IS NULL OR source_locator ~ '[^[:space:]]')
            AND (source_document_id IS NOT NULL OR (origin <> 'DOCUMENT' AND source_locator IS NULL)))`,
        }, {
          description: 'Separate instruction from versioned practice',
          sql: `ALTER TABLE public.learning_activity_step ADD CONSTRAINT learning_step_content_chk CHECK (
            ordinal > 0 AND (
              (mode = 'LEARN' AND instruction IS NOT NULL AND instruction ~ '[^[:space:]]'
                AND template_key IS NULL AND template_version IS NULL)
              OR (mode IN ('GUIDED','INDEPENDENT','EXAM') AND instruction IS NULL
                AND template_key IS NOT NULL AND template_key ~ '[^[:space:]]'
                AND template_version IS NOT NULL AND template_version > 0)))`,
        }, {
          description: 'Require complete targets and steps before approving a revision',
          sql: `CREATE FUNCTION public.check_learning_revision() RETURNS trigger
            LANGUAGE plpgsql AS $$
            BEGIN
              IF TG_OP <> 'INSERT' AND OLD.review_status <> 'PENDING' THEN
                -- A reviewed revision can be withdrawn without changing its content.
                IF TG_OP = 'UPDATE' AND NEW.review_status = 'REJECTED' THEN
                  OLD.review_status := NEW.review_status;
                  IF OLD IS NOT DISTINCT FROM NEW THEN RETURN NEW; END IF;
                END IF;
                RAISE EXCEPTION 'Create a new revision for reviewed content' USING ERRCODE = '23514';
              END IF;
              IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
              IF NEW.review_status = 'APPROVED' AND (
                TG_OP = 'INSERT' OR NOT EXISTS (
                  SELECT FROM public.learning_activity_step WHERE activity_id = NEW.id)
                OR EXISTS (SELECT FROM public.learning_activity_step s WHERE s.activity_id = NEW.id
                  AND NOT EXISTS (SELECT FROM public.learning_step_competency d
                    WHERE d.activity_id = s.activity_id AND d.ordinal = s.ordinal))
                OR EXISTS (SELECT FROM public.learning_activity_competency c WHERE c.activity_id = NEW.id
                  AND NOT EXISTS (SELECT FROM public.learning_step_competency d
                    WHERE d.activity_id = c.activity_id AND d.competency_id = c.competency_id))
              ) THEN
                RAISE EXCEPTION 'Map each step and target before approval' USING ERRCODE = '23514';
              END IF;
              RETURN NEW;
            END $$`,
        }, {
          description: 'Guard revision approval and withdrawal',
          sql: `CREATE TRIGGER learning_revision_guard BEFORE INSERT OR UPDATE OR DELETE
            ON public.learning_activity FOR EACH ROW EXECUTE FUNCTION public.check_learning_revision()`,
        }, {
          description: 'Lock both revisions on dependent row edits',
          sql: `CREATE FUNCTION public.guard_learning_content() RETURNS trigger
            LANGUAGE plpgsql AS $$
            DECLARE revision_status public."LearningActivityReviewStatus";
            BEGIN
              FOR revision_status IN
                SELECT review_status FROM public.learning_activity
                  WHERE id IN (OLD.activity_id, NEW.activity_id) ORDER BY id FOR SHARE
              LOOP
                IF revision_status <> 'PENDING' THEN
                  RAISE EXCEPTION 'Only pending revisions can be edited' USING ERRCODE = '23514';
                END IF;
              END LOOP;
              IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
              RETURN NEW;
            END $$`,
        }, {
          description: 'Protect learning_activity_step edits',
          sql: `CREATE TRIGGER learning_content_guard BEFORE INSERT OR UPDATE OR DELETE
            ON public.learning_activity_step FOR EACH ROW EXECUTE FUNCTION public.guard_learning_content()`,
        }, {
          description: 'Protect learning_activity_competency edits',
          sql: `CREATE TRIGGER learning_content_guard BEFORE INSERT OR UPDATE OR DELETE
            ON public.learning_activity_competency FOR EACH ROW EXECUTE FUNCTION public.guard_learning_content()`,
        }, {
          description: 'Protect learning_step_competency edits',
          sql: `CREATE TRIGGER learning_content_guard BEFORE INSERT OR UPDATE OR DELETE
            ON public.learning_step_competency FOR EACH ROW EXECUTE FUNCTION public.guard_learning_content()`,
        }, {
          description: 'Protect learning_activity_section edits',
          sql: `CREATE TRIGGER learning_content_guard BEFORE INSERT OR UPDATE OR DELETE
            ON public.learning_activity_section FOR EACH ROW EXECUTE FUNCTION public.guard_learning_content()`,
        }],
        postcheck: [{
          description: 'Learning checks and triggers installed',
          sql: `SELECT count(*) = 2 AND (SELECT count(*) = 5 FROM pg_trigger WHERE tgenabled = 'O'
            AND tgfoid IN (to_regprocedure('public.check_learning_revision()'),
              to_regprocedure('public.guard_learning_content()'))) AS result
            FROM pg_constraint WHERE convalidated AND connamespace = 'public'::regnamespace
              AND conname IN ('learning_activity_identity_chk','learning_step_content_chk')`,
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
