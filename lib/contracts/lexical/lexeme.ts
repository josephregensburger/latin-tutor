import { z } from "zod";
import {
  inherentFeaturesV1,
  lemmaV1,
  persistedLatinClassificationV1,
  textField,
} from "../latin/lexical.ts";

const lexicalIdentityFields = {
  id: z.bigint(),
  languageCode: z.literal("la"),
  lemma: lemmaV1,
  inherentFeatures: inherentFeaturesV1,
};

// A stored part of speech may have no supported or verified subtype yet.
export const lexemeIdentityV1 = z.strictObject({
  ...lexicalIdentityFields,
  partOfSpeech: textField,
});

export type LexemeIdentity = z.infer<typeof lexemeIdentityV1>;

// The classification supplies the sole part-of-speech discriminator.
export const lexemeV1 = z.strictObject({
  ...lexicalIdentityFields,
  classification: persistedLatinClassificationV1,
});

export type Lexeme = z.infer<typeof lexemeV1>;
