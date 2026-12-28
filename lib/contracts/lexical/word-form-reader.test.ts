import { expect, it } from "vitest";
import { wordFormSearchCriteriaV1 } from "./word-form-reader";

it("keeps exact spelling and all review states by default", () => {
  expect(wordFormSearchCriteriaV1.parse({ surfaceForm: "Rōsa" })).toEqual({
    surfaceForm: "Rōsa",
    matchMode: "EXACT",
    limit: 50,
    offset: 0,
  });
});

it.each([
  { surfaceForm: "\u0304" },
  { features: { Case: "Bad" } },
  { features: { case: "Nom" } },
  { reviewStatus: "TRUSTED" },
  { matchMode: "FUZZY" },
  { limit: 201 },
  { offset: -1 },
])("rejects invalid word-form criteria %o", (criteria) => {
  expect(
    wordFormSearchCriteriaV1.safeParse({ surfaceForm: "fixture", ...criteria }).success,
  ).toBe(false);
});
