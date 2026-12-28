/** Learn steps are acknowledged separately and never scored. */
export type QuizMode = "GUIDED" | "INDEPENDENT" | "EXAM";

export type QuizTask =
  | "LATIN_TO_ENGLISH"
  | "ENGLISH_TO_LATIN"
  | "PRINCIPAL_PART"
  | "PRODUCE_FORM"
  | "IDENTIFY_CASE"
  | "PARSE_FORM";

export interface QuizRequest {
  readonly tasks: readonly [QuizTask, ...QuizTask[]];
  readonly mode: QuizMode;
  readonly count: number;
  readonly seed: string;
  readonly generatorVersion: string;
}

export interface AnswerPolicy {
  readonly answerPolicyKey: string;
  readonly answerPolicyVersion: number;
}

export interface QuizDemand {
  readonly competencyId: bigint;
  readonly cognitiveLevel:
    "REMEMBER" | "UNDERSTAND" | "APPLY" | "ANALYZE" | "EVALUATE" | "CREATE";
  readonly knowledgeType: "FACTUAL" | "CONCEPTUAL" | "PROCEDURAL" | "METACOGNITIVE";
}

/** One answerable target. Each accepted string is a complete alternative. */
export type QuizCandidate = AnswerPolicy & {
  readonly candidateKey: string;
  readonly task: QuizTask;
  readonly templateKey: string;
  readonly templateVersion: number;
  readonly sourceReference: string;
  readonly schoolItemId?: bigint;
  readonly prompt: string;
  readonly explanation: string | null;
  readonly acceptedAnswers: readonly [string, ...string[]];
  readonly demands: readonly QuizDemand[];
} & (
    | { readonly lexemeId: bigint; readonly wordFormId?: bigint }
    | { readonly lexemeId?: never; readonly wordFormId?: never }
  );

/** Server-only frozen content. Assign permanent item IDs during persistence. */
export type QuizItem = QuizCandidate & {
  readonly ordinal: number;
  readonly mode: QuizMode;
  readonly seed: string;
  readonly generatorVersion: string;
};

export type StoredQuizItem = QuizItem & { readonly itemId: bigint };

/** Allowlist for display before submission. Never spread a stored item into a response. */
export type QuizPrompt = Pick<StoredQuizItem, "itemId" | "ordinal" | "mode" | "prompt">;
