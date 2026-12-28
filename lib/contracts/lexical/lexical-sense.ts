import { z } from "zod";
import { textField } from "../latin/lexical.ts";

import { attestation, reviewStatus } from "./review.ts";

export const glossLanguageV1 = z.string().regex(/^[a-z]{2,3}(-[a-z0-9]+)*$/);

export const lexicalSenseV1 = z.strictObject({
  id: z.bigint(),
  lexemeId: z.bigint(),
  label: textField.nullable(),
  definition: textField.nullable(),
  reviewStatus,
  sources: z.array(attestation),
});

export const lexicalGlossV1 = z.strictObject({
  id: z.bigint(),
  senseId: z.bigint(),
  languageCode: glossLanguageV1,
  gloss: textField,
  reviewStatus,
  sources: z.array(attestation),
});

export type LexicalSense = z.infer<typeof lexicalSenseV1>;
export type LexicalGloss = z.infer<typeof lexicalGlossV1>;
