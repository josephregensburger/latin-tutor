import { expect, it } from "vitest";
import { createSemanticMatcher, validateSemanticHierarchy } from "./semantic-class";

function fixture(id: number, parentId: number | null = null) {
  return { id: BigInt(id), parentId: parentId === null ? null : BigInt(parentId), classKey: `fixture-${id}`, label: "Synthetic" };
}

it("accepts unordered siblings, shared ancestors and multiple roots", () => {
  expect(() => validateSemanticHierarchy([
    fixture(3, 2), fixture(4, 2), fixture(2, 1), fixture(1), fixture(5),
  ])).not.toThrow();
});

it.each([
  { rows: [fixture(1, 1)], error: /cycle/ },
  { rows: [fixture(4), fixture(1, 3), fixture(2, 1), fixture(3, 2)], error: /cycle/ },
  { rows: [fixture(1, 2)], error: /Missing semantic parent 2/ },
  { rows: [fixture(1), fixture(1, 2)], error: /Duplicate semantic class ID/ },
  { rows: [fixture(1), { ...fixture(1), id: BigInt(2) }], error: /Duplicate semantic class key/ },
  { rows: [{ ...fixture(1), label: " " }], error: /Blank/ },
  { rows: [{ ...fixture(1), classKey: "\t" }], error: /Blank/ },
])("rejects invalid hierarchies ($error)", ({ rows, error }) => {
  expect(() => validateSemanticHierarchy(rows)).toThrow(error);
});

const match = createSemanticMatcher([fixture(1), fixture(2, 1), fixture(3, 2), fixture(4)]);
const [root, child, leaf, other, missing] = [1, 2, 3, 4, 5].map(BigInt);

it("matches direct and inherited classes across alternatives", () => {
  expect(match([leaf], [leaf])).toBe("match");
  expect(match([other, leaf], [root])).toBe("match");
  expect(match([leaf], [other, child])).toBe("match");
});

it("never inherits downward or across trees", () => {
  expect(match([root], [leaf])).toBe("mismatch");
  expect(match([leaf], [other])).toBe("mismatch");
});

it("withholds eligibility for incomplete classification or permissions", () => {
  expect(match([], [root])).toBe("unknown");
  expect(match([leaf], [])).toBe("unknown");
  expect(match([missing], [missing])).toBe("unknown");
});
