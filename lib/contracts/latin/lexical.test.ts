import { expect, it } from "vitest";
import {
  latinClassificationV1,
  type LatinAdjective,
  type LatinPreposition,
} from "./lexical";

const preposition: LatinPreposition = {
  partOfSpeech: "PREPOSITION",
  placement: "PREPOSITIVE",
  government: [
    { senseKey: "location", governedCase: "ABLATIVE" },
    { senseKey: "destination", governedCase: "ACCUSATIVE" },
  ],
};

it("preserves case government for each prepositional sense", () => {
  expect(latinClassificationV1.parse(preposition)).toEqual(preposition);
});

it("rejects inflection fields on a preposition", () => {
  const result = latinClassificationV1.safeParse({ ...preposition, irregular: false });
  expect(result.success).toBe(false);
});

it("accepts possessive adjectives and validates the possessor person", () => {
  const adjective: LatinAdjective = {
    partOfSpeech: "ADJECTIVE",
    irregular: false,
    indeclinable: false,
    comparisonAvailability: "NONE",
    comparisonIrregular: false,
    possessive: {
      possessorPerson: 1,
      possessorNumber: "SINGULAR",
      reflexive: false,
    },
  };

  expect(latinClassificationV1.parse(adjective)).toEqual(adjective);

  const result = latinClassificationV1.safeParse({
    ...adjective,
    possessive: { ...adjective.possessive, possessorPerson: 4 },
  });
  expect(result.error?.issues[0].path).toEqual(["possessive", "possessorPerson"]);
});
