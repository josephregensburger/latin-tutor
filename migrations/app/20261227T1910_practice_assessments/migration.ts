#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1f422f84608935a0c04dc440ce6f1be22fc0bb269763f53d3359abf618ebb31b/contract';
import startContract from '../../snapshots/1f422f84608935a0c04dc440ce6f1be22fc0bb269763f53d3359abf618ebb31b/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/47715f982fb975eecaffffd85a87823b2aa83462af63d3dc33016cd73f985d2b/contract';
import endContract from '../../snapshots/47715f982fb975eecaffffd85a87823b2aa83462af63d3dc33016cd73f985d2b/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  rawSql,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'ResponseConfidence',
        members: ['CONFIDENT', 'UNCERTAIN'],
      }),
      this.createTable({
        schema: 'public',
        table: 'practice_accepted_answer',
        columns: [
          col('answer', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('item_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('ordinal', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['item_id', 'ordinal'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'practice_assessment',
        columns: [
          col('completed_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('learning_activity_id', 'int8', { codecRef: { codecId: 'pg/int8@1' } }),
          col('person_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('started_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'practice_item',
        columns: [
          col('acknowledged_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('answer_policy_key', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('answer_policy_version', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('assessment_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('explanation', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('generator_version', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('hints_used', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('lexeme_id', 'int8', { codecRef: { codecId: 'pg/int8@1' } }),
          col('mode', '"LearningMode"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'LearningMode' } },
          }),
          col('ordinal', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('prompt', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('school_item_id', 'int8', { codecRef: { codecId: 'pg/int8@1' } }),
          col('seed', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('served_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('template_key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('template_version', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('word_form_id', 'int8', { codecRef: { codecId: 'pg/int8@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'practice_item_competency',
        columns: [
          col('cognitive_level', '"CognitiveLevel"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'CognitiveLevel' } },
          }),
          col('competency_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('item_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('knowledge_type', '"KnowledgeType"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'KnowledgeType' } },
          }),
        ],
        constraints: [
          primaryKey(['item_id', 'competency_id', 'cognitive_level', 'knowledge_type']),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'practice_response',
        columns: [
          col('answer', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('confidence', '"ResponseConfidence"', {
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ResponseConfidence' } },
          }),
          col('correct', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
          col('feedback', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('feedback_shown_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('item_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('submitted_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('unsure', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
        ],
        constraints: [primaryKey(['item_id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'practice_assessment',
        index: 'practice_assessment_person_id_started_at_idx',
        columns: ['person_id', 'started_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'practice_item',
        index: 'practice_item_assessment_id_ordinal_key',
        columns: ['assessment_id', 'ordinal'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'practice_item_competency',
        index: 'practice_item_competency_competency_id_idx',
        columns: ['competency_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'practice_accepted_answer',
        foreignKey: {
          name: 'practice_accepted_answer_item_id_fkey',
          columns: ['item_id'],
          references: { schema: 'public', table: 'practice_item', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'practice_assessment',
        foreignKey: {
          name: 'practice_assessment_person_id_fkey',
          columns: ['person_id'],
          references: { schema: 'public', table: 'person', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'practice_assessment',
        foreignKey: {
          name: 'practice_assessment_learning_activity_id_fkey',
          columns: ['learning_activity_id'],
          references: { schema: 'public', table: 'learning_activity', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'practice_item',
        foreignKey: {
          name: 'practice_item_assessment_id_fkey',
          columns: ['assessment_id'],
          references: { schema: 'public', table: 'practice_assessment', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'practice_item',
        foreignKey: {
          name: 'practice_item_lexeme_id_word_form_id_fkey',
          columns: ['lexeme_id', 'word_form_id'],
          references: { schema: 'public', table: 'word_form', columns: ['lexeme_id', 'id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'practice_item',
        foreignKey: {
          name: 'practice_item_lexeme_id_fkey',
          columns: ['lexeme_id'],
          references: { schema: 'public', table: 'lexeme', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'practice_item',
        foreignKey: {
          name: 'practice_item_school_item_id_fkey',
          columns: ['school_item_id'],
          references: { schema: 'public', table: 'school_item', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'practice_item_competency',
        foreignKey: {
          name: 'practice_item_competency_competency_id_fkey',
          columns: ['competency_id'],
          references: { schema: 'public', table: 'competency', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'practice_item_competency',
        foreignKey: {
          name: 'practice_item_competency_item_id_fkey',
          columns: ['item_id'],
          references: { schema: 'public', table: 'practice_item', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'practice_response',
        foreignKey: {
          name: 'practice_response_item_id_fkey',
          columns: ['item_id'],
          references: { schema: 'public', table: 'practice_item', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      rawSql({
        id: 'practice.integrity.v1',
        label: 'Protect person-owned practice snapshots and evidence',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Practice tables exist',
          sql: `SELECT to_regclass('public.practice_response') IS NOT NULL AS result`,
        }],
        execute: [
          { description: 'Validate assessment timestamps', sql: `ALTER TABLE public.practice_assessment
            ADD CONSTRAINT practice_dates_chk CHECK (completed_at >= started_at)` },
          { description: 'Require complete snapshot provenance and mode-specific fields', sql: `ALTER TABLE public.practice_item
            ADD CONSTRAINT practice_item_chk CHECK (
              ordinal > 0 AND prompt ~ '[^[:space:]]' AND template_key ~ '[^[:space:]]' AND template_version > 0
              AND (word_form_id IS NULL OR lexeme_id IS NOT NULL)
              AND ((generator_version IS NULL AND seed IS NULL) OR
                (generator_version IS NOT NULL AND generator_version ~ '[^[:space:]]'
                 AND seed IS NOT NULL AND seed ~ '[^[:space:]]'))
              AND ((mode = 'LEARN' AND answer_policy_key IS NULL AND answer_policy_version IS NULL)
                OR (mode <> 'LEARN' AND answer_policy_key IS NOT NULL AND answer_policy_key ~ '[^[:space:]]'
                    AND answer_policy_version IS NOT NULL AND answer_policy_version > 0))
              AND (hints_used = 0 OR (mode = 'GUIDED' AND served_at IS NOT NULL AND hints_used > 0))
              AND (acknowledged_at IS NULL OR (mode = 'LEARN' AND served_at IS NOT NULL
                   AND acknowledged_at >= served_at)))` },
          { description: 'Require ordered nonblank answer variants', sql: `ALTER TABLE public.practice_accepted_answer
            ADD CONSTRAINT practice_variant_chk CHECK (ordinal > 0 AND answer ~ '[^[:space:]]')` },
          { description: 'Keep explicit uncertainty separate from confidence and grading', sql: `ALTER TABLE public.practice_response
            ADD CONSTRAINT practice_response_chk CHECK (
              ((unsure AND answer IS NULL AND correct IS NULL)
              OR (NOT unsure AND answer IS NOT NULL AND answer ~ '[^[:space:]]'))
              AND feedback_shown_at >= submitted_at)` },
          { description: 'Validate practice_assessment', sql: `CREATE FUNCTION public.guard_practice_assessment() RETURNS trigger
            LANGUAGE plpgsql AS $$
            
            BEGIN
              IF TG_OP = 'UPDATE' AND ((NEW.id, NEW.person_id, NEW.learning_activity_id, NEW.started_at)
                  IS DISTINCT FROM (OLD.id, OLD.person_id, OLD.learning_activity_id, OLD.started_at)
                  OR OLD.completed_at IS NOT NULL) THEN
                RAISE EXCEPTION 'Assessment identity and completion are final' USING ERRCODE='23514';
              END IF;
              IF NEW.completed_at IS NOT NULL AND (TG_OP = 'INSERT'
                OR NOT EXISTS (SELECT FROM public.practice_item WHERE assessment_id=NEW.id)
                OR EXISTS (SELECT FROM public.practice_item i
                  LEFT JOIN public.practice_response r ON r.item_id=i.id
                  WHERE i.assessment_id=NEW.id AND (i.served_at IS NULL
                    OR coalesce(i.acknowledged_at,r.submitted_at) IS NULL
                    OR coalesce(i.acknowledged_at,r.submitted_at) > NEW.completed_at))) THEN
                RAISE EXCEPTION 'Assessment has unfinished items' USING ERRCODE='23514';
              END IF;
              RETURN NEW;
            END $$` },
          { description: 'Protect practice_assessment', sql: `CREATE TRIGGER guard_practice_assessment BEFORE INSERT OR UPDATE
            ON public.practice_assessment FOR EACH ROW EXECUTE FUNCTION public.guard_practice_assessment()` },
          { description: 'Validate practice_item', sql: `CREATE FUNCTION public.guard_practice_item() RETURNS trigger
            LANGUAGE plpgsql AS $$
            DECLARE run public.practice_assessment%ROWTYPE;
            BEGIN
              IF TG_OP='DELETE' THEN
                IF OLD.served_at IS NOT NULL THEN
                  RAISE EXCEPTION 'Cannot delete a served item' USING ERRCODE='23514';
                END IF;
                RETURN OLD;
              END IF;
              IF TG_OP='UPDATE' AND (NEW.id,NEW.assessment_id) IS DISTINCT FROM (OLD.id,OLD.assessment_id) THEN
                RAISE EXCEPTION 'Cannot transfer a practice item' USING ERRCODE='23514';
              END IF;
              SELECT * INTO run FROM public.practice_assessment WHERE id=NEW.assessment_id FOR SHARE;
              IF run.completed_at IS NOT NULL OR NEW.served_at < run.started_at THEN
                RAISE EXCEPTION 'Outside assessment window' USING ERRCODE='23514';
              END IF;
              IF TG_OP='UPDATE' AND OLD.served_at IS NOT NULL THEN
                IF NEW.hints_used < OLD.hints_used OR OLD.acknowledged_at IS NOT NULL
                   OR EXISTS (SELECT FROM public.practice_response WHERE item_id=NEW.id) THEN
                  RAISE EXCEPTION 'Assistance or completion is final' USING ERRCODE='23514';
                END IF;
                OLD.hints_used := NEW.hints_used;
                OLD.acknowledged_at := NEW.acknowledged_at;
                IF OLD IS DISTINCT FROM NEW THEN
                  RAISE EXCEPTION 'Served item is immutable' USING ERRCODE='23514';
                END IF;
              ELSIF NEW.served_at IS NOT NULL THEN
                IF NOT EXISTS (SELECT FROM public.practice_item_competency WHERE item_id=NEW.id)
                  OR (NEW.mode <> 'LEARN') IS DISTINCT FROM
                    EXISTS (SELECT FROM public.practice_accepted_answer WHERE item_id=NEW.id) THEN
                  RAISE EXCEPTION 'Check item demands and answer variants before serving' USING ERRCODE='23514';
                END IF;
              END IF;
              RETURN NEW;
            END $$` },
          { description: 'Protect practice_item', sql: `CREATE TRIGGER guard_practice_item BEFORE INSERT OR UPDATE OR DELETE
            ON public.practice_item FOR EACH ROW EXECUTE FUNCTION public.guard_practice_item()` },
          { description: 'Freeze variant and demand rows when served', sql: `CREATE FUNCTION public.guard_practice_snapshot() RETURNS trigger
            LANGUAGE plpgsql AS $$
            DECLARE stamp timestamptz;
            BEGIN
              FOR stamp IN SELECT served_at FROM public.practice_item
                WHERE id IN (OLD.item_id, NEW.item_id) ORDER BY id FOR SHARE
              LOOP
                IF stamp IS NOT NULL THEN
                  RAISE EXCEPTION 'Served snapshot is immutable' USING ERRCODE='23514';
                END IF;
              END LOOP;
              IF TG_OP='DELETE' THEN RETURN OLD; END IF;
              RETURN NEW;
            END $$` },
          { description: 'Freeze practice_accepted_answer', sql: `CREATE TRIGGER guard_practice_accepted_answer BEFORE INSERT OR UPDATE OR DELETE
            ON public.practice_accepted_answer FOR EACH ROW EXECUTE FUNCTION public.guard_practice_snapshot()` },
          { description: 'Freeze practice_item_competency', sql: `CREATE TRIGGER guard_practice_item_competency BEFORE INSERT OR UPDATE OR DELETE
            ON public.practice_item_competency FOR EACH ROW EXECUTE FUNCTION public.guard_practice_snapshot()` },
          { description: 'Validate practice_response', sql: `CREATE FUNCTION public.guard_practice_response() RETURNS trigger
            LANGUAGE plpgsql AS $$
            DECLARE item public.practice_item%ROWTYPE; finished timestamptz;
            BEGIN
              IF TG_OP='DELETE' THEN
                RAISE EXCEPTION 'Responses are final' USING ERRCODE='23514';
              END IF;
              IF TG_OP='UPDATE' THEN
                -- Permit deferred grading and first feedback display, never a replacement submission.
                IF OLD.correct IS NULL THEN OLD.correct := NEW.correct; END IF;
                IF OLD.feedback IS NULL THEN OLD.feedback := NEW.feedback; END IF;
                IF OLD.feedback_shown_at IS NULL THEN OLD.feedback_shown_at := NEW.feedback_shown_at; END IF;
                IF OLD IS DISTINCT FROM NEW THEN
                  RAISE EXCEPTION 'Cannot replace recorded evidence' USING ERRCODE='23514';
                END IF;
              END IF;
              SELECT * INTO item FROM public.practice_item WHERE id=NEW.item_id FOR UPDATE;
              IF NOT FOUND THEN RAISE EXCEPTION 'Missing item' USING ERRCODE='23503'; END IF;
              SELECT completed_at INTO finished FROM public.practice_assessment WHERE id=item.assessment_id FOR SHARE;
              IF item.mode='LEARN' OR item.served_at IS NULL OR NEW.submitted_at < item.served_at
                 OR (TG_OP='INSERT' AND finished IS NOT NULL) THEN
                RAISE EXCEPTION 'Item cannot receive a response' USING ERRCODE='23514';
              END IF;
              IF item.mode='EXAM' AND NEW.feedback_shown_at IS NOT NULL
                AND (finished IS NULL OR NEW.feedback_shown_at < finished) THEN
                RAISE EXCEPTION 'Exam feedback is deferred' USING ERRCODE='23514';
              END IF;
              RETURN NEW;
            END $$` },
          { description: 'Protect practice_response', sql: `CREATE TRIGGER guard_practice_response BEFORE INSERT OR UPDATE OR DELETE
            ON public.practice_response FOR EACH ROW EXECUTE FUNCTION public.guard_practice_response()` },
        ],
        postcheck: [{
          description: 'Practice constraints and guards are installed',
          sql: `SELECT count(*) = 4 AND (SELECT count(*) = 5 FROM pg_trigger
            WHERE tgenabled='O' AND tgrelid IN ('public.practice_assessment'::regclass,
              'public.practice_item'::regclass,'public.practice_response'::regclass,
              'public.practice_accepted_answer'::regclass,'public.practice_item_competency'::regclass)
              AND tgname LIKE 'guard_practice_%') AS result FROM pg_constraint
            WHERE convalidated AND connamespace='public'::regnamespace
              AND conname IN ('practice_dates_chk','practice_item_chk','practice_variant_chk','practice_response_chk')`,
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
