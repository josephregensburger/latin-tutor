import type { AnswerPolicy, StoredQuizItem } from "../exercises/quiz";

/** Same response shape as recordPracticeResponse. A missing response is not unsure. */
export type QuizSubmission = {
  readonly itemId: bigint;
  readonly confidence?: "CONFIDENT" | "UNCERTAIN" | null;
} & (
  | { readonly unsure: true; readonly answer: null }
  | { readonly unsure: false; readonly answer: string }
);

export interface QuizPolicyRegistry {
  /** Resolve the exact saved version. Never substitute a newer policy. */
  resolve(
    policy: AnswerPolicy,
  ): ((answer: string, accepted: readonly string[]) => boolean) | null;
}

export type QuizOutcome =
  | { readonly status: "CORRECT"; readonly correct: true }
  | { readonly status: "INCORRECT"; readonly correct: false }
  | { readonly status: "UNSURE" | "UNANSWERED"; readonly correct: null }
  | { readonly status: "UNGRADABLE"; readonly correct: null; readonly reason: string };

export interface QuizResponseEvidence {
  readonly item: StoredQuizItem;
  readonly submission: QuizSubmission | null;
  readonly hintsUsed: number;
}

export interface QuizItemScore {
  readonly itemId: bigint;
  readonly outcome: QuizOutcome;
  readonly confidence: QuizSubmission["confidence"];
  readonly hintsUsed: number;
}

/** Server-side counts. No weighting, mastery inference or percentage policy implied. */
export type QuizSummary = Readonly<Record<QuizOutcome["status"], number>>;

export interface QuizScore {
  readonly items: readonly QuizItemScore[];
  readonly summary: QuizSummary;
}

export type QuizFeedback =
  | { readonly status: "WITHHELD" }
  | {
      readonly status: "AVAILABLE";
      readonly outcome: QuizOutcome;
      readonly explanation: string | null;
      readonly acceptedAnswers: readonly string[];
    };

export class QuizScorerNotImplementedError extends Error {
  constructor(method: keyof QuizScorer) {
    super(`QuizScorer.${method} is not implemented`);
    this.name = "QuizScorerNotImplementedError";
  }
}

/** Score authorized snapshots only. Ownership, submission and persistence stay in the API. */
export class QuizScorer {
  private readonly policies: QuizPolicyRegistry;

  constructor(policies: QuizPolicyRegistry) {
    this.policies = policies;
  }

  /** Compare a nonblank answer with frozen variants using the saved policy.
   * Missing policy or unusable key yields UNGRADABLE, never INCORRECT.
   */
  async evaluateAnswer(
    item: StoredQuizItem,
    answer: string,
  ): Promise<Extract<QuizOutcome, { status: "CORRECT" | "INCORRECT" | "UNGRADABLE" }>> {
    void [item, answer];
    throw new QuizScorerNotImplementedError("evaluateAnswer");
  }

  /** Reject mismatched IDs and invalid submissions. Preserve explicit unsure,
   * missing responses, confidence and assistance independently of correctness.
   */
  async scoreItem(evidence: QuizResponseEvidence): Promise<QuizItemScore> {
    void evidence;
    throw new QuizScorerNotImplementedError("scoreItem");
  }

  /** Score one assessment in ordinal order, including unanswered items.
   * Reject duplicate item IDs or ordinals. Keep the result server-side.
   */
  async scoreQuiz(evidence: readonly QuizResponseEvidence[]): Promise<QuizScore> {
    void evidence;
    throw new QuizScorerNotImplementedError("scoreQuiz");
  }

  /** Count each unique item once in its own outcome category. */
  async summarize(items: readonly QuizItemScore[]): Promise<QuizSummary> {
    void items;
    throw new QuizScorerNotImplementedError("summarize");
  }

  /** Check item identity. Withhold unanswered feedback and all Exam feedback
   * until server-confirmed completion. Never reveal a disputed answer key.
   */
  async feedbackFor(
    item: StoredQuizItem,
    score: QuizItemScore,
    assessmentComplete: boolean,
  ): Promise<QuizFeedback> {
    void [item, score, assessmentComplete];
    throw new QuizScorerNotImplementedError("feedbackFor");
  }
}
