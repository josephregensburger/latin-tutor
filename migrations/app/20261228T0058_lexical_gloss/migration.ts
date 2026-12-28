#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/29288d64596b3940ef7868e475e3d94e001c94b5b788593fcd65e7e541eed5db/contract';
import startContract from '../../snapshots/29288d64596b3940ef7868e475e3d94e001c94b5b788593fcd65e7e541eed5db/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/ad1d69a593e8b5816ec9f8c39bfc7b4b6d59b4a083819b449f6534b439d47dd0/contract';
import endContract from '../../snapshots/ad1d69a593e8b5816ec9f8c39bfc7b4b6d59b4a083819b449f6534b439d47dd0/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, primaryKey, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LexicalGlossReviewStatus',
        members: ['PENDING', 'APPROVED', 'REJECTED'],
      }),
      this.createTable({
        schema: 'public',
        table: 'curriculum_list_member_gloss',
        columns: [
          col('gloss_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('list_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('ordinal', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('sense_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
        ],
        constraints: [primaryKey(['list_id', 'ordinal', 'sense_id', 'gloss_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'lexical_gloss',
        columns: [
          col('gloss', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('language_code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('review_status', '"LexicalGlossReviewStatus"', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: {
              codecId: 'pg/enum@1',
              typeParams: { typeName: 'LexicalGlossReviewStatus' },
            },
          }),
          col('sense_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'lexical_gloss_source',
        columns: [
          col('gloss_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('source_document_id', 'int8', { codecRef: { codecId: 'pg/int8@1' } }),
          col('source_reference', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'lexical_sense_source',
        columns: [
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('sense_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('source_document_id', 'int8', { codecRef: { codecId: 'pg/int8@1' } }),
          col('source_reference', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'lexical_sense',
        column: col('label', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.dropNotNull({ schema: 'public', table: 'lexical_sense', column: 'gloss' }),
      this.dropNotNull({ schema: 'public', table: 'lexical_sense', column: 'source_reference' }),
      this.createIndex({
        schema: 'public',
        table: 'curriculum_list_member_gloss',
        index: 'curriculum_list_member_gloss_sense_id_gloss_id_idx',
        columns: ['sense_id', 'gloss_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'lexical_gloss',
        index: 'lexical_gloss_sense_id_id_key',
        columns: ['sense_id', 'id'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'lexical_gloss',
        index: 'lexical_gloss_sense_id_language_code_gloss_key',
        columns: ['sense_id', 'language_code', 'gloss'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'lexical_gloss_source',
        index: 'lexical_gloss_attestation_key',
        columns: ['gloss_id', 'source_document_id', 'source_reference'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'lexical_sense_source',
        index: 'lexical_sense_attestation_key',
        columns: ['sense_id', 'source_document_id', 'source_reference'],
        extras: { unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'curriculum_list_member_gloss',
        foreignKey: {
          name: 'member_gloss_selection_fk',
          columns: ['list_id', 'ordinal', 'sense_id'],
          references: {
            schema: 'public',
            table: 'curriculum_list_member_sense',
            columns: ['list_id', 'ordinal', 'sense_id'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'curriculum_list_member_gloss',
        foreignKey: {
          name: 'member_gloss_sense_fk',
          columns: ['sense_id', 'gloss_id'],
          references: { schema: 'public', table: 'lexical_gloss', columns: ['sense_id', 'id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'lexical_gloss',
        foreignKey: {
          name: 'lexical_gloss_sense_id_fkey',
          columns: ['sense_id'],
          references: { schema: 'public', table: 'lexical_sense', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'lexical_gloss_source',
        foreignKey: {
          name: 'lexical_gloss_source_gloss_id_fkey',
          columns: ['gloss_id'],
          references: { schema: 'public', table: 'lexical_gloss', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'lexical_gloss_source',
        foreignKey: {
          name: 'lexical_gloss_source_source_document_id_fkey',
          columns: ['source_document_id'],
          references: { schema: 'public', table: 'source_document', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'lexical_sense_source',
        foreignKey: {
          name: 'lexical_sense_source_sense_id_fkey',
          columns: ['sense_id'],
          references: { schema: 'public', table: 'lexical_sense', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'lexical_sense_source',
        foreignKey: {
          name: 'lexical_sense_source_source_document_id_fkey',
          columns: ['source_document_id'],
          references: { schema: 'public', table: 'source_document', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      rawSql({
        id: 'lexical.gloss.attestations.v1',
        label: 'Preserve translations and their independent evidence',
        operationClass: 'data',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Legacy translations have citations',
          sql: 'SELECT NOT EXISTS (SELECT FROM public.lexical_sense WHERE gloss IS NOT NULL AND source_reference IS NULL) AS result',
        }],
        execute: [
          { description: "Require nonblank labels when present", sql: `ALTER TABLE public.lexical_sense ADD CONSTRAINT sense_label_nonblank CHECK (label ~ '[^[:space:]]')` },
          { description: "Require a gloss and language", sql: `ALTER TABLE public.lexical_gloss ADD CONSTRAINT gloss_text_language_chk
            CHECK (gloss ~ '[^[:space:]]' AND language_code ~ '^[a-z]{2,3}(-[a-z0-9]+)*$')` },
          { description: "Validate sense attestations", sql: `ALTER TABLE public.lexical_sense_source ADD CONSTRAINT sense_citation_nonblank
            CHECK (source_reference ~ '[^[:space:]]')` },
          { description: "Uniquely identify unregistered sense citations", sql: `CREATE UNIQUE INDEX sense_unregistered_citation_idx ON public.lexical_sense_source
            (sense_id, source_reference) WHERE source_document_id IS NULL` },
          { description: "Validate gloss attestations", sql: `ALTER TABLE public.lexical_gloss_source ADD CONSTRAINT gloss_citation_nonblank
            CHECK (source_reference ~ '[^[:space:]]')` },
          { description: "Uniquely identify unregistered gloss citations", sql: `CREATE UNIQUE INDEX gloss_unregistered_citation_idx ON public.lexical_gloss_source
            (gloss_id, source_reference) WHERE source_document_id IS NULL` },
          { description: "Preserve earlier sense references", sql: `INSERT INTO public.lexical_sense_source(sense_id, source_reference)
            SELECT id, source_reference FROM public.lexical_sense WHERE source_reference IS NOT NULL` },
          { description: "Keep legacy translations pending until their language and approval are verified", sql: `INSERT INTO public.lexical_gloss(sense_id, language_code, gloss)
            SELECT id, 'und', gloss FROM public.lexical_sense WHERE gloss IS NOT NULL` },
          { description: "Preserve translation provenance", sql: `INSERT INTO public.lexical_gloss_source(gloss_id, source_reference)
            SELECT g.id, s.source_reference FROM public.lexical_sense s
            JOIN public.lexical_gloss g ON g.sense_id = s.id AND g.gloss = s.gloss AND g.language_code = 'und'
            WHERE s.source_reference IS NOT NULL` },
          { description: "Keep legacy columns read-only for rollback", sql: `CREATE FUNCTION public.protect_legacy_sense_fields() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN
              IF NEW.gloss IS DISTINCT FROM OLD.gloss OR NEW.source_reference IS DISTINCT FROM OLD.source_reference THEN
                RAISE EXCEPTION 'Use lexical_gloss and source attestations' USING ERRCODE = '23514';
              END IF;
              RETURN NEW;
            END $$` },
          { description: "Protect archived values", sql: `CREATE TRIGGER protect_legacy_sense_fields BEFORE INSERT OR UPDATE OF gloss, source_reference
            ON public.lexical_sense FOR EACH ROW EXECUTE FUNCTION public.protect_legacy_sense_fields()` },
        ],
        postcheck: [{
          description: 'Archived columns protected after copying',
          sql: "SELECT EXISTS (SELECT FROM pg_trigger WHERE tgrelid='public.lexical_sense'::regclass AND tgname='protect_legacy_sense_fields') AS result",
        }],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
