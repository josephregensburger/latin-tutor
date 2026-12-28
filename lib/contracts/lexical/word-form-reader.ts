import { z } from "zod";
import { wordFormFeaturesV1 } from "../latin/lexical.ts";
import { reviewStatus } from "./review.ts";
import { wordFormV1, type WordForm } from "./word-form.ts";

export const wordFormFiltersV1 = z.strictObject({
  features: wordFormFeaturesV1.optional(),
  reviewStatus: reviewStatus.optional(),
});

export const wordFormSearchCriteriaV1 = wordFormFiltersV1.extend({
  surfaceForm: wordFormV1.shape.surfaceForm,
  matchMode: z.enum(["EXACT", "NORMALIZED"]).default("EXACT"),
  limit: z.int32().positive().max(200).default(50),
  offset: z.int32().nonnegative().default(0),
});

export type WordFormFilters = z.input<typeof wordFormFiltersV1>;
export type WordFormSearchCriteria = z.input<typeof wordFormSearchCriteriaV1>;

export interface WordFormReader {
  findFormById(formId: bigint): Promise<WordForm | null>;
  findFormsByLexeme(
    lexemeId: bigint,
    filters?: WordFormFilters,
  ): Promise<readonly WordForm[]>;
  search(criteria: WordFormSearchCriteria): Promise<readonly WordForm[]>;
}
