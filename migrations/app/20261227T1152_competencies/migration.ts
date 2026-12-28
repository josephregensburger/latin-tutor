#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/022e2a2fb54efccc79b426ac3169e4ab7875ddf8002434933f405c0b79c0c443/contract';
import startContract from '../../snapshots/022e2a2fb54efccc79b426ac3169e4ab7875ddf8002434933f405c0b79c0c443/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/030a2a0b007ce34e80cd9bdf5822189cec1f20129e7570f2bc1b793cb7453b77/contract';
import endContract from '../../snapshots/030a2a0b007ce34e80cd9bdf5822189cec1f20129e7570f2bc1b793cb7453b77/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'CognitiveLevel',
        members: ['REMEMBER', 'UNDERSTAND', 'APPLY', 'ANALYZE', 'EVALUATE', 'CREATE'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'KnowledgeType',
        members: ['FACTUAL', 'CONCEPTUAL', 'PROCEDURAL', 'METACOGNITIVE'],
      }),
      this.createTable({
        schema: 'public',
        table: 'competency',
        columns: [
          col('competency_key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('language_code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'section_competency',
        columns: [
          col('cognitive_level', '"CognitiveLevel"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'CognitiveLevel' } },
          }),
          col('competency_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('course_run_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('knowledge_type', '"KnowledgeType"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'KnowledgeType' } },
          }),
          col('language_code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('section_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
        ],
        constraints: [
          primaryKey(['section_id', 'competency_id', 'cognitive_level', 'knowledge_type']),
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'competency',
        index: 'competency_competency_key_key',
        columns: ['competency_key'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'competency',
        index: 'competency_id_language_code_key',
        columns: ['id', 'language_code'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'section_competency',
        index: 'section_competency_competency_id_idx',
        columns: ['competency_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'section_competency',
        index: 'section_competency_course_run_id_idx',
        columns: ['course_run_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'section_competency',
        foreignKey: {
          name: 'section_competency_competency_id_language_code_fkey',
          columns: ['competency_id', 'language_code'],
          references: { schema: 'public', table: 'competency', columns: ['id', 'language_code'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'section_competency',
        foreignKey: {
          name: 'section_competency_course_run_id_language_code_fkey',
          columns: ['course_run_id', 'language_code'],
          references: { schema: 'public', table: 'course_run', columns: ['id', 'language_code'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'section_competency',
        foreignKey: {
          name: 'section_competency_section_id_course_run_id_fkey',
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
        id: 'competency.identity.v1',
        label: 'Require nonblank competency identifiers and titles',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Competency table exists',
          sql: "SELECT to_regclass('public.competency') IS NOT NULL AS result",
        }],
        execute: [{
          description: 'Reject empty keys, language codes and titles',
          sql: `ALTER TABLE public.competency ADD CONSTRAINT competency_identity_chk
            CHECK (competency_key ~ '[^[:space:]]' AND language_code ~ '[^[:space:]]'
              AND title ~ '[^[:space:]]')`,
        }],
        postcheck: [{
          description: 'Competency identity check is validated',
          sql: `SELECT EXISTS (SELECT FROM pg_constraint WHERE convalidated
            AND conrelid = 'public.competency'::regclass AND conname = 'competency_identity_chk') AS result`,
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
