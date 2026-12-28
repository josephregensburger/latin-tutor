#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/7ceeb11e3439b789235d2eefc0eb7731199ae4cdfb147a96a929fd3663f166b9/contract';
import endContract from '../../snapshots/7ceeb11e3439b789235d2eefc0eb7731199ae4cdfb147a96a929fd3663f166b9/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/eecc7a3fae1f774bfe69e080048ae0feb5770eb3a43e335381eabad7458bb9f7/contract';
import startContract from '../../snapshots/eecc7a3fae1f774bfe69e080048ae0feb5770eb3a43e335381eabad7458bb9f7/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, primaryKey, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'frame_role',
        columns: [
          col('frame_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('is_required', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('role_name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'frame_role_class',
        columns: [
          col('class_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('role_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
        ],
        constraints: [primaryKey(['role_id', 'class_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'verb_frame',
        columns: [
          col('construction_key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('language_code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('part_of_speech', 'text', {
            notNull: true,
            default: lit('VERB'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('reflexive_allowed', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
          col('sense_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'frame_role',
        index: 'frame_role_frame_id_role_name_key',
        columns: ['frame_id', 'role_name'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'frame_role_class',
        index: 'frame_role_class_class_id_idx',
        columns: ['class_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'verb_frame',
        index: 'verb_frame_lexeme_id_idx',
        columns: ['lexeme_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'verb_frame',
        index: 'verb_frame_sense_id_construction_key_key',
        columns: ['sense_id', 'construction_key'],
        extras: { unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'frame_role',
        foreignKey: {
          name: 'frame_role_frame_id_fkey',
          columns: ['frame_id'],
          references: { schema: 'public', table: 'verb_frame', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'frame_role_class',
        foreignKey: {
          name: 'frame_role_class_class_id_fkey',
          columns: ['class_id'],
          references: { schema: 'public', table: 'semantic_class', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'frame_role_class',
        foreignKey: {
          name: 'frame_role_class_role_id_fkey',
          columns: ['role_id'],
          references: { schema: 'public', table: 'frame_role', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'verb_frame',
        foreignKey: {
          name: 'verb_frame_lexeme_id_language_code_part_of_speech_fkey',
          columns: ['lexeme_id', 'language_code', 'part_of_speech'],
          references: {
            schema: 'public',
            table: 'lexeme',
            columns: ['id', 'language_code', 'part_of_speech'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'verb_frame',
        foreignKey: {
          name: 'verb_frame_lexeme_id_sense_id_fkey',
          columns: ['lexeme_id', 'sense_id'],
          references: { schema: 'public', table: 'lexical_sense', columns: ['lexeme_id', 'id'] },
          onDelete: 'restrict',
        },
      }),
      rawSql({
        id: 'verb_frame.integrity.v1',
        label: 'Restrict frames to verbs and require construction and role names',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Frame and role tables exist',
          sql: `SELECT to_regclass('public.verb_frame') IS NOT NULL
            AND to_regclass('public.frame_role') IS NOT NULL AS result`,
        }],
        execute: [{
          description: 'Require a verb and a nonblank construction key',
          sql: `ALTER TABLE public.verb_frame ADD CONSTRAINT verb_frame_scope_chk
            CHECK (part_of_speech = 'VERB' AND construction_key ~ '[^[:space:]]')`,
        }, {
          description: 'Reject blank role names',
          sql: `ALTER TABLE public.frame_role ADD CONSTRAINT frame_role_name_chk
            CHECK (role_name ~ '[^[:space:]]')`,
        }],
        postcheck: [{
          description: 'Both frame constraints are validated',
          sql: `SELECT count(*) = 2 AS result FROM pg_constraint WHERE convalidated AND
            (conrelid, conname) IN (('public.verb_frame'::regclass, 'verb_frame_scope_chk'),
              ('public.frame_role'::regclass, 'frame_role_name_chk'))`,
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
