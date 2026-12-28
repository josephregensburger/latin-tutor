#!/usr/bin/env -S node
import type { Contract as Start } from "../../snapshots/27dcdf23533f3bdc0dc23c8d330e2d1c0b2f239f6604e820a83ddd283c279f35/contract";
import startContract from "../../snapshots/27dcdf23533f3bdc0dc23c8d330e2d1c0b2f239f6604e820a83ddd283c279f35/contract.json" with { type: "json" };
import type { Contract as End } from "../../snapshots/48950ed2a766d1506391e5ebc33c8f1b15df6cf33a4cc7bd5a40971a94ab057c/contract";
import endContract from "../../snapshots/48950ed2a766d1506391e5ebc33c8f1b15df6cf33a4cc7bd5a40971a94ab057c/contract.json" with { type: "json" };
import {
  Migration,
  MigrationCLI,
  col,
  primaryKey,
  rawSql,
} from "@prisma/orm-postgres/migration";

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: "public",
        table: "curriculum_list_member_lexeme",
        columns: [
          col("language_code", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("lexeme_id", "int8", {
            notNull: true,
            codecRef: { codecId: "pg/int8@1" },
          }),
          col("list_id", "int8", { notNull: true, codecRef: { codecId: "pg/int8@1" } }),
          col("ordinal", "int4", { notNull: true, codecRef: { codecId: "pg/int4@1" } }),
        ],
        constraints: [primaryKey(["list_id", "ordinal", "lexeme_id"])],
      }),
      this.createIndex({
        schema: "public",
        table: "curriculum_list_member",
        index: "member_language_key",
        columns: ["list_id", "ordinal", "language_code"],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: "public",
        table: "curriculum_list_member_lexeme",
        index: "curriculum_list_member_lexeme_lexeme_id_idx",
        columns: ["lexeme_id"],
      }),
      this.addForeignKey({
        schema: "public",
        table: "curriculum_list_member_lexeme",
        foreignKey: {
          name: "member_link_lexeme_fk",
          columns: ["lexeme_id", "language_code"],
          references: {
            schema: "public",
            table: "lexeme",
            columns: ["id", "language_code"],
          },
          onDelete: "restrict",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "curriculum_list_member_lexeme",
        foreignKey: {
          name: "member_link_position_fk",
          columns: ["list_id", "ordinal", "language_code"],
          references: {
            schema: "public",
            table: "curriculum_list_member",
            columns: ["list_id", "ordinal", "language_code"],
          },
          onDelete: "restrict",
        },
      }),
      rawSql({
        id: "curriculum.copy-member-links.v1",
        label: "Preserve every existing membership before redirecting sense references",
        operationClass: "additive",
        target: { id: "postgres" },
        precheck: [
          {
            description: "New link table is empty",
            sql: "SELECT NOT EXISTS (SELECT FROM public.curriculum_list_member_lexeme) AS result",
          },
        ],
        execute: [
          {
            description: "Link existing positions including those without senses",
            sql: `INSERT INTO public.curriculum_list_member_lexeme
                  (list_id, ordinal, language_code, lexeme_id)
                SELECT list_id, ordinal, language_code, lexeme_id
                FROM public.curriculum_list_member`,
          },
        ],
        postcheck: [
          {
            description: "All original link identities survive",
            sql: `SELECT NOT EXISTS (
            SELECT list_id, ordinal, language_code, lexeme_id FROM public.curriculum_list_member
            EXCEPT SELECT list_id, ordinal, language_code, lexeme_id FROM public.curriculum_list_member_lexeme
          ) AS result`,
          },
        ],
      }),
      this.addForeignKey({
        schema: "public",
        table: "curriculum_list_member",
        foreignKey: {
          name: "member_required_link_fk",
          columns: ["list_id", "ordinal", "lexeme_id"],
          references: {
            schema: "public",
            table: "curriculum_list_member_lexeme",
            columns: ["list_id", "ordinal", "lexeme_id"],
          },
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "curriculum_list_member_sense",
        foreignKey: {
          name: "member_sense_link_fk",
          columns: ["list_id", "ordinal", "lexeme_id"],
          references: {
            schema: "public",
            table: "curriculum_list_member_lexeme",
            columns: ["list_id", "ordinal", "lexeme_id"],
          },
          onDelete: "restrict",
        },
      }),
      this.dropConstraint({
        schema: "public",
        table: "curriculum_list_member_sense",
        constraint: "curriculum_list_member_sense_list_id_ordinal_lexeme_id_fkey",
        kind: "foreignKey",
      }),
      rawSql({
        id: "curriculum.defer-required-link.v1",
        label: "Check nonempty membership at transaction commit",
        operationClass: "widening",
        target: { id: "postgres" },
        precheck: [
          {
            description: "Required link FK exists",
            sql: "SELECT EXISTS (SELECT FROM pg_constraint WHERE conrelid='public.curriculum_list_member'::regclass AND conname='member_required_link_fk') AS result",
          },
        ],
        execute: [
          {
            description: "Permit inserting position before links in one transaction",
            sql: `ALTER TABLE public.curriculum_list_member
                ALTER CONSTRAINT member_required_link_fk DEFERRABLE INITIALLY DEFERRED`,
          },
        ],
        postcheck: [
          {
            description: "Required link FK is validated and deferred",
            sql: "SELECT EXISTS (SELECT FROM pg_constraint WHERE conrelid='public.curriculum_list_member'::regclass AND conname='member_required_link_fk' AND convalidated AND condeferrable AND condeferred) AS result",
          },
        ],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
