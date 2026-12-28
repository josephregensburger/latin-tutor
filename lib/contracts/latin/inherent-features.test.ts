import { expect, it } from "vitest";
import { inherentFeaturesV1, type InherentFeatures } from "./lexical";

it("keeps unspecified features distinct from explicit false and zero", () => {
  const properties: InherentFeatures = {
    syntheticFlag: false,
    sampleCount: 0,
    sampleLabel: "fixture",
  };

  expect(inherentFeaturesV1.parse({})).toEqual({});
  expect(inherentFeaturesV1.parse(properties)).toEqual(properties);
});

it.each([
  "Gender",
  "numberRestriction",
  "pronoun_type",
  "partOfSpeech",
  "lemma",
  "searchLemma",
  "tense",
  "lwnUri",
  "lwnmorphology",
  "sourceReference",
  "reviewStatus",
  "invalid-key",
  "1invalid",
  " invalid",
  "__proto__",
])("rejects reserved or malformed key %s", (key) => {
  expect(inherentFeaturesV1.safeParse({ [key]: true }).success).toBe(false);
});

it.each([null, [], {}, Number.NaN, Infinity, undefined])(
  "rejects a non-scalar or non-JSON value %j",
  (value) => {
    expect(inherentFeaturesV1.safeParse({ sample: value }).success).toBe(false);
  },
);

it("retains the exact WordNet tag without interpreting it", () => {
  const features = { lwnMorphology: "v1spid--1-", syntheticFlag: true };
  expect(inherentFeaturesV1.parse(features)).toEqual(features);
});

it.each([false, 0, " ", null])("rejects invalid WordNet tag %j", (lwnMorphology) => {
  expect(inherentFeaturesV1.safeParse({ lwnMorphology }).success).toBe(false);
});
