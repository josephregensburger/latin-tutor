#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/5138547d632eac50657760a4f23ff1e5bd5ce7bea621ee9ace3261b5eb057222/contract';
import startContract from '../../snapshots/5138547d632eac50657760a4f23ff1e5bd5ce7bea621ee9ace3261b5eb057222/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/d62e3ec366ac22e17b374af000561c32c017aef2ef6cfd5db52d048b5f0012e5/contract';
import endContract from '../../snapshots/d62e3ec366ac22e17b374af000561c32c017aef2ef6cfd5db52d048b5f0012e5/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, rawSql, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      rawSql({
        id: 'lexical_sense.integrity.v1',
        label: 'Require a nonblank gloss and sense source',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Reconcile missing sense glosses and sources before migrating',
          sql: `SELECT NOT EXISTS (SELECT FROM public.lexical_sense
            WHERE source_reference IS NULL OR source_reference !~ '[^[:space:]]'
              OR gloss !~ '[^[:space:]]') AS result`,
        }],
        execute: [{
          description: 'Reject whitespace-only glosses and source references',
          sql: `ALTER TABLE public.lexical_sense
            ADD CONSTRAINT lexical_sense_gloss_nonblank CHECK (gloss ~ '[^[:space:]]'),
            ADD CONSTRAINT lexical_sense_source_nonblank CHECK (source_reference ~ '[^[:space:]]')`,
        }],
        postcheck: [{
          description: 'Both sense checks are validated',
          sql: `SELECT count(*) = 2 AS result FROM pg_constraint
            WHERE conrelid = 'public.lexical_sense'::regclass AND convalidated
              AND conname IN ('lexical_sense_gloss_nonblank','lexical_sense_source_nonblank')`,
        }],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LexicalSenseReviewStatus',
        members: ['PENDING', 'APPROVED', 'REJECTED'],
      }),
      this.addColumn({
        schema: 'public',
        table: 'lexical_sense',
        column: col('review_status', '"LexicalSenseReviewStatus"', {
          notNull: true,
          default: lit('PENDING'),
          codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'LexicalSenseReviewStatus' } },
        }),
      }),
      this.setNotNull({ schema: 'public', table: 'lexical_sense', column: 'source_reference' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
