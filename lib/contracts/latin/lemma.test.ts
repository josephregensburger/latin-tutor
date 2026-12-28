import { expect, it } from "vitest";
import { normalizeLatinLemma, normalizeLatinSpelling } from "../../latin/word-form";
import { lemmaV1 } from "./lexical";

it("keeps the Latin WordNet headword and display variants separate from lookup", () => {
  for (const spelling of ["uirtus", "virtus", "Virtūs"]) {
    expect(lemmaV1.parse(spelling)).toBe(spelling);
    expect(normalizeLatinLemma(spelling)).toBe("uirtus");
  }
  expect(normalizeLatinLemma("Jūs")).toBe("ius");
  expect(normalizeLatinSpelling("Virtūs")).toBe("virtus");
});

it.each([" rex", "rex ", "re\u0304x", "\u0304"])(
  "rejects noncanonical lemma %j",
  (value) => {
    expect(lemmaV1.safeParse(value).success).toBe(false);
  },
);
