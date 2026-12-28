import { describe, expect, it } from "vitest";
import { latinWordFormSpelling, normalizeLatinSpelling } from "./word-form";

describe("Latin word forms (synthetic spellings)", () => {
  it.each(["FĪX", "FI\u0304X", "fix"])("retains %s under a shared key", (surfaceForm) => {
    expect(latinWordFormSpelling(surfaceForm)).toEqual({ surfaceForm, searchForm: "fix" });
  });

  it("keeps punctuation, other accents and letter distinctions", () => {
    const key = normalizeLatinSpelling("  Jū,\t  Ví Æ  ");
    expect(key).toBe("ju, ví æ");
    expect(normalizeLatinSpelling(key)).toBe(key);
  });

  it.each(["", " \t", "\u0304"])("rejects an empty key for %j", (value) => {
    expect(() => latinWordFormSpelling(value)).toThrow(RangeError);
  });
});
