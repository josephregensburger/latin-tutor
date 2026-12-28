import { expect, it } from "vitest";
import { prepareLearningSteps } from "./learning-steps";

const learn = {
  ordinal: 1, mode: "LEARN", instruction: "Synthetic example",
  templateKey: null, templateVersion: null,
} as const;
const guided = {
  ordinal: 2, mode: "GUIDED", instruction: null,
  templateKey: "fixture", templateVersion: 2,
} as const;
const reviewed = (key: string, version: number) => key === "fixture" && version === 2;

it("orders a mixed lesson without modifying the source steps", () => {
  const independent = { ...guided, ordinal: 3, mode: "INDEPENDENT" } as const;
  const input = [independent, learn, guided];
  expect(prepareLearningSteps(input, reviewed)).toEqual([learn, guided, independent]);
  expect(input[0]).toBe(independent);
});

it("allows standalone instructional and exam activities", () => {
  expect(prepareLearningSteps([learn], reviewed)).toEqual([learn]);
  expect(prepareLearningSteps([{ ...guided, mode: "EXAM" }], reviewed)[0].mode).toBe("EXAM");
});

it("rejects empty, conflicting or unreviewed content", () => {
  expect(() => prepareLearningSteps([], reviewed)).toThrow(/No learning/);
  expect(() => prepareLearningSteps([{ ...learn, instruction: " " }], reviewed)).toThrow(/text/);
  expect(() => prepareLearningSteps([{ ...guided, instruction: "fixture" }], reviewed)).toThrow(/template/);
  expect(() => prepareLearningSteps([{ ...guided, templateVersion: 3 }], reviewed)).toThrow(/reviewed/);
});

it("rejects ambiguous or invalid step positions", () => {
  expect(() => prepareLearningSteps([learn, learn], reviewed)).toThrow(/unique/);
  expect(() => prepareLearningSteps([{ ...guided, ordinal: 0 }], reviewed)).toThrow(/positive/);
});
