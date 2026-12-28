import { expect, it } from "vitest";
import type { LexemeIdentity } from "../contracts/lexical/lexeme";
import {
  resolveLexemeIdentity,
  type VerifiedLexemeMapping,
} from "./identity-resolution";

// Synthetic identities and tags. The spelling collision is deliberate.
const incoming = {
  lexemeKey: "entry-1",
  lemma: "Vīx",
  classification: {
    partOfSpeech: "VERB",
    irregular: false,
    defective: false,
    voiceBehavior: "STANDARD",
    personBehavior: "PERSONAL",
  },
  inherentFeatures: { lwnMorphology: "fixture-a" },
} as const;
const target: LexemeIdentity = {
  id: BigInt(12),
  lemma: "uix",
  languageCode: "la",
  partOfSpeech: "VERB",
  inherentFeatures: {},
};
const other = {
  ...target,
  id: BigInt(11),
  lemma: incoming.lemma,
  inherentFeatures: incoming.inherentFeatures,
};
const link: VerifiedLexemeMapping = {
  sourceKey: "packet",
  lexemeKey: incoming.lexemeKey,
  sourceLemma: incoming.lemma,
  reviewedLemma: target.lemma,
  lexemeId: target.id,
};

it("reuses the verified identity across imports even when another homograph matches exactly", () => {
  for (const records of [[target], [other, target], [target, other]]) {
    expect(resolveLexemeIdentity("packet", incoming, [link], records)).toEqual({
      status: "MATCHED",
      lexemeId: target.id,
    });
  }
});

it("scopes keys to the source and requires review even for one exact tag and spelling", () => {
  const result = resolveLexemeIdentity("other", incoming, [link], [other, other]);
  expect(result).toEqual({
    status: "REVIEW",
    candidates: [{ lexemeId: other.id, exactSpelling: true, morphology: "AGREES" }],
  });
});

it("retains all homographs in deterministic order even when tags disagree", () => {
  const variant = { ...target, inherentFeatures: { lwnMorphology: "fixture-b" } };
  const result = resolveLexemeIdentity("packet", incoming, [], [variant, other]);
  expect(result).toEqual({
    status: "AMBIGUOUS",
    candidates: [
      { lexemeId: other.id, exactSpelling: true, morphology: "AGREES" },
      { lexemeId: target.id, exactSpelling: false, morphology: "DIFFERS" },
    ],
  });
  expect(resolveLexemeIdentity("packet", incoming, [], [other, variant])).toEqual(
    result,
  );
});

it("proposes a new identity only without a matching source key or candidate", () => {
  const records = [
    { ...target, partOfSpeech: "NOUN" },
    { ...other, lemma: "different" },
  ];
  expect(
    resolveLexemeIdentity(
      "packet",
      incoming,
      [{ ...link, lexemeKey: "another" }],
      records,
    ),
  ).toEqual({ status: "NEW" });
});

it.each([
  { reason: "MISSING_TARGET", records: [other], links: [link] },
  {
    reason: "MULTIPLE_MAPPINGS",
    records: [target, other],
    links: [link, { ...link, lexemeId: other.id }],
  },
  {
    reason: "PART_OF_SPEECH_CHANGED",
    records: [{ ...target, partOfSpeech: "NOUN" }],
    links: [link],
  },
  {
    reason: "CANONICAL_LEMMA_CHANGED",
    records: [{ ...target, lemma: "different" }],
    links: [link],
  },
  {
    reason: "SOURCE_LEMMA_CHANGED",
    records: [target],
    links: [{ ...link, sourceLemma: "Vix" }],
  },
  {
    reason: "MORPHOLOGY_DISAGREES",
    records: [{ ...target, inherentFeatures: { lwnMorphology: "fixture-b" } }],
    links: [link],
  },
])("blocks automatic reassignment on $reason", ({ reason, records, links }) => {
  expect(resolveLexemeIdentity("packet", incoming, links, records)).toEqual({
    status: "CONFLICT",
    reason,
  });
});

it("flags a canonical macron change even when the lookup key is unchanged", () => {
  const changed = { ...target, lemma: "uīx" };
  expect(resolveLexemeIdentity("packet", incoming, [link], [changed])).toEqual({
    status: "CONFLICT",
    reason: "CANONICAL_LEMMA_CHANGED",
  });
});
