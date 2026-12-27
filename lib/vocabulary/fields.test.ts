import { describe, expect, it } from "vitest";
import { normalizeAnswer } from "./fields";

describe("vocabulary answer normalization", () => {
  it("accepts both composed and combining macrons", () => {
    expect(normalizeAnswer("Ā", false)).toBe("a");
    expect(normalizeAnswer("a\u0304", false)).toBe("a");
  });

  it("collapses whitespace without discarding punctuation", () => {
    expect(normalizeAnswer("  A,  B  ", false)).toBe("a, b");
  });

  it.each([
    ["M.", "masculine"],
    ["f", "feminine"],
    ["N.", "neuter"],
  ])("expands %s only in gender fields", (input, expected) => {
    expect(normalizeAnswer(input, true)).toBe(expected);
    expect(normalizeAnswer(input, false)).toBe(input.toLowerCase());
  });
});
