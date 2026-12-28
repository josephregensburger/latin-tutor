import { expect, it } from "vitest";
import { validateActivitySource, validateSchoolPrompts } from "./activity-source";

const announcement = {
  kind: "school", origin: "VERBAL", sourceCode: null,
  sourceDocumentId: null, sourceLocator: null,
} as const;
const lesson = {
  kind: "learning", origin: "MANUAL", sourceDocumentId: null, sourceLocator: null,
} as const;

it("allows an uncoded verbal announcement and later documentation", () => {
  validateActivitySource(announcement);
  validateActivitySource({ ...announcement, sourceDocumentId: BigInt(1), sourceLocator: "fixture" });
  validateActivitySource({ ...announcement, origin: "MANUAL" });
});

it("allows independent manual and generated lessons", () => {
  validateActivitySource(lesson);
  validateActivitySource({ ...lesson, origin: "GENERATED" });
  expect(() => validateActivitySource({ ...announcement, origin: "GENERATED" })).toThrow(/school/);
});

it.each([announcement, lesson])("requires documents for $kind citations", activity => {
  expect(() => validateActivitySource({ ...activity, origin: "DOCUMENT" })).toThrow(/document/);
  expect(() => validateActivitySource({ ...activity, sourceLocator: "fixture" })).toThrow(/document/);
  validateActivitySource({ ...activity, origin: "DOCUMENT", sourceDocumentId: BigInt(1) });
});

it("rejects blank identifiers", () => {
  expect(() => validateActivitySource({ ...announcement, sourceCode: " " })).toThrow(/code/);
  expect(() => validateActivitySource({ ...lesson, sourceLocator: " " })).toThrow(/locator/);
});

it.each(["ANNOUNCEMENT_ONLY", "SYLLABUS_ONLY", "STUDY_SPECIFICATION"] as const)(
  "allows %s without inventing prompts", coverage => {
    validateSchoolPrompts(coverage, []);
    expect(() => validateSchoolPrompts(coverage, ["fixture"])).toThrow(/supplied/);
  },
);

it.each(["ASSIGNED_PROMPTS", "ACTUAL_ASSESSMENT"] as const)(
  "accepts supplied text and rejects blank items for %s", coverage => {
    validateSchoolPrompts(coverage, ["fixture"]);
    expect(() => validateSchoolPrompts(coverage, ["fixture", "  "])).toThrow(/Blank/);
  },
);
