import type { LexemeLookupResult } from "./lexeme-reader.ts";
import type { LexicalEntry } from "./lexical-entry.ts";

export type LexicalEntryLookupResult =
  | Exclude<LexemeLookupResult, { status: "FOUND" }>
  | { status: "FOUND"; entry: LexicalEntry };

export interface LexicalEntryReader {
  findById(lexemeId: bigint): Promise<LexicalEntryLookupResult>;
}
