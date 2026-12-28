import { expect, it } from "vitest";
import { glossSearchCriteriaV1 } from "./sense-reader";

it("preserves exact gloss spelling and defaults to an unfiltered first page", () => {
  expect(glossSearchCriteriaV1.parse({ gloss: "one's own" })).toEqual({
    gloss: "one's own",
    limit: 50,
    offset: 0,
  });
});

it.each([
  { gloss: " " },
  { languageCode: "English" },
  { reviewStatus: "TRUSTED" },
  { limit: 201 },
  { offset: -1 },
  { sourcePriority: "course" },
])("rejects invalid gloss criteria %o", (criteria) => {
  expect(
    glossSearchCriteriaV1.safeParse({ gloss: "fixture", ...criteria }).success,
  ).toBe(false);
});
