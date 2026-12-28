#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/030a2a0b007ce34e80cd9bdf5822189cec1f20129e7570f2bc1b793cb7453b77/contract';
import startContract from '../../snapshots/030a2a0b007ce34e80cd9bdf5822189cec1f20129e7570f2bc1b793cb7453b77/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/8fb0e0a8d547af264d4c2f8bc28ecad92b8af95f9f89f2c6227f3b85d5551c98/contract';
import endContract from '../../snapshots/8fb0e0a8d547af264d4c2f8bc28ecad92b8af95f9f89f2c6227f3b85d5551c98/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, rawSql, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'CompetencyDecisionSource',
        members: ['MANUAL', 'SOFTWARE', 'BUSINESS_RULE'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'CompetencyStatus',
        members: ['UNASSESSED', 'IN_PROGRESS', 'ACHIEVED', 'NEEDS_REVIEW'],
      }),
      this.createTable({
        schema: 'public',
        table: 'competency_prerequisite',
        columns: [
          col('competency_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('language_code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('prerequisite_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
        ],
        constraints: [primaryKey(['competency_id', 'prerequisite_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'person',
        columns: [
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('is_test_user', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'person_competency',
        columns: [
          col('achieved_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('competency_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('decision_source', '"CompetencyDecisionSource"', {
            notNull: true,
            codecRef: {
              codecId: 'pg/enum@1',
              typeParams: { typeName: 'CompetencyDecisionSource' },
            },
          }),
          col('person_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('status', '"CompetencyStatus"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'CompetencyStatus' } },
          }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['person_id', 'competency_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'person_competency_history',
        columns: [
          col('competency_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('decision_source', '"CompetencyDecisionSource"', {
            notNull: true,
            codecRef: {
              codecId: 'pg/enum@1',
              typeParams: { typeName: 'CompetencyDecisionSource' },
            },
          }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('person_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('recorded_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('status', '"CompetencyStatus"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'CompetencyStatus' } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'competency_prerequisite',
        index: 'competency_prerequisite_prerequisite_id_idx',
        columns: ['prerequisite_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'person_competency',
        index: 'person_competency_competency_id_idx',
        columns: ['competency_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'person_competency_history',
        index: 'person_competency_history_person_id_competency_id_id_idx',
        columns: ['person_id', 'competency_id', 'id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'competency_prerequisite',
        foreignKey: {
          name: 'competency_prerequisite_competency_id_language_code_fkey',
          columns: ['competency_id', 'language_code'],
          references: { schema: 'public', table: 'competency', columns: ['id', 'language_code'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'competency_prerequisite',
        foreignKey: {
          name: 'competency_prerequisite_prerequisite_id_language_code_fkey',
          columns: ['prerequisite_id', 'language_code'],
          references: { schema: 'public', table: 'competency', columns: ['id', 'language_code'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'person_competency',
        foreignKey: {
          name: 'person_competency_competency_id_fkey',
          columns: ['competency_id'],
          references: { schema: 'public', table: 'competency', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'person_competency',
        foreignKey: {
          name: 'person_competency_person_id_fkey',
          columns: ['person_id'],
          references: { schema: 'public', table: 'person', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'person_competency_history',
        foreignKey: {
          name: 'person_competency_history_person_id_competency_id_fkey',
          columns: ['person_id', 'competency_id'],
          references: {
            schema: 'public',
            table: 'person_competency',
            columns: ['person_id', 'competency_id'],
          },
          onDelete: 'restrict',
        },
      }),
      rawSql({
        id: 'competency.state.v1',
        label: 'Validate prerequisites and record externally decided competency state',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Competency state and prerequisite tables exist',
          sql: `SELECT to_regclass('public.competency_prerequisite') IS NOT NULL
            AND to_regclass('public.person_competency') IS NOT NULL
            AND to_regclass('public.person_competency_history') IS NOT NULL AS result`,
        }],
        execute: [{
          description: 'Serialize rare graph edits and reject cycles',
          sql: `CREATE FUNCTION public.check_competency_graph() RETURNS trigger
            LANGUAGE plpgsql AS $$
            BEGIN
              -- A fixed repeatable-read snapshot cannot see edits committed while waiting.
              IF current_setting('transaction_isolation') = 'repeatable read' THEN
                RAISE EXCEPTION 'Use read committed or serializable for prerequisite edits';
              END IF;
              PERFORM pg_advisory_xact_lock('public.competency_prerequisite'::regclass::oid::bigint);
              IF EXISTS (
                WITH RECURSIVE paths(skill, dependency) AS (
                  SELECT competency_id, prerequisite_id FROM public.competency_prerequisite
                  UNION
                  SELECT p.skill, e.prerequisite_id FROM paths p
                    JOIN public.competency_prerequisite e ON e.competency_id = p.dependency
                ) SELECT FROM paths WHERE skill = dependency
              ) THEN
                RAISE EXCEPTION 'Competency prerequisite cycle' USING ERRCODE = '23514';
              END IF;
              RETURN NULL;
            END $$`,
        }, {
          description: 'Validate the whole graph after batched edits',
          sql: `CREATE TRIGGER competency_graph_acyclic AFTER INSERT OR UPDATE
            ON public.competency_prerequisite FOR EACH STATEMENT
            EXECUTE FUNCTION public.check_competency_graph()`,
        }, {
          description: 'Timestamp decisions without inferring a status',
          sql: `CREATE FUNCTION public.stamp_competency_decision() RETURNS trigger
            LANGUAGE plpgsql AS $$
            BEGIN
              IF TG_OP = 'UPDATE' AND (OLD.person_id, OLD.competency_id)
                IS DISTINCT FROM (NEW.person_id, NEW.competency_id) THEN
                RAISE EXCEPTION 'Cannot transfer competency state' USING ERRCODE = '23514';
              END IF;
              NEW.updated_at := clock_timestamp();
              IF NEW.status <> 'ACHIEVED' THEN
                NEW.achieved_at := NULL;
              ELSIF TG_OP = 'UPDATE' AND OLD.status = 'ACHIEVED' THEN
                NEW.achieved_at := OLD.achieved_at;
              ELSE
                NEW.achieved_at := NEW.updated_at;
              END IF;
              RETURN NEW;
            END $$`,
        }, {
          description: 'Keep owner and competency fixed',
          sql: `CREATE TRIGGER competency_decision_stamp BEFORE INSERT OR UPDATE
            ON public.person_competency FOR EACH ROW EXECUTE FUNCTION public.stamp_competency_decision()`,
        }, {
          description: 'Append the decision in the same transaction',
          sql: `CREATE FUNCTION public.record_competency_decision() RETURNS trigger
            LANGUAGE plpgsql AS $$
            BEGIN
              INSERT INTO public.person_competency_history
                (person_id, competency_id, status, decision_source, recorded_at)
                VALUES (NEW.person_id, NEW.competency_id, NEW.status, NEW.decision_source, NEW.updated_at);
              RETURN NEW;
            END $$`,
        }, {
          description: 'Record the initial decision and reassessments',
          sql: `CREATE TRIGGER competency_decision_log AFTER INSERT OR UPDATE
            ON public.person_competency FOR EACH ROW EXECUTE FUNCTION public.record_competency_decision()`,
        }, {
          description: 'Protect recorded history against direct edits',
          sql: `CREATE FUNCTION public.guard_competency_history() RETURNS trigger
            LANGUAGE plpgsql AS $$
            BEGIN
              IF TG_OP <> 'INSERT' OR pg_trigger_depth() < 2 THEN
                RAISE EXCEPTION 'Write decisions through person_competency' USING ERRCODE = '23514';
              END IF;
              RETURN NEW;
            END $$`,
        }, {
          description: 'Only append through the decision trigger',
          sql: `CREATE TRIGGER competency_history_guard BEFORE INSERT OR UPDATE OR DELETE
            ON public.person_competency_history FOR EACH ROW EXECUTE FUNCTION public.guard_competency_history()`,
        }],
        postcheck: [{
          description: 'Graph, decision and history triggers installed',
          sql: `SELECT count(*) = 4 AS result FROM pg_trigger WHERE tgenabled = 'O'
            AND (tgrelid, tgname) IN (
              ('public.competency_prerequisite'::regclass, 'competency_graph_acyclic'),
              ('public.person_competency'::regclass, 'competency_decision_stamp'),
              ('public.person_competency'::regclass, 'competency_decision_log'),
              ('public.person_competency_history'::regclass, 'competency_history_guard'))`,
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
