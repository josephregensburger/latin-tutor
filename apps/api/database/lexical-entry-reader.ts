import type { Client, Pool, PoolClient } from "pg";
import { lexicalEntryV1 } from "../../../lib/contracts/lexical/lexical-entry";
import type {
  LexicalEntryLookupResult,
  LexicalEntryReader,
} from "../../../lib/contracts/lexical/lexical-entry-reader";
import type { LexicalGloss } from "../../../lib/contracts/lexical/lexical-sense";
import { createLexemeReader } from "./lexeme-reader";
import { createPrincipalPartReader } from "./principal-part-reader";
import { createSenseReader, readGlossesForLexeme } from "./sense-reader";
import { createWordFormReader } from "./word-form-reader";

// The caller owns the transaction and its snapshot.
export async function readLexicalEntryInTransaction(
  db: Client | PoolClient,
  lexemeId: bigint,
): Promise<LexicalEntryLookupResult> {
  const result = await createLexemeReader(db).findById(lexemeId);
  if (result.status !== "FOUND") return result;

  const { lexeme } = result;
  const senses = await createSenseReader(db).findSensesByLexeme(lexemeId);
  const bySense = new Map<bigint, LexicalGloss[]>();
  for (const gloss of await readGlossesForLexeme(db, lexemeId)) {
    const group = bySense.get(gloss.senseId) ?? [];
    group.push(gloss);
    bySense.set(gloss.senseId, group);
  }

  const reader = createPrincipalPartReader(db);
  const parts = await reader.findPartsByLexeme(lexemeId);
  const roles = await reader.findRolesByPartOfSpeech(
    lexeme.classification.partOfSpeech,
  );
  const byRole = new Map(roles.map((role) => [role.id, role]));
  const wordForms = await createWordFormReader(db).findFormsByLexeme(lexemeId);

  const entry = lexicalEntryV1.parse({
    lexeme,
    senses: senses.map((sense) => ({ ...sense, glosses: bySense.get(sense.id) ?? [] })),
    principalParts: parts.map((part) => ({ part, role: byRole.get(part.roleId) })),
    wordForms,
  });
  return { status: "FOUND", entry };
}

export function createLexicalEntryReader(pool: Pool): LexicalEntryReader {
  return {
    async findById(lexemeId) {
      const db = await pool.connect();
      try {
        await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
        const result = await readLexicalEntryInTransaction(db, lexemeId);
        await db.query("COMMIT");
        return result;
      } catch (error) {
        await db.query("ROLLBACK");
        throw error;
      } finally {
        db.release();
      }
    },
  };
}
