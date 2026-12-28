import type { WordForm } from "../contracts/lexical/word-form";
import type { LexicalGloss, LexicalSense } from "../contracts/lexical/lexical-sense";

type RecallScope =
  | { kind: "independent" }
  | {
      kind: "curriculum";
      selections: readonly {
        senseId: bigint;
        glossIds: readonly bigint[];
      }[];
    };

// Supply selections for one curriculum member. An empty selection grants nothing.
export function eligibleRecallGlosses(
  sense: LexicalSense,
  glosses: readonly LexicalGloss[],
  languageCode: string,
  scope: RecallScope,
): LexicalGloss[] {
  if (
    sense.reviewStatus !== "APPROVED" ||
    !sense.sources.length ||
    languageCode === "und"
  ) {
    return [];
  }

  const selection =
    scope.kind === "curriculum"
      ? scope.selections.find((item) => item.senseId === sense.id)
      : undefined;
  if (scope.kind === "curriculum" && !selection) return [];

  return glosses.filter(
    (gloss) =>
      gloss.senseId === sense.id &&
      gloss.reviewStatus === "APPROVED" &&
      gloss.sources.length > 0 &&
      gloss.languageCode === languageCode &&
      (!selection || selection.glossIds.includes(gloss.id)),
  );
}

// Review is a prerequisite. The exercise must still validate the requested
// morphology and decide which spellings and analyses its answer policy accepts.
export function approvedWordFormCandidates(
  lexemeId: bigint,
  forms: readonly WordForm[],
): WordForm[] {
  return forms.filter(
    (form) => form.lexemeId === lexemeId && form.reviewStatus === "APPROVED",
  );
}
