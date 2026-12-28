// Test-only reader for the four simple Markdown tables in the private R1 worksheet.
const headers = [
  "ID|Pronoun|Case|Latin form(s)|English translation(s)|Reject|State|Notes|Source attribution",
  "ID|Latin cue|Accept English|Required principal parts|Reject|State|Notes|Gender|Cognate clue|Source attribution",
  "ID|English cue|Accept Latin|Reject|State|Notes|Source attribution",
  "ID|Check|Prompt or attempt|Expected result(s)|Reject|State|Notes|Source attribution",
];

export type ReviewedRow = Record<string, string>;

export function readWorksheet(markdown: string) {
  const rows = new Map<string, ReviewedRow>();
  let columns: string[] = [];
  let section = -1;
  const issues: string[] = [];
  for (const line of markdown.split(/\r?\n/)) {
    if (!line.trim().startsWith("|")) continue;
    const cells = line
      .trim()
      .slice(1, -1)
      .split("|")
      .map((cell) => cell.trim());
    const id = cells[0];
    if (!line.trim().endsWith("|")) throw new Error("Missing closing table delimiter");
    if (id === "ID") {
      section++;
      if (cells.join("|") !== headers[section])
        throw new Error("Unexpected worksheet header " + (section + 1));
      columns = cells;
      continue;
    }
    if (cells.every((cell) => /^-{3,}$/.test(cell))) continue;
    if (
      !/^[ABCD]\d{2}[ab]?$/.test(id) ||
      id[0] !== "ABCD"[section] ||
      cells.length !== columns.length
    ) {
      throw new Error("Malformed worksheet row in table " + (section + 1));
    }
    const row: ReviewedRow = Object.fromEntries(
      columns.map((column, index) => [column, cells[index]]),
    );
    if (rows.has(id)) issues.push(id + " duplicate");
    if (row.State !== "OK" || !row["Source attribution"])
      issues.push(id + " missing approval or source");
    // D13 records a translation policy in the prompt column only.
    if (
      !cells[1] ||
      !cells[2] ||
      ((section === 0 || (section === 3 && id !== "D13")) && !cells[3]) ||
      (section === 0 && !cells[4])
    ) {
      issues.push(id + " missing cue or answer");
    }
    rows.set(id, row);
  }
  if (issues.length) throw new Error(issues.join(", "));
  return rows;
}

export function alternatives(value: string) {
  const answers = value.split(";").map((answer) => answer.trim());
  if (answers.some((answer) => !answer || answer.includes(":")))
    throw new Error("Invalid answer delimiter or empty alternative");
  return answers;
}
