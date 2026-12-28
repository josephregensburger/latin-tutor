import { z } from "zod";
import { textField } from "../latin/lexical.ts";
import { vocabularyImportV1 } from "./import.ts";

const list = vocabularyImportV1.shape.list.unwrap().shape;
export const curriculumKeyV1 = z.strictObject({
  courseKey: list.courseKey,
  listKey: list.listKey,
});

const selection = z.strictObject({
  senseId: z.bigint(),
  glossIds: z.array(z.bigint()),
});
const link = z.strictObject({
  lexemeId: z.bigint(),
  selections: z.array(selection),
});
const member = z.strictObject({
  ordinal: z.int32().positive(),
  sourceText: textField.nullable(),
  lexemes: z
    .array(link)
    .min(1)
    .refine(
      (links) => new Set(links.map((link) => link.lexemeId)).size === links.length,
      "Duplicate lexeme at this position",
    ),
});

export const curriculumVocabularyV2 = curriculumKeyV1.extend({
  id: z.bigint(),
  courseRunId: z.bigint(),
  languageCode: z.literal("la"),
  title: textField,
  kind: list.kind,
  textbookPage: textField.nullable(),
  sourceDocumentId: z.bigint().nullable(),
  sourceLocator: textField.nullable(),
  members: z.array(member),
});

export type CurriculumVocabulary = z.infer<typeof curriculumVocabularyV2>;
export interface CurriculumVocabularyReader {
  findByKey(key: z.infer<typeof curriculumKeyV1>): Promise<CurriculumVocabulary | null>;
}
