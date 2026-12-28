import { expect, it } from "vitest";
import { matchesAllTranslations } from "./answers";

const accepted = ["first, whole", "second"];
it.each([
  { name: "one complete alternative", submitted: [" First, whole "], correct: true },
  { name: "both alternatives", submitted: ["second", "first, whole"], correct: true },
  { name: "one invalid addition", submitted: ["second", "third"], correct: false },
  { name: "an incomplete phrase", submitted: ["first"], correct: false },
  { name: "no translations", submitted: [], correct: false },
  { name: "a blank response", submitted: [" "], correct: false },
])("grades $name against synthetic translations", ({ submitted, correct }) => {
  expect(matchesAllTranslations(submitted, accepted)).toBe(correct);
});
