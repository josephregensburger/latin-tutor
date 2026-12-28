import { z } from "zod";
import { textField } from "../latin/lexical.ts";
import {
  glossLanguageV1,
  type LexicalGloss,
  type LexicalSense,
} from "./lexical-sense.ts";
import { reviewStatus } from "./review.ts";

export const glossFiltersV1 = z.strictObject({
  languageCode: glossLanguageV1.optional(),
  reviewStatus: reviewStatus.optional(),
});

export const glossSearchCriteriaV1 = glossFiltersV1.extend({
  gloss: textField,
  limit: z.int32().positive().max(200).default(50),
  offset: z.int32().nonnegative().default(0),
});

export type GlossFilters = z.input<typeof glossFiltersV1>;
export type GlossSearchCriteria = z.input<typeof glossSearchCriteriaV1>;

export interface SenseReader {
  findSenseById(senseId: bigint): Promise<LexicalSense | null>;
  findGlossById(glossId: bigint): Promise<LexicalGloss | null>;
  findSensesByLexeme(lexemeId: bigint): Promise<readonly LexicalSense[]>;
  findGlossesBySense(
    senseId: bigint,
    filters?: GlossFilters,
  ): Promise<readonly LexicalGloss[]>;
  searchGlosses(criteria: GlossSearchCriteria): Promise<readonly LexicalGloss[]>;
}
