#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/7a830ec016fc1fc39c7d20994aea1b351b1a78f45d8ff49a1395e48dca79bd5d/contract';
import endContract from '../../snapshots/7a830ec016fc1fc39c7d20994aea1b351b1a78f45d8ff49a1395e48dca79bd5d/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/fb38134c3e84c789cd3e99fa810357306357acd6bb8dfc8692ee45e13e2950dd/contract';
import startContract from '../../snapshots/fb38134c3e84c789cd3e99fa810357306357acd6bb8dfc8692ee45e13e2950dd/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'WordFormReviewStatus',
        members: ['PENDING', 'APPROVED', 'REJECTED'],
      }),
      // PostgreSQL cannot implicitly cast the old text default.
      this.dropDefault({ schema: 'public', table: 'word_form', column: 'review_status' }),
      this.alterColumnType({
        schema: 'public',
        table: 'word_form',
        column: 'review_status',
        type: '"WordFormReviewStatus"',
        using: 'upper("review_status" COLLATE "C")::public."WordFormReviewStatus"',
      }),
      this.setDefault({
        schema: 'public',
        table: 'word_form',
        column: col('review_status', '"WordFormReviewStatus"', {
          default: lit('PENDING'),
          codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'WordFormReviewStatus' } },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
