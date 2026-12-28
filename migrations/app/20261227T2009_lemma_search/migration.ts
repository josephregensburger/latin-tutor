#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/29288d64596b3940ef7868e475e3d94e001c94b5b788593fcd65e7e541eed5db/contract';
import endContract from '../../snapshots/29288d64596b3940ef7868e475e3d94e001c94b5b788593fcd65e7e541eed5db/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/47715f982fb975eecaffffd85a87823b2aa83462af63d3dc33016cd73f985d2b/contract';
import startContract from '../../snapshots/47715f982fb975eecaffffd85a87823b2aa83462af63d3dc33016cd73f985d2b/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, rawSql, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'lexeme',
        column: 'search_lemma',
        type: 'text',
        temporaryDefault: sql`''`,
      }),
      rawSql({
        id: 'lexeme.search.v1',
        label: 'Keep Latin headword search keys synchronized',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [{
          description: 'Unicode normalization is available',
          sql: "SELECT current_setting('server_encoding') = 'UTF8' AS result",
        }],
        execute: [
          {
            description: 'Mirror normalizeLatinLemma for Latin only',
            sql: `CREATE FUNCTION public.lexeme_search_key_v1(lang text, headword text)
              RETURNS text LANGUAGE sql IMMUTABLE STRICT AS $$
              SELECT CASE WHEN lang = 'la' THEN
                translate(lower(btrim(regexp_replace(
                  normalize(replace(normalize(headword, NFD), chr(772), ''), NFC),
                  '[[:space:]]+', ' ', 'g'))), 'vj', 'ui')
              ELSE headword END
            $$`,
          },
          {
            description: 'Populate existing search keys without rewriting headwords',
            sql: 'UPDATE public.lexeme SET search_lemma = public.lexeme_search_key_v1(language_code, lemma)',
          },
          {
            description: 'Derive search keys on writes',
            sql: `CREATE FUNCTION public.set_lexeme_search_v1() RETURNS trigger LANGUAGE plpgsql AS $$
              BEGIN
                NEW.search_lemma := public.lexeme_search_key_v1(NEW.language_code, NEW.lemma);
                RETURN NEW;
              END
            $$`,
          },
          {
            description: 'Synchronize keys even for direct SQL writes',
            sql: `CREATE TRIGGER lexeme_search_v1 BEFORE INSERT OR UPDATE OF lemma, language_code, search_lemma
              ON public.lexeme FOR EACH ROW EXECUTE FUNCTION public.set_lexeme_search_v1()`,
          },
          {
            description: 'Reject empty Latin search keys',
            sql: "ALTER TABLE public.lexeme ADD CONSTRAINT lexeme_search_nonempty_chk CHECK (language_code <> 'la' OR search_lemma <> '')",
          },
        ],
        postcheck: [{
          description: 'Search trigger and validated constraint exist',
          sql: `SELECT EXISTS (SELECT FROM pg_trigger WHERE tgname = 'lexeme_search_v1') AND EXISTS (SELECT FROM pg_constraint WHERE conname = 'lexeme_search_nonempty_chk' AND convalidated) AS result`,
        }],
      }),
      this.createIndex({
        schema: 'public',
        table: 'lexeme',
        index: 'lexeme_search_lemma_idx',
        columns: ['language_code', 'search_lemma'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
