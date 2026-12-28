import type { WordFormFeatures } from "../contracts/latin/lexical";
import type { LexicalEntryReader } from "../contracts/lexical/lexical-entry-reader";
import type { PrincipalPart } from "../contracts/lexical/principal-part";
import type { WordForm } from "../contracts/lexical/word-form";
import type {
  WordFormReader,
  WordFormSearchCriteria,
} from "../contracts/lexical/word-form-reader";

export type LatinCase = NonNullable<WordFormFeatures["Case"]>;
export type MatchMode = NonNullable<WordFormSearchCriteria["matchMode"]>;

export interface InflectionRequest {
  readonly lexemeId: bigint;
  readonly features: Readonly<WordFormFeatures>;
}

/** Rule output has no database ID until persisted and independently reviewed. */
export type MorphologicalForm =
  | { origin: "STORED"; form: WordForm }
  | {
      origin: "RULE";
      form: InflectionRequest & { surfaceForm: string };
      ruleId: string;
      ruleVersion: string;
    };

/** Multiple spellings of one answer belong together. Distinct readings are ambiguous. */
export type MorphologyResult<T> =
  | { status: "FOUND"; value: T }
  | { status: "AMBIGUOUS"; alternatives: readonly [T, T, ...T[]] }
  | { status: "NOT_FOUND" }
  | { status: "INVALID_FEATURES" | "UNSUPPORTED"; reason: string };

export type Inflections = readonly [MorphologicalForm, ...MorphologicalForm[]];

export interface ParadigmCell {
  readonly features: Readonly<WordFormFeatures>;
  readonly result: MorphologyResult<Inflections>;
}

export interface PhraseAnalysis {
  readonly complement: MorphologicalForm;
  readonly governedCase: LatinCase;
  readonly prepositionId: bigint;
  readonly senseId: bigint;
  readonly placement: "BEFORE" | "AFTER" | "ATTACHED";
}

export class MorphologyNotImplementedError extends Error {
  constructor(method: keyof MorphologyEngine) {
    super(`MorphologyEngine.${method} is not implemented`);
    this.name = "MorphologyNotImplementedError";
  }
}

/**
 * Latin-only M2.3 boundary. Inject readers or test doubles, never a database client.
 * Only use reviewed evidence for practice. Do not grade, translate or select prompts.
 * NOT_FOUND means a supported lookup had no match. UNSUPPORTED means coverage is
 * missing. INVALID_FEATURES means the request contradicts the lexical constraints.
 */
export class MorphologyEngine {
  private readonly forms: WordFormReader;
  private readonly entries: LexicalEntryReader;

  constructor(forms: WordFormReader, entries: LexicalEntryReader) {
    this.forms = forms;
    this.entries = entries;
  }

  /** Return approved stored forms matching every supplied feature, in stable order. */
  async lookupForms(request: InflectionRequest): Promise<readonly WordForm[]> {
    void request;
    throw new MorphologyNotImplementedError("lookupForms");
  }

  /** Produce one grammatical cell. Respect number restrictions and retain variants. */
  async inflect(request: InflectionRequest): Promise<MorphologyResult<Inflections>> {
    void request;
    throw new MorphologyNotImplementedError("inflect");
  }

  /** Exhaust all search pages. Preserve distinct parses and original spellings.
   * Default to EXACT. Normalized hits are candidates, never automatic grading decisions.
   */
  async analyze(
    surfaceForm: string,
    matchMode: MatchMode = "EXACT",
  ): Promise<MorphologyResult<MorphologicalForm>> {
    void [surfaceForm, matchMode];
    throw new MorphologyNotImplementedError("analyze");
  }

  /** Enumerate supported cells in school order, optionally restricted by features.
   * Keep separate cells for identical spellings and report missing cells explicitly.
   */
  async paradigm(
    lexemeId: bigint,
    filter: Readonly<WordFormFeatures> = {},
  ): Promise<MorphologyResult<readonly ParadigmCell[]>> {
    void [lexemeId, filter];
    throw new MorphologyNotImplementedError("paradigm");
  }

  /** Return the allowed cases for one prepositional sense in word-form notation. */
  async governedCases(
    prepositionId: bigint,
    senseId: bigint,
  ): Promise<MorphologyResult<readonly LatinCase[]>> {
    void [prepositionId, senseId];
    throw new MorphologyNotImplementedError("governedCases");
  }

  /** Resolve a preposition and complement, including attached cum. Preserve
   * all compatible sense/case pairs when the phrase cannot disambiguate them.
   */
  async analyzePhrase(
    phrase: string,
    matchMode: MatchMode = "EXACT",
  ): Promise<MorphologyResult<PhraseAnalysis>> {
    void [phrase, matchMode];
    throw new MorphologyNotImplementedError("analyzePhrase");
  }

  /** Check agreement on the requested dimensions. Missing evidence is not disagreement. */
  async checkAgreement(
    left: InflectionRequest,
    right: InflectionRequest,
    dimensions: readonly ("Case" | "Number" | "Gender" | "Person")[],
  ): Promise<MorphologyResult<boolean>> {
    void [left, right, dimensions];
    throw new MorphologyNotImplementedError("checkAgreement");
  }

  /** Return the complete eligible citation sequence using schoolCitationRoles
   * and isSchoolCitationEligible. Never substitute an inferred citation.
   */
  async principalParts(
    lexemeId: bigint,
  ): Promise<MorphologyResult<readonly PrincipalPart[]>> {
    void lexemeId;
    throw new MorphologyNotImplementedError("principalParts");
  }
}
