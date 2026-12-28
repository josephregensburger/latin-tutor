#!/usr/bin/env -S node
import type {
  Contract as End,
  Contract as Start,
} from "../../snapshots/48950ed2a766d1506391e5ebc33c8f1b15df6cf33a4cc7bd5a40971a94ab057c/contract";
import endContract from "../../snapshots/48950ed2a766d1506391e5ebc33c8f1b15df6cf33a4cc7bd5a40971a94ab057c/contract.json" with { type: "json" };
import startContract from "../../snapshots/48950ed2a766d1506391e5ebc33c8f1b15df6cf33a4cc7bd5a40971a94ab057c/contract.json" with { type: "json" };
import { Migration, MigrationCLI, rawSql } from "@prisma/orm-postgres/migration";

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      rawSql({
        id: "latin.plural-noun-citations.v1",
        invariantId: "latin:plural-noun-citations-v1",
        label: "Register nominative and genitive plural citation roles for Latin nouns",
        operationClass: "data",
        target: { id: "postgres" },
        precheck: [
          {
            description: "Latin role storage exists",
            sql: "SELECT to_regclass('public.principal_part_role') IS NOT NULL AS result",
          },
        ],
        execute: [
          {
            description: "Keep existing role IDs and descriptions",
            sql: `INSERT INTO public.principal_part_role(language_code,part_of_speech,code,description)
 VALUES ('la','NOUN','NOMINATIVE_PLURAL','Nominative plural'),
        ('la','NOUN','GENITIVE_PLURAL','Genitive plural')
 ON CONFLICT (language_code,part_of_speech,code) DO NOTHING`,
          },
        ],
        postcheck: [
          {
            description: "Both plural roles are available",
            sql: `SELECT count(*)=2 AS result FROM public.principal_part_role
 WHERE language_code='la' AND part_of_speech='NOUN'
 AND code IN ('NOMINATIVE_PLURAL','GENITIVE_PLURAL')`,
          },
        ],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
