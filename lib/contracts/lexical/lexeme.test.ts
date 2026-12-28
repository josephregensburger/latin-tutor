import { expect, it } from "vitest";
import { latinClassificationV1 } from "../latin/lexical";
import { lexemeIdentityV1, lexemeV1, type Lexeme } from "./lexeme";

const identityFields = {
  id: BigInt(101),
  languageCode: "la",
  lemma: "synthetic",
  inherentFeatures: {},
} as const;

const noun: Lexeme = {
  ...identityFields,
  classification: {
    partOfSpeech: "NOUN",
    gender: "COMMON",
    numberRestriction: "BOTH",
    irregular: false,
    indeclinable: false,
  },
};

it("retains a known part of speech without inventing a classification", () => {
  const identity = { ...identityFields, partOfSpeech: "VERB" };
  expect(lexemeIdentityV1.parse(identity)).toEqual(identity);
  expect(lexemeV1.safeParse(identity).success).toBe(false);
});

it("accepts a nested classification with a single discriminator", () => {
  expect(lexemeV1.parse(noun)).toEqual(noun);
  expect(lexemeV1.safeParse({ ...noun, partOfSpeech: "NOUN" }).success).toBe(false);
});

it("keeps the search key out of both domain representations", () => {
  const fields = { ...identityFields, searchLemma: "synthetic" };
  expect(lexemeIdentityV1.safeParse({ ...fields, partOfSpeech: "NOUN" }).success).toBe(
    false,
  );
  expect(lexemeV1.safeParse({ ...noun, ...fields }).success).toBe(false);
});

it("requires explicit regularity on a classified noun", () => {
  const classification = { ...noun.classification, irregular: undefined };
  expect(lexemeV1.safeParse({ ...identityFields, classification }).success).toBe(false);
});

it("keeps persisted sense IDs separate from import keys", () => {
  const preposition = { partOfSpeech: "PREPOSITION", placement: "BOTH" };
  const imported = {
    ...preposition,
    government: [{ senseKey: "fixture", governedCase: "ABLATIVE" }],
  };
  const persisted = {
    ...preposition,
    government: [{ senseId: BigInt(202), governedCase: "ABLATIVE" }],
  };

  expect(latinClassificationV1.parse(imported)).toEqual(imported);
  expect(latinClassificationV1.safeParse(persisted).success).toBe(false);
  expect(
    lexemeV1.safeParse({ ...identityFields, classification: imported }).success,
  ).toBe(false);
  const entry = { ...identityFields, classification: persisted };
  expect(lexemeV1.parse(entry)).toEqual(entry);
});
