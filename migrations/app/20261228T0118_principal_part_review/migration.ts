#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/17195952a75d0796c647e7602ef53856a4d0dd32f3c2b6c53147c8c8f55a2dde/contract';
import endContract from '../../snapshots/17195952a75d0796c647e7602ef53856a4d0dd32f3c2b6c53147c8c8f55a2dde/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/ad1d69a593e8b5816ec9f8c39bfc7b4b6d59b4a083819b449f6534b439d47dd0/contract';
import startContract from '../../snapshots/ad1d69a593e8b5816ec9f8c39bfc7b4b6d59b4a083819b449f6534b439d47dd0/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, primaryKey, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'PrincipalPartAvailability',
        members: ['PRESENT', 'UNAVAILABLE', 'UNKNOWN', 'NOT_APPLICABLE'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'PrincipalPartReviewStatus',
        members: ['PENDING', 'APPROVED', 'REJECTED'],
      }),
      this.createTable({
        schema: 'public',
        table: 'principal_part_source',
        columns: [
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('lexeme_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('role_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('source_document_id', 'int8', { codecRef: { codecId: 'pg/int8@1' } }),
          col('source_reference', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'principal_part',
        column: col('availability', '"PrincipalPartAvailability"', {
          notNull: true,
          default: lit('PRESENT'),
          codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'PrincipalPartAvailability' } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'principal_part',
        column: col('review_status', '"PrincipalPartReviewStatus"', {
          notNull: true,
          default: lit('PENDING'),
          codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'PrincipalPartReviewStatus' } },
        }),
      }),
      this.dropNotNull({ schema: 'public', table: 'principal_part', column: 'citation_text' }),
      this.createIndex({
        schema: 'public',
        table: 'principal_part_source',
        index: 'principal_part_attestation_key',
        columns: ['lexeme_id', 'role_id', 'source_document_id', 'source_reference'],
        extras: { unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'principal_part_source',
        foreignKey: {
          name: 'principal_part_source_source_document_id_fkey',
          columns: ['source_document_id'],
          references: { schema: 'public', table: 'source_document', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'principal_part_source',
        foreignKey: {
          name: 'principal_part_source_citation_fk',
          columns: ['lexeme_id', 'role_id'],
          references: {
            schema: 'public',
            table: 'principal_part',
            columns: ['lexeme_id', 'role_id'],
          },
          onDelete: 'cascade',
        },
      }),
      rawSql({
        id: 'principal-part.review.v1',
        label: 'Validate citation availability and register Latin role definitions',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Review any blank legacy citations before upgrading',
          sql: "SELECT NOT EXISTS (SELECT FROM public.principal_part WHERE citation_text !~ '[^[:space:]]') AS result",
        }],
        execute: [
          {
            description: 'Only present citations have text or a form link',
            sql: `ALTER TABLE public.principal_part ADD CONSTRAINT principal_part_availability_chk CHECK (
              (availability = 'PRESENT' AND citation_text IS NOT NULL AND citation_text ~ '[^[:space:]]')
              OR (availability <> 'PRESENT' AND citation_text IS NULL AND word_form_id IS NULL)
            )`,
          },
          {
            description: 'Require a traceable source reference',
            sql: `ALTER TABLE public.principal_part_source ADD CONSTRAINT principal_part_reference_chk
              CHECK (source_reference ~ '[^[:space:]]')`,
          },
          {
            description: 'Deduplicate citations with no registered document',
            sql: `CREATE UNIQUE INDEX principal_part_unregistered_source_idx
              ON public.principal_part_source (lexeme_id, role_id, source_reference)
              WHERE source_document_id IS NULL`,
          },
          {
            description: 'Register the six confirmed Latin role codes without changing existing definitions',
            sql: `INSERT INTO public.principal_part_role(language_code, part_of_speech, code, description)
              VALUES
                ('la','NOUN','NOMINATIVE_SINGULAR','Nominative singular'),
                ('la','NOUN','GENITIVE_SINGULAR','Genitive singular'),
                ('la','VERB','PRESENT_ACTIVE_INDICATIVE_1SG','Present active indicative, first person singular'),
                ('la','VERB','PRESENT_ACTIVE_INFINITIVE','Present active infinitive'),
                ('la','VERB','PERFECT_ACTIVE_INDICATIVE_1SG','Perfect active indicative, first person singular'),
                ('la','VERB','PERFECT_PASSIVE_PARTICIPLE','Perfect passive participle')
              ON CONFLICT (language_code, part_of_speech, code) DO NOTHING`,
          },
        ],
        postcheck: [{
          description: 'Availability and source checks are enforced',
          sql: `SELECT count(*) = 2 AS result FROM pg_constraint
            WHERE connamespace = 'public'::regnamespace AND convalidated
              AND conname IN ('principal_part_availability_chk','principal_part_reference_chk')`,
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
