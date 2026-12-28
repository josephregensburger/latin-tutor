import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { matchesAllTranslations, matchesAcceptedTranslation } from "../grading/answers";
import { schoolCitationRoles } from "../latin/principal-part";
import { normalizeLatinSpelling } from "../latin/word-form";
import { vocabularyFields } from "../vocabulary/fields";
import { alternatives, readWorksheet, type ReviewedRow } from "./worksheet";

const sequence = (count: number) =>
  Array.from({ length: count }, (_, index) => String(index + 1).padStart(2, "0"));
const pronouns = sequence(20).map((number) => "A" + number);
const positions = sequence(14);
const reverse = positions.flatMap((number) =>
  ["01", "02", "03", "08", "10"].includes(number)
    ? ["C" + number + "a", "C" + number + "b"]
    : ["C" + number + "a"],
);
const pairs = sequence(5).flatMap((number) => ["D" + number + "a", "D" + number + "b"]);
const ids = [
  ...pronouns,
  ...positions.map((number) => "B" + number),
  ...reverse,
  ...pairs,
  ...sequence(13)
    .slice(5)
    .map((number) => "D" + number),
];

interface PacketEntry {
  ordinal: number;
  lemma: string;
  classification: {
    partOfSpeech: string;
    gender?: string;
    numberRestriction?: Parameters<typeof schoolCitationRoles>[1];
  };
  parts: { role: string; text: string }[];
  senses: { glosses: string[] }[];
}

function glosses(entry: PacketEntry) {
  return entry.senses.flatMap((sense) => sense.glosses);
}

