import { z } from "zod";
import { normalizeLatinLemma } from "../../latin/word-form.ts";
import { textField } from "../latin/lexical.ts";
import type { Lexeme, LexemeIdentity } from "./lexeme.ts";

export const lexemeSearchCriteriaV1 = z.strictObject({
  languageCode: z.literal("la").default("la"),
  lemma: textField
    .refine((value) => !!normalizeLatinLemma(value), "Empty lemma search key")
    .optional(),
  partOfSpeech: textField.optional(),
  matchMode: z.enum(["EXACT", "NORMALIZED"]).default("EXACT"),
  limit: z.int32().positive().max(200).default(50),
  offset: z.int32().nonnegative().default(0),
});

export type LexemeSearchCriteria = z.input<typeof lexemeSearchCriteriaV1>;

export type LexemeLookupResult =
  | { status: "FOUND"; lexeme: Lexeme }
  | { status: "UNCLASSIFIED"; identity: LexemeIdentity }
  | { status: "NOT_FOUND" };

export interface LexemeReader {
  findIdentityById(lexemeId: bigint): Promise<LexemeIdentity | null>;
  findById(lexemeId: bigint): Promise<LexemeLookupResult>;
  search(criteria: LexemeSearchCriteria): Promise<readonly LexemeIdentity[]>;
}
