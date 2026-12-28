#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/5138547d632eac50657760a4f23ff1e5bd5ce7bea621ee9ace3261b5eb057222/contract';
import endContract from '../../snapshots/5138547d632eac50657760a4f23ff1e5bd5ce7bea621ee9ace3261b5eb057222/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/7a830ec016fc1fc39c7d20994aea1b351b1a78f45d8ff49a1395e48dca79bd5d/contract';
import startContract from '../../snapshots/7a830ec016fc1fc39c7d20994aea1b351b1a78f45d8ff49a1395e48dca79bd5d/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'WordFormOrigin',
        members: ['IMPORTED', 'GENERATED', 'MANUAL'],
      }),
      this.addColumn({
        schema: 'public',
        table: 'word_form',
        column: col('source_reference', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      // Only split explicitly staged KIND:reference values at the first colon.
      rawSql({
        id: 'word_form.provenance.v1',
        label: 'Require traceable word form sources',
        operationClass: 'data',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Every legacy origin must contain a known kind and source reference',
          sql: `SELECT NOT EXISTS (SELECT FROM public.word_form
            WHERE upper(split_part(origin, ':', 1) COLLATE "C") NOT IN ('IMPORTED','GENERATED','MANUAL')
               OR strpos(origin, ':') = 0
               OR substring(origin FROM strpos(origin, ':') + 1) !~ '[^[:space:]]') AS result`,
        }],
        execute: [{
          description: 'Preserve the full source reference',
          sql: `UPDATE public.word_form SET source_reference = substring(origin FROM strpos(origin, ':') + 1)`,
        }, {
          description: 'Reject blank references',
          sql: `ALTER TABLE public.word_form ADD CONSTRAINT word_form_source_nonblank
            CHECK (source_reference ~ '[^[:space:]]')`,
        }],
        postcheck: [{
          description: 'Every form has a source reference',
          sql: `SELECT EXISTS (SELECT FROM pg_constraint
            WHERE conrelid = 'public.word_form'::regclass
              AND conname = 'word_form_source_nonblank' AND convalidated)
            AND NOT EXISTS (SELECT FROM public.word_form WHERE source_reference IS NULL) AS result`,
        }],
      }),
      this.setNotNull({ schema: 'public', table: 'word_form', column: 'source_reference' }),
      this.alterColumnType({
        schema: 'public',
        table: 'word_form',
        column: 'origin',
        type: '"WordFormOrigin"',
        using: `upper(split_part(origin, ':', 1) COLLATE "C")::public."WordFormOrigin"`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
