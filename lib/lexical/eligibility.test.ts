import { expect, it } from "vitest";
import { lexicalGlossV1, lexicalSenseV1 } from "../contracts/lexical/lexical-sense";
import { eligibleRecallGlosses } from "./eligibility";

const sources = [{ sourceDocumentId: BigInt(1), sourceReference: "fixture" }];
const sense = lexicalSenseV1.parse({
  id: BigInt(2),
  lexemeId: BigInt(3),
  label: null,
  definition: null,
  reviewStatus: "APPROVED",
  sources,
});
const gloss = lexicalGlossV1.parse({
  id: BigInt(4),
  senseId: sense.id,
  languageCode: "en",
  gloss: "fixture",
  reviewStatus: "APPROVED",
  sources,
});
const independent = { kind: "independent" } as const;

it.each(["PENDING", "REJECTED"] as const)(
  "excludes %s senses and glosses independently",
  (reviewStatus) => {
    expect(
      eligibleRecallGlosses({ ...sense, reviewStatus }, [gloss], "en", independent),
    ).toEqual([]);
    expect(
      eligibleRecallGlosses(sense, [{ ...gloss, reviewStatus }], "en", independent),
    ).toEqual([]);
  },
);

it("requires attested content, the intended sense and a known language", () => {
  expect(
    eligibleRecallGlosses({ ...sense, sources: [] }, [gloss], "en", independent),
  ).toEqual([]);
  expect(
    eligibleRecallGlosses(
      sense,
      [
        { ...gloss, sources: [] },
        { ...gloss, languageCode: "fr" },
        { ...gloss, senseId: BigInt(99) },
        gloss,
      ],
      "en",
      independent,
    ),
  ).toEqual([gloss]);
  expect(
    eligibleRecallGlosses(
      sense,
      [{ ...gloss, languageCode: "und" }],
      "und",
      independent,
    ),
  ).toEqual([]);
  expect(eligibleRecallGlosses(sense, [], "en", independent)).toEqual([]);
});

it("limits school recall to selected glosses without falling back to other translations", () => {
  const other = { ...gloss, id: BigInt(5), gloss: "other" };
  const candidates = [gloss, other];
  const scope = {
    kind: "curriculum",
    selections: [{ senseId: sense.id, glossIds: [other.id] }],
  } as const;
  expect(eligibleRecallGlosses(sense, candidates, "en", scope)).toEqual([other]);
  expect(
    eligibleRecallGlosses(sense, candidates, "en", {
      kind: "curriculum",
      selections: [],
    }),
  ).toEqual([]);
  expect(
    eligibleRecallGlosses(sense, candidates, "en", {
      kind: "curriculum",
      selections: [{ senseId: sense.id, glossIds: [] }],
    }),
  ).toEqual([]);
  expect(eligibleRecallGlosses(sense, candidates, "en", independent)).toEqual(
    candidates,
  );
});