const enabled = process.env.LATIN_GOLDEN === "1";
describe.runIf(enabled)("private R1 review", () => {
  let rows: Map<string, ReviewedRow>;
  let entries: PacketEntry[];
  function row(id: string) {
    const result = rows.get(id);
    if (!result) throw new Error("Missing " + id);
    return result;
  }
  beforeAll(() => {
    const worksheet = readFileSync(
      "../latin-tutor-private/golden-answers-r1.md",
      "utf8",
    );
    expect(worksheet).toMatch(/^Reviewer — \S+/m);
    expect(worksheet).toMatch(/^Review date — \S+/m);
    expect(worksheet).toMatch(/^Vocabulary source — \S+/m);
    rows = readWorksheet(worksheet);
    expect([...rows.keys()].sort()).toEqual([...ids].sort());
    const packet = JSON.parse(readFileSync("ingestion/packet-review.json", "utf8"));
    expect(packet.entries).toHaveLength(15);
    entries = packet.entries;
  });

  it.each(positions)(
    "B%s matches exact English alternatives, citation order and gender",
    (number) => {
      const expected = row("B" + number);
      const candidates = entries.filter((entry) => entry.ordinal === Number(number));
      const accepted = alternatives(expected["Accept English"]);
      expect(new Set(candidates.flatMap(glosses))).toEqual(new Set(accepted));
      for (const entry of candidates) {
        const { partOfSpeech, numberRestriction, gender } = entry.classification;
        expect(entry.lemma).toBe(expected["Latin cue"].split(" ")[0]);
        expect(entry.parts.map((part) => part.role)).toEqual(
          schoolCitationRoles(partOfSpeech, numberRestriction),
        );
        expect(entry.parts.map((part) => part.text).join(", ")).toBe(
          expected["Required principal parts"],
        );
        const label = gender
          ? gender[0].toLowerCase() + (numberRestriction === "PLURAL_ONLY" ? " pl" : "")
          : "";
        expect(label).toBe(expected.Gender);
      }
    },
  );

  it.each(reverse)(
    "%s round-trips every matching sense to complete Latin citations",
    (id) => {
      const expected = row(id);
      const cue = expected["English cue"];
      const matches = entries.filter((entry) => glosses(entry).includes(cue));
      const citations = matches.map(
        (entry) => entry.parts.map((part) => part.text).join(", ") || entry.lemma,
      );
      expect(new Set(citations)).toEqual(
        new Set(alternatives(expected["Accept Latin"])),
      );
      expect(matches.some((entry) => entry.ordinal === Number(id.slice(1, 3)))).toBe(
        true,
      );
    },
  );

  it.each(pronouns)(
    "%s retains reviewed forms and complete English alternatives",
    (id) => {
      const expected = row(id);
      for (const form of alternatives(expected["Latin form(s)"])) {
        expect(normalizeLatinSpelling(form)).not.toBe("");
      }
      const accepted = alternatives(expected["English translation(s)"]);
      for (const answer of accepted)
        expect(matchesAcceptedTranslation(answer, accepted)).toBe(true);
    },
  );

  // Independent production prompts point back to the reviewed paradigm cells.
  const cells = ["A04", "A05", "A08", "A10", "A16", "A19", "A18", "A20"];
  it.each(pairs)("%s checks shared spelling and rejects the wrong form", (id) => {
    const test = row(id);
    const index = pairs.indexOf(id);
    const correct = normalizeLatinSpelling(test["Expected result(s)"]);
    const other = row(id.slice(0, -1) + (id.endsWith("a") ? "b" : "a"));
    expect(other["Expected result(s)"]).toBe(test["Expected result(s)"]);
    expect(other["Prompt or attempt"]).not.toBe(test["Prompt or attempt"]);
    const forms =
      index < cells.length
        ? alternatives(row(cells[index])["Latin form(s)"])
        : [row("B02")["Required principal parts"].split(",")[0]];
    expect(forms.map(normalizeLatinSpelling)).toContain(correct);
    expect(normalizeLatinSpelling(test.Reject)).not.toBe(correct);
  });
  it.each(["D06", "D07", "D08"])(
    "%s grades the spelling against the reviewed dative",
    (id) => {
      const target = row("D02a")["Expected result(s)"];
      const test = row(id);
      const match =
        normalizeLatinSpelling(test["Prompt or attempt"]) ===
        normalizeLatinSpelling(target);
      expect(match ? "Correct" : "Incorrect").toBe(test["Expected result(s)"]);
    },
  );
  it("D09 keeps unsupported requests distinct from incorrect learner responses", () => {
    const unsupported = row("D09");
    expect(unsupported["Expected result(s)"]).toMatch(/unsupported/i);
    expect(unsupported.Reject).toMatch(/incorrect/i);
  });

  it("D10 preserves distinct irregular and rejected spellings after normalization", () => {
    const irregular = row("D10");
    expect(normalizeLatinSpelling(irregular.Reject)).not.toBe(
      normalizeLatinSpelling(irregular["Expected result(s)"]),
    );
  });

  it("D12 checks the number of separately requested citation fields", () => {
    expect(vocabularyFields.NOUN.answers).toHaveLength(3);
    expect(vocabularyFields.PLURAL_NOUN.answers).toHaveLength(3);
    expect(vocabularyFields.VERB.answers).toHaveLength(4);
  });

  it("D13 requires at least one translation and rejects a mixed-sense response", () => {
    const accepted = alternatives(row("B01")["Accept English"]);
    const other = alternatives(row("B02")["Accept English"]);
    expect(matchesAllTranslations([], accepted)).toBe(false);
    expect(matchesAllTranslations([accepted[0]], accepted)).toBe(true);
    expect(matchesAllTranslations(accepted, accepted)).toBe(true);
    expect(matchesAllTranslations([accepted[0], other[0]], accepted)).toBe(false);
  });

  it("D11 excludes an unlisted translation and the distinct plural sense", () => {
    const accepted = alternatives(row("B01")["Accept English"]);
    expect(alternatives(row("D11")["Expected result(s)"])).toEqual(accepted);
    for (const answer of [
      row("D11").Reject,
      ...alternatives(row("B02")["Accept English"]),
    ]) {
      expect(matchesAcceptedTranslation(answer, accepted)).toBe(false);
    }
  });
});
