import type { WordForm } from "../contracts/lexical/word-form";
import type { VocabularyEntry } from "../contracts/vocabulary/import";
import { normalizeLatinSpelling } from "../latin/word-form";
import type { LexemeResolution } from "./identity-resolution";

type IncomingForm = VocabularyEntry["wordForms"][number];

type FormDecision =
  | { status: "MATCHED"; wordFormId: bigint; reviewStatus: WordForm["reviewStatus"] }
  | {
      status: "REVIEW";
      reason: "PROVENANCE" | "UNICODE" | "SPELLING";
      candidateIds: bigint[];
    }
  | { status: "NEW" };

export type WordFormResolution =
  | { status: "BLOCKED"; reason: "UNRESOLVED_LEXEME" }
  | {
      status: "RESOLVED";
      lexemeId: bigint;
      forms: Array<{ formKey: string } & FormDecision>;
    };

function compareForm(
  incoming: IncomingForm,
  candidates: readonly WordForm[],
): FormDecision {
  const exact = candidates.find((form) => form.surfaceForm === incoming.surfaceForm);
  if (exact) {
    if (
      exact.origin !== incoming.origin ||
      exact.sourceReference !== incoming.sourceReference
    ) {
      return { status: "REVIEW", reason: "PROVENANCE", candidateIds: [exact.id] };
    }
    return {
      status: "MATCHED",
      wordFormId: exact.id,
      reviewStatus: exact.reviewStatus,
    };
  }

  if (!candidates.length) return { status: "NEW" };
  const spelling = incoming.surfaceForm.normalize("NFC");
  const equivalent = candidates.filter(
    (form) => form.surfaceForm.normalize("NFC") === spelling,
  );
  const matches = equivalent.length ? equivalent : candidates;
  return {
    status: "REVIEW",
    reason: equivalent.length ? "UNICODE" : "SPELLING",
    candidateIds: matches
      .map((form) => form.id)
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
  };
}

// Inputs come from one validated vocabulary entry and the resolved lexeme.
// Collision groups are for review only. They never define acceptable answers.
export function resolveWordForms(
  parent: LexemeResolution,
  incoming: readonly IncomingForm[],
  stored: readonly WordForm[],
): WordFormResolution {
  if (parent.status !== "MATCHED")
    return { status: "BLOCKED", reason: "UNRESOLVED_LEXEME" };

  function groupKey(form: IncomingForm | WordForm) {
    // Match JSONB equality for the closed scalar feature bundle, independent of key order.
    return JSON.stringify([
      normalizeLatinSpelling(form.surfaceForm),
      Object.entries(form.features).sort(),
    ]);
  }

  const groups = new Map<string, WordForm[]>();
  for (const form of stored) {
    if (form.lexemeId !== parent.lexemeId) continue;
    const key = groupKey(form);
    const group = groups.get(key) ?? [];
    group.push(form);
    groups.set(key, group);
  }
  return {
    status: "RESOLVED",
    lexemeId: parent.lexemeId,
    forms: incoming.map((form) => ({
      formKey: form.formKey,
      ...compareForm(form, groups.get(groupKey(form)) ?? []),
    })),
  };
}
