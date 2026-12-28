import { expect, it } from "vitest";
import { lexemeSearchCriteriaV1 } from "./lexeme-reader";

it("defaults to an exact Latin search on the first page", () => {
  expect(lexemeSearchCriteriaV1.parse({})).toEqual({
    languageCode: "la",
    matchMode: "EXACT",
    limit: 50,
    offset: 0,
  });
});

it.each([
  { lemma: " " },
  { lemma: "\u0304" },
  { languageCode: "en" },
  { partOfSpeech: " " },
  { matchMode: "FUZZY" },
  { limit: 0 },
  { limit: 201 },
  { limit: "5" },
  { offset: -1 },
  { offset: 0.5 },
  { sourcePriority: "school" },
])("rejects invalid or unsupported search criteria %j", (criteria) => {
  expect(lexemeSearchCriteriaV1.safeParse(criteria).success).toBe(false);
});
