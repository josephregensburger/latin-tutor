type LearningStep = {
  ordinal: number;
  mode: "LEARN" | "GUIDED" | "INDEPENDENT" | "EXAM";
  instruction: string | null;
  templateKey: string | null;
  templateVersion: number | null;
};

// Proposed readiness check for a single activity revision. Review of the
// enclosing activity and its competency links remains a separate requirement.
export function prepareLearningSteps(
  steps: readonly LearningStep[],
  isReviewedTemplate: (key: string, version: number) => boolean,
): LearningStep[] {
  if (!steps.length) throw new Error("No learning steps");
  const ordered = [...steps].sort((a, b) => a.ordinal - b.ordinal);
  for (const [index, step] of ordered.entries()) {
    const { ordinal, mode, instruction, templateKey, templateVersion } = step;
    if (!Number.isSafeInteger(ordinal) || ordinal < 1 || ordered[index - 1]?.ordinal === ordinal) {
      throw new Error("Step positions must be positive and unique");
    }
    if (mode === "LEARN") {
      if (!instruction?.trim() || templateKey !== null || templateVersion !== null) {
        throw new Error("Learn requires instructional text only");
      }
    } else if (mode === "GUIDED" || mode === "INDEPENDENT" || mode === "EXAM") {
      if (instruction !== null || !templateKey?.trim() || templateVersion === null ||
          !Number.isSafeInteger(templateVersion) || templateVersion < 1 ||
          !isReviewedTemplate(templateKey, templateVersion)) {
        throw new Error("Practice requires a reviewed template revision");
      }
    } else {
      throw new Error("Unsupported learning mode");
    }
  }
  return ordered;
}
