import { expect, it } from "vitest";
import { alternatives, readWorksheet } from "./worksheet";

const header =
  "| ID | Pronoun | Case | Latin form(s) | English translation(s) | Reject | State | Notes | Source attribution |";
const synthetic =
  "| A01 | fixture | case | form | one, two;three | | OK | | synthetic |";

it("preserves commas within a reviewed alternative", () => {
  const row = readWorksheet(header + "\n" + synthetic).get("A01")!;
  expect(alternatives(row["English translation(s)"])).toEqual(["one, two", "three"]);
});
it.each([
  ["duplicate identifier", synthetic + "\n" + synthetic],
  ["held row", synthetic.replace("OK", "HOLD")],
  ["missing source", synthetic.replace("synthetic", "")],
  ["blank answer", synthetic.replace("form", "")],
  ["shifted columns", synthetic + " extra |"],
])("rejects a synthetic worksheet with %s", (_, line) => {
  expect(() => readWorksheet(header + "\n" + line)).toThrow();
});
it.each(["one:two", "one;", ";two"])("rejects malformed alternatives %s", (value) => {
  expect(() => alternatives(value)).toThrow();
});
