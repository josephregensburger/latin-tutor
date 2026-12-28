import type { Client, PoolClient } from "pg";
import { z } from "zod";
import { wordFormV1 } from "../../../lib/contracts/lexical/word-form";
import { vocabularyEntryV1, vocabularyEntryV2 } from "../../../lib/contracts/vocabulary/import";
import {
  resolveWordForms,
  type WordFormResolution,
} from "../../../lib/lexical/word-form-resolution";
import { resolveStoredLexeme } from "./lexeme-source-identity";

const entrySchema = z.union([vocabularyEntryV1, vocabularyEntryV2]);
const databaseId = z
  .string()
  .regex(/^-?\d+$/)
  .transform((value) => BigInt(value));
const storedForm = wordFormV1.extend({ id: databaseId, lexemeId: databaseId });

export async function resolveStoredWordForms(
  db: Client | PoolClient,
  sourceKey: string,
  input: z.input<typeof entrySchema>,
): Promise<WordFormResolution> {
  const entry = entrySchema.parse(input);
  const parent = await resolveStoredLexeme(db, sourceKey, entry);
  if (parent.status !== "MATCHED" || !entry.wordForms.length) {
    return resolveWordForms(parent, entry.wordForms, []);
  }

  // Read the entire lexeme, including rejected and pending rows. Even a stale
  // persisted search key must not hide an existing unique analysis.
  const result = await db.query(
    `SELECT id::text, lexeme_id::text AS "lexemeId", surface_form AS "surfaceForm",
            features, origin, source_reference AS "sourceReference",
            review_status AS "reviewStatus"
       FROM word_form WHERE lexeme_id=$1`,
    [parent.lexemeId],
  );
  return resolveWordForms(
    parent,
    entry.wordForms,
    storedForm.array().parse(result.rows),
  );
}
