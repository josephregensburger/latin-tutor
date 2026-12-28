import type {
  QuizCandidate,
  QuizItem,
  QuizPrompt,
  QuizRequest,
  StoredQuizItem,
} from "./quiz";

/** Supply a reviewed, source-scoped pool. Language rules belong in the provider. */
export interface QuizCandidateSource {
  loadCandidates(request: QuizRequest): Promise<readonly QuizCandidate[]>;
}

export interface QuizExclusion {
  readonly candidateKey: string;
  readonly reason: string;
}

export type QuizGenerationResult =
  | {
      readonly status: "GENERATED";
      readonly items: readonly QuizItem[];
      readonly exclusions: readonly QuizExclusion[];
    }
  | {
      readonly status: "INSUFFICIENT_COVERAGE";
      readonly available: number;
      readonly exclusions: readonly QuizExclusion[];
    }
  | { readonly status: "INVALID_REQUEST" | "UNSUPPORTED"; readonly reason: string };

export class QuizGeneratorNotImplementedError extends Error {
  constructor(method: keyof QuizGenerator) {
    super(`QuizGenerator.${method} is not implemented`);
    this.name = "QuizGeneratorNotImplementedError";
  }
}

/** Stateless generation over a supplied curriculum scope. No learner writes. */
export class QuizGenerator {
  private readonly source: QuizCandidateSource;

  constructor(source: QuizCandidateSource) {
    this.source = source;
  }

  /** Validate count, seed and version, load reviewed candidates, then select and
   * snapshot exactly count items. Report shortfalls instead of silently padding.
   */
  async generateQuiz(request: QuizRequest): Promise<QuizGenerationResult> {
    void request;
    throw new QuizGeneratorNotImplementedError("generateQuiz");
  }

  /** Reject missing evidence, unsupported tasks and unresolved or disputed keys.
   * Hidden source identity must never narrow answers for an ambiguous visible cue.
   */
  async validateCandidate(
    candidate: QuizCandidate,
    request: QuizRequest,
  ): Promise<QuizExclusion | null> {
    void [candidate, request];
    throw new QuizGeneratorNotImplementedError("validateCandidate");
  }

  /** Sample at most count eligible items without replacement. Use stable keys
   * before seeded sampling so reader order cannot change the generated quiz.
   */
  async selectCandidates(
    eligible: readonly QuizCandidate[],
    request: QuizRequest,
  ): Promise<readonly QuizCandidate[]> {
    void [eligible, request];
    throw new QuizGeneratorNotImplementedError("selectCandidates");
  }

  /** Freeze a one-based item, including variants, demands, versions and provenance. */
  async snapshotItem(
    candidate: QuizCandidate,
    request: QuizRequest,
    ordinal: number,
  ): Promise<QuizItem> {
    void [candidate, request, ordinal];
    throw new QuizGeneratorNotImplementedError("snapshotItem");
  }

  /** Project only the public prompt fields after the caller authorizes access. */
  async presentPrompt(item: StoredQuizItem): Promise<QuizPrompt> {
    void item;
    throw new QuizGeneratorNotImplementedError("presentPrompt");
  }
}
