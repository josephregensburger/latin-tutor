import type { LexemeIdentity } from "../contracts/lexical/lexeme";
import type { VocabularyEntry } from "../contracts/vocabulary/import";
import { normalizeLatinLemma } from "../latin/word-form";

export type IncomingIdentity = Pick<
  VocabularyEntry,
  "lexemeKey" | "lemma" | "classification" | "inherentFeatures"
>;

// Supply verified associations from the repository, never from the incoming file.
export type VerifiedLexemeMapping = {
  sourceKey: string;
  lexemeKey: string;
  sourceLemma: string;
  reviewedLemma: string;
  lexemeId: bigint;
};

type ConflictReason =
  | "MULTIPLE_MAPPINGS"
  | "MISSING_TARGET"
  | "SOURCE_LEMMA_CHANGED"
  | "CANONICAL_LEMMA_CHANGED"
  | "PART_OF_SPEECH_CHANGED"
  | "MORPHOLOGY_DISAGREES";

type Candidate = {
  lexemeId: bigint;
  exactSpelling: boolean;
  morphology: "AGREES" | "DIFFERS" | "UNKNOWN";
};

export type LexemeResolution =
  | { status: "MATCHED"; lexemeId: bigint }
  | { status: "NEW" }
  | { status: "REVIEW" | "AMBIGUOUS"; candidates: Candidate[] }
  | { status: "CONFLICT"; reason: ConflictReason };

function compareMorphology(
  incoming: IncomingIdentity,
  existing: LexemeIdentity,
): Candidate["morphology"] {
  const left = incoming.inherentFeatures.lwnMorphology;
  const right = existing.inherentFeatures.lwnMorphology;
  if (!left || !right) return "UNKNOWN";
  return left === right ? "AGREES" : "DIFFERS";
}

// Supply all search hits and any mapped targets, including unclassified records.
// NEW proposes a creation. MATCHED resolves identity only and authorizes no edits.
export function resolveLexemeIdentity(
  sourceKey: string,
  incoming: IncomingIdentity,
  mappings: readonly VerifiedLexemeMapping[],
  records: readonly LexemeIdentity[],
): LexemeResolution {
  const links = mappings.filter(
    (link) => link.sourceKey === sourceKey && link.lexemeKey === incoming.lexemeKey,
  );
  if (links.length > 1) return { status: "CONFLICT", reason: "MULTIPLE_MAPPINGS" };

  const searchKey = normalizeLatinLemma(incoming.lemma);
  const partOfSpeech = incoming.classification.partOfSpeech;
  const [link] = links;
  if (link) {
    const target = records.find((record) => record.id === link.lexemeId);
    if (!target) return { status: "CONFLICT", reason: "MISSING_TARGET" };
    if (incoming.lemma !== link.sourceLemma) {
      return { status: "CONFLICT", reason: "SOURCE_LEMMA_CHANGED" };
    }
    if (
      target.lemma !== link.reviewedLemma ||
      normalizeLatinLemma(target.lemma) !== searchKey
    ) {
      return { status: "CONFLICT", reason: "CANONICAL_LEMMA_CHANGED" };
    }
    if (target.partOfSpeech !== partOfSpeech) {
      return { status: "CONFLICT", reason: "PART_OF_SPEECH_CHANGED" };
    }
    if (compareMorphology(incoming, target) === "DIFFERS") {
      return { status: "CONFLICT", reason: "MORPHOLOGY_DISAGREES" };
    }
    return { status: "MATCHED", lexemeId: target.id };
  }

  const candidates = new Map<bigint, Candidate>();
  for (const record of records) {
    if (
      record.partOfSpeech !== partOfSpeech ||
      normalizeLatinLemma(record.lemma) !== searchKey
    )
      continue;
    candidates.set(record.id, {
      lexemeId: record.id,
      exactSpelling: record.lemma === incoming.lemma,
      morphology: compareMorphology(incoming, record),
    });
  }

  if (!candidates.size) return { status: "NEW" };
  return {
    status: candidates.size === 1 ? "REVIEW" : "AMBIGUOUS",
    candidates: [...candidates.values()].sort((a, b) =>
      a.lexemeId < b.lexemeId ? -1 : a.lexemeId > b.lexemeId ? 1 : 0,
    ),
  };
}
