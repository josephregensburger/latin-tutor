import { z } from "zod";
import { lemmaV1, textField } from "../latin/lexical.ts";
import { vocabularyImportV1 } from "./import.ts";

export const sourceKeyV1 = vocabularyImportV1.shape.source.shape.sourceKey;
export const sourceEntryKeyV1 = z.strictObject({
  sourceKey: sourceKeyV1,
  lexemeKey: sourceKeyV1,
});

export const sourceDocumentV1 = z.strictObject({
  id: z.bigint(),
  sourceKey: sourceKeyV1,
  title: textField,
  reference: textField.nullable(),
  revision: textField.nullable(),
});

export const sourceEntryV1 = sourceEntryKeyV1.extend({
  sourceDocumentId: z.bigint(),
  lexemeId: z.bigint(),
  sourceLemma: lemmaV1,
  reviewedLemma: lemmaV1,
  senses: z.array(
    z.strictObject({
      senseKey: sourceKeyV1,
      senseId: z.bigint(),
      reviewedEvidence: z.string().regex(/^v1:[0-9a-f]{64}$/),
    }),
  ),
});

export type SourceDocument = z.infer<typeof sourceDocumentV1>;
export type SourceEntry = z.infer<typeof sourceEntryV1>;

export interface SourceReader {
  findDocumentByKey(sourceKey: string): Promise<SourceDocument | null>;
  findDocumentById(id: bigint): Promise<SourceDocument | null>;
  findDocumentsByIds(ids: readonly bigint[]): Promise<readonly SourceDocument[]>;
  findEntry(key: z.infer<typeof sourceEntryKeyV1>): Promise<SourceEntry | null>;
  findEntriesByLexeme(lexemeId: bigint): Promise<readonly SourceEntry[]>;
}
