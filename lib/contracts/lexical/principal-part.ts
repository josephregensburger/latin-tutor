import { z } from "zod";
import { textField } from "../latin/lexical.ts";
import { attestation, reviewStatus } from "./review.ts";

export const principalPartOrdinal = z.int().min(1).max(32767);
export const missingPrincipalPart = z.enum([
  "UNAVAILABLE",
  "UNKNOWN",
  "NOT_APPLICABLE",
]);

const roleScope = {
  languageCode: textField,
  partOfSpeech: textField,
};

export const principalPartRoleV1 = z.strictObject({
  ...roleScope,
  id: z.bigint(),
  code: textField,
  description: textField,
});

const citation = {
  ...roleScope,
  lexemeId: z.bigint(),
  roleId: z.bigint(),
  ordinal: principalPartOrdinal,
  reviewStatus,
  sources: z.array(attestation),
};

export const principalPartV1 = z.discriminatedUnion("availability", [
  z.strictObject({
    ...citation,
    availability: z.literal("PRESENT"),
    citationText: textField,
    wordFormId: z.bigint().nullable(),
  }),
  z.strictObject({
    ...citation,
    availability: missingPrincipalPart,
    citationText: z.null(),
    wordFormId: z.null(),
  }),
]);

export type PrincipalPartRole = z.infer<typeof principalPartRoleV1>;
export type PrincipalPart = z.infer<typeof principalPartV1>;
