#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/17195952a75d0796c647e7602ef53856a4d0dd32f3c2b6c53147c8c8f55a2dde/contract';
import startContract from '../../snapshots/17195952a75d0796c647e7602ef53856a4d0dd32f3c2b6c53147c8c8f55a2dde/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/ac7ff6dd164f6a47211611abb7ed2b0b348cb1ed725e7f8c95a36188fe9c445c/contract';
import endContract from '../../snapshots/ac7ff6dd164f6a47211611abb7ed2b0b348cb1ed725e7f8c95a36188fe9c445c/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'lexeme_source_identity',
        columns: [
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('reviewed_lemma', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('source_document_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('source_lemma', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('source_lexeme_key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['source_document_id', 'source_lexeme_key'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'lexeme_source_identity',
        index: 'lexeme_source_identity_lexeme_id_idx',
        columns: ['lexeme_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'lexeme_source_identity',
        foreignKey: {
          name: 'lexeme_source_identity_lexeme_id_fkey',
          columns: ['lexeme_id'],
          references: { schema: 'public', table: 'lexeme', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'lexeme_source_identity',
        foreignKey: {
          name: 'lexeme_source_identity_source_document_id_fkey',
          columns: ['source_document_id'],
          references: { schema: 'public', table: 'source_document', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      rawSql({
        id: 'lexeme.source-identity.v1',
        label: 'Require nonblank source keys and reviewed spellings',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Identity table exists',
          sql: "SELECT to_regclass('public.lexeme_source_identity') IS NOT NULL AS result",
        }],
        execute: [{
          description: 'Disallow empty keys and surrounding whitespace',
          sql: `ALTER TABLE public.lexeme_source_identity ADD CONSTRAINT lexeme_source_identity_text_chk CHECK (
            source_lexeme_key <> '' AND source_lexeme_key !~ '^[[:space:]]|[[:space:]]$'
            AND source_lemma <> '' AND source_lemma !~ '^[[:space:]]|[[:space:]]$'
            AND reviewed_lemma <> '' AND reviewed_lemma !~ '^[[:space:]]|[[:space:]]$'
          )`,
        }],
        postcheck: [{
          description: 'Identity text check is validated',
          sql: "SELECT EXISTS (SELECT FROM pg_constraint WHERE conname='lexeme_source_identity_text_chk' AND convalidated) AS result",
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
