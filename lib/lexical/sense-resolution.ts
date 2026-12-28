import { createHash } from "node:crypto";
import type { LexicalEntry } from "../contracts/lexical/lexical-entry";
import type {
  VocabularyEntry,
  VocabularyImportV2,
} from "../contracts/vocabulary/import";
import type { LexemeResolution } from "./identity-resolution";

export type IncomingSense =
  | VocabularyEntry["senses"][number]
  | VocabularyImportV2["entries"][number]["senses"][number];

type EntrySense = LexicalEntry["senses"][number];
type StoredSense = Pick<
  EntrySense,
  "id" | "lexemeId" | "label" | "definition" | "reviewStatus"
> & {
  glosses: Pick<EntrySense["glosses"][number], "id" | "languageCode" | "gloss">[];
};
type SourceEntry = { sourceKey: string; lexemeKey: string };

export type VerifiedSenseMapping = SourceEntry & {
  senseKey: string;
  lexemeId: bigint;
  senseId: bigint;
  reviewedEvidence: string;
};

type Candidate = {
  senseId: bigint;
  reviewStatus: StoredSense["reviewStatus"];
  sameLabel: boolean;
  sameDefinition: boolean;
  sharedGlossIds: bigint[];
};

export type SenseResolution =
  | { status: "BLOCKED"; reason: "UNRESOLVED_LEXEME" }
  | { status: "NEW" }
  | { status: "MATCHED"; senseId: bigint }
  | { status: "REVIEW" | "AMBIGUOUS"; candidates: Candidate[] }
  | {
      status: "CONFLICT";
      reason:
        "MULTIPLE_MAPPINGS" | "LEXEME_CHANGED" | "MISSING_TARGET" | "EVIDENCE_CHANGED";
    };

// A change detector for an already reviewed link, never a semantic identifier.
// Exclude citation locations and unrelated translations added by other sources.
export function senseReviewFingerprint(
  incoming: IncomingSense,
  target: Pick<StoredSense, "label" | "definition">,
) {
  const translations =
    "glosses" in incoming
      ? incoming.glosses
          .map((item) => [item.glossKey, item.languageCode, item.gloss])
          .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
      : [[null, null, incoming.gloss]];
  const evidence = [
    "label" in incoming ? incoming.label : null,
    incoming.definition ?? null,
    translations,
    target.label,
    target.definition,
  ];
  return "v1:" + createHash("sha256").update(JSON.stringify(evidence)).digest("hex");
}

function describeCandidate(incoming: IncomingSense, sense: StoredSense): Candidate {
  // Legacy imports do not declare a gloss language. Never infer one here.
  const sharedGlossIds =
    "glosses" in incoming
      ? sense.glosses
          .filter((stored) =>
            incoming.glosses.some(
              (item) =>
                item.languageCode !== "und" &&
                item.languageCode === stored.languageCode &&
                item.gloss.normalize("NFC") === stored.gloss.normalize("NFC"),
            ),
          )
          .map((gloss) => gloss.id)
          .sort(compareIds)
      : [];
  return {
    senseId: sense.id,
    reviewStatus: sense.reviewStatus,
    sameLabel:
      "label" in incoming && !!incoming.label && incoming.label === sense.label,
    sameDefinition: !!incoming.definition && incoming.definition === sense.definition,
    sharedGlossIds,
  };
}

function compareIds(left: bigint, right: bigint) {
  return left < right ? -1 : left > right ? 1 : 0;
}

// Call with validated input, the parent resolution for this source entry,
// trusted mappings, and all senses of the resolved lexeme, including pending ones.
export function resolveSenseIdentity(
  source: SourceEntry,
  parent: LexemeResolution,
  incoming: IncomingSense,
  mappings: readonly VerifiedSenseMapping[],
  senses: readonly StoredSense[],
): SenseResolution {
  if (parent.status !== "MATCHED")
    return { status: "BLOCKED", reason: "UNRESOLVED_LEXEME" };

  const links = mappings.filter(
    (link) =>
      link.sourceKey === source.sourceKey &&
      link.lexemeKey === source.lexemeKey &&
      link.senseKey === incoming.senseKey,
  );
  if (links.length > 1) return { status: "CONFLICT", reason: "MULTIPLE_MAPPINGS" };

  const eligible = senses.filter((sense) => sense.lexemeId === parent.lexemeId);
  const [link] = links;
  if (link) {
    if (link.lexemeId !== parent.lexemeId)
      return { status: "CONFLICT", reason: "LEXEME_CHANGED" };
    const target = eligible.find((sense) => sense.id === link.senseId);
    if (!target) return { status: "CONFLICT", reason: "MISSING_TARGET" };
    if (senseReviewFingerprint(incoming, target) !== link.reviewedEvidence) {
      return { status: "CONFLICT", reason: "EVIDENCE_CHANGED" };
    }
    return { status: "MATCHED", senseId: target.id };
  }

  if (eligible.length === 0) return { status: "NEW" };
  const candidates = eligible
    .map((sense) => describeCandidate(incoming, sense))
    .sort((a, b) => compareIds(a.senseId, b.senseId));
  return { status: candidates.length === 1 ? "REVIEW" : "AMBIGUOUS", candidates };
}
