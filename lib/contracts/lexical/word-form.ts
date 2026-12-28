import { z } from "zod";
import { normalizeLatinSpelling } from "../../latin/word-form.ts";
import { textField, wordFormFeaturesV1 } from "../latin/lexical.ts";
import { reviewStatus } from "./review.ts";

export const wordFormOriginV1 = z.enum(["IMPORTED", "GENERATED", "MANUAL"]);

// Preserve the supplied spelling. Only the derived search key is normalized.
export const wordFormEvidenceV1 = z.strictObject({
  surfaceForm: textField.refine(
    (value) => !!normalizeLatinSpelling(value),
    "Empty search spelling",
  ),
  features: wordFormFeaturesV1,
  origin: wordFormOriginV1,
  sourceReference: textField,
});

export const wordFormV1 = wordFormEvidenceV1.extend({
  id: z.bigint(),
  lexemeId: z.bigint(),
  reviewStatus,
});

export type WordFormOrigin = z.infer<typeof wordFormOriginV1>;
export type WordForm = z.infer<typeof wordFormV1>;
