#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/27dcdf23533f3bdc0dc23c8d330e2d1c0b2f239f6604e820a83ddd283c279f35/contract';
import endContract from '../../snapshots/27dcdf23533f3bdc0dc23c8d330e2d1c0b2f239f6604e820a83ddd283c279f35/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/ac7ff6dd164f6a47211611abb7ed2b0b348cb1ed725e7f8c95a36188fe9c445c/contract';
import startContract from '../../snapshots/ac7ff6dd164f6a47211611abb7ed2b0b348cb1ed725e7f8c95a36188fe9c445c/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'lexical_sense_source_identity',
        columns: [
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('reviewed_evidence', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sense_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('source_document_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('source_lexeme_key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('source_sense_key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['source_document_id', 'source_lexeme_key', 'source_sense_key'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'lexeme_source_identity',
        index: 'lexeme_source_identity_target_key',
        columns: ['source_document_id', 'source_lexeme_key', 'lexeme_id'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'lexical_sense_source_identity',
        index: 'lexical_sense_source_identity_lexeme_id_sense_id_idx',
        columns: ['lexeme_id', 'sense_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'lexical_sense_source_identity',
        foreignKey: {
          name: 'sense_identity_entry_fk',
          columns: ['source_document_id', 'source_lexeme_key', 'lexeme_id'],
          references: {
            schema: 'public',
            table: 'lexeme_source_identity',
            columns: ['source_document_id', 'source_lexeme_key', 'lexeme_id'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'lexical_sense_source_identity',
        foreignKey: {
          name: 'sense_identity_target_fk',
          columns: ['lexeme_id', 'sense_id'],
          references: { schema: 'public', table: 'lexical_sense', columns: ['lexeme_id', 'id'] },
          onDelete: 'restrict',
        },
      }),
      rawSql({
        id: 'lexical.sense-identity.v1',
        label: 'Validate local sense keys and versioned review evidence',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Sense identity table exists',
          sql: "SELECT to_regclass('public.lexical_sense_source_identity') IS NOT NULL AS result",
        }],
        execute: [{
          description: 'Require trimmed nonempty keys and a v1 SHA-256 fingerprint',
          sql: `ALTER TABLE public.lexical_sense_source_identity ADD CONSTRAINT sense_identity_evidence_chk
            CHECK (source_sense_key <> '' AND source_sense_key !~ '^[[:space:]]|[[:space:]]$'
              AND reviewed_evidence ~ '^v1:[0-9a-f]{64}$')`,
        }],
        postcheck: [{
          description: 'Evidence constraint is validated',
          sql: "SELECT EXISTS (SELECT FROM pg_constraint WHERE conname='sense_identity_evidence_chk' AND convalidated) AS result",
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
