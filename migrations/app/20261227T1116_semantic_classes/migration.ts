#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/d62e3ec366ac22e17b374af000561c32c017aef2ef6cfd5db52d048b5f0012e5/contract';
import startContract from '../../snapshots/d62e3ec366ac22e17b374af000561c32c017aef2ef6cfd5db52d048b5f0012e5/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/eecc7a3fae1f774bfe69e080048ae0feb5770eb3a43e335381eabad7458bb9f7/contract';
import endContract from '../../snapshots/eecc7a3fae1f774bfe69e080048ae0feb5770eb3a43e335381eabad7458bb9f7/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'semantic_class',
        columns: [
          col('class_key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('label', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('parent_id', 'int8', { codecRef: { codecId: 'pg/int8@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'sense_semantic_class',
        columns: [
          col('class_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('sense_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
        ],
        constraints: [primaryKey(['sense_id', 'class_id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'semantic_class',
        index: 'semantic_class_class_key_key',
        columns: ['class_key'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'semantic_class',
        index: 'semantic_class_parent_id_idx',
        columns: ['parent_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'sense_semantic_class',
        index: 'sense_semantic_class_class_id_idx',
        columns: ['class_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'semantic_class',
        foreignKey: {
          name: 'semantic_class_parent_id_fkey',
          columns: ['parent_id'],
          references: { schema: 'public', table: 'semantic_class', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'sense_semantic_class',
        foreignKey: {
          name: 'sense_semantic_class_class_id_fkey',
          columns: ['class_id'],
          references: { schema: 'public', table: 'semantic_class', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'sense_semantic_class',
        foreignKey: {
          name: 'sense_semantic_class_sense_id_fkey',
          columns: ['sense_id'],
          references: { schema: 'public', table: 'lexical_sense', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      rawSql({
        id: 'semantic_class.integrity.v1',
        label: 'Validate semantic class names and ancestry',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Semantic class table exists',
          sql: "SELECT to_regclass('public.semantic_class') IS NOT NULL AS result",
        }],
        execute: [{
          description: 'Require meaningful keys and labels',
          sql: `ALTER TABLE public.semantic_class ADD CONSTRAINT semantic_class_nonblank
            CHECK (class_key ~ '[^[:space:]]' AND label ~ '[^[:space:]]')`,
        }, {
          description: 'Lock ancestors against concurrent reparenting while checking for cycles',
          sql: `CREATE FUNCTION public.check_semantic_ancestry() RETURNS trigger
            LANGUAGE plpgsql AS $$
            DECLARE ancestor bigint := NEW.parent_id;
                    visited bigint[] := ARRAY[NEW.id];
            BEGIN
              WHILE ancestor IS NOT NULL LOOP
                IF ancestor = ANY(visited) THEN
                  RAISE EXCEPTION 'Semantic class cycle at %', NEW.id USING ERRCODE = '23514';
                END IF;
                visited := array_append(visited, ancestor);
                SELECT parent_id INTO STRICT ancestor FROM public.semantic_class
                  WHERE id = ancestor FOR SHARE;
              END LOOP;
              RETURN NEW;
            EXCEPTION WHEN no_data_found THEN
              RAISE EXCEPTION 'Missing semantic class parent' USING ERRCODE = '23503';
            END $$`,
        }, {
          description: 'Check the final hierarchy after each statement',
          sql: `CREATE TRIGGER semantic_class_acyclic
            AFTER INSERT OR UPDATE OF parent_id, id ON public.semantic_class
            FOR EACH ROW WHEN (NEW.parent_id IS NOT NULL)
            EXECUTE FUNCTION public.check_semantic_ancestry()`,
        }],
        postcheck: [{
          description: 'Semantic class constraint and trigger are installed',
          sql: `SELECT EXISTS (SELECT FROM pg_constraint WHERE conrelid = 'public.semantic_class'::regclass
              AND conname = 'semantic_class_nonblank' AND convalidated)
            AND EXISTS (SELECT FROM pg_trigger WHERE tgrelid = 'public.semantic_class'::regclass
              AND tgname = 'semantic_class_acyclic' AND tgenabled = 'O') AS result`,
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
