type ActivitySource = {
  origin: "DOCUMENT" | "VERBAL" | "MANUAL" | "GENERATED";
  sourceDocumentId: bigint | null;
  sourceLocator: string | null;
} & (
  | { kind: "school"; sourceCode: string | null }
  | { kind: "learning" }
);

// Validate a complete activity after resolving any optional document reference.
export function validateActivitySource(activity: ActivitySource): void {
  const { origin, sourceDocumentId, sourceLocator } = activity;
  if (activity.kind === "school") {
    if (origin === "GENERATED") throw new Error("A school activity cannot be generated");
    if (activity.sourceCode !== null && !activity.sourceCode.trim()) {
      throw new Error("Use null for an unknown school code");
    }
  }
  if (sourceLocator !== null && !sourceLocator.trim()) {
    throw new Error("Use null for an unknown source locator");
  }
  if (sourceDocumentId === null && (origin === "DOCUMENT" || sourceLocator !== null)) {
    throw new Error("A document origin or locator requires a source document");
  }
}

type SchoolCoverage =
  | "ANNOUNCEMENT_ONLY"
  | "SYLLABUS_ONLY"
  | "STUDY_SPECIFICATION"
  | "ASSIGNED_PROMPTS"
  | "ACTUAL_ASSESSMENT";

// Apply to the full set of supplied items, including when coverage changes.
export function validateSchoolPrompts(coverage: SchoolCoverage, prompts: readonly string[]): void {
  if (prompts.length && coverage !== "ASSIGNED_PROMPTS" && coverage !== "ACTUAL_ASSESSMENT") {
    throw new Error("School items require supplied assignments or assessment prompts");
  }
  if (prompts.some(prompt => !prompt.trim())) throw new Error("Blank school prompt");
}
