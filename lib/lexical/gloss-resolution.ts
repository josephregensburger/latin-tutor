import type { LexicalGloss } from "../contracts/lexical/lexical-sense";
import type { IncomingSense, SenseResolution } from "./sense-resolution";

type StoredGloss = Pick<
  LexicalGloss,
  "id" | "senseId" | "languageCode" | "gloss" | "reviewStatus"
>;
type IncomingGloss = Extract<IncomingSense, { glosses: unknown }>["glosses"][number];

type GlossDecision =
  | { status: "MATCHED"; glossId: bigint; reviewStatus: StoredGloss["reviewStatus"] }
  | { status: "REVIEW"; candidateIds: bigint[] }
  | { status: "NEW" }
  | { status: "BLOCKED"; reason: "UNDETERMINED_LANGUAGE" };

export type GlossResolution =
  | { status: "BLOCKED"; reason: "UNRESOLVED_SENSE" | "LEGACY_GLOSS" }
  | {
      status: "RESOLVED";
      senseId: bigint;
      glosses: Array<{ glossKey: string } & GlossDecision>;
    };

// Only a review hint. Preserve accents and words, including infinitive markers.
// Never use these comparisons to accept answers or overwrite course wording.
function reviewKey(text: string) {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\p{P}\s]+/gu, " ")
    .trim();
}

function compareGloss(
  incoming: IncomingGloss,
  records: readonly StoredGloss[],
): GlossDecision {
  if (incoming.languageCode === "und") {
    return { status: "BLOCKED", reason: "UNDETERMINED_LANGUAGE" };
  }

  const sameLanguage = records.filter(
    (record) => record.languageCode === incoming.languageCode,
  );
  const exact = sameLanguage.find((record) => record.gloss === incoming.gloss);
  if (exact) {
    return { status: "MATCHED", glossId: exact.id, reviewStatus: exact.reviewStatus };
  }

  const key = reviewKey(incoming.gloss);
  const candidateIds = sameLanguage
    .filter((record) => reviewKey(record.gloss) === key)
    .map((record) => record.id)
    .sort((left, right) => (left < right ? -1 : left > right ? 1 : 0));
  return candidateIds.length ? { status: "REVIEW", candidateIds } : { status: "NEW" };
}

// Resolve a complete validated sense so callers cannot silently pair a new
// translation with a previously reviewed source fingerprint.
export function resolveGlosses(
  parent: SenseResolution,
  incoming: IncomingSense,
  records: readonly StoredGloss[],
): GlossResolution {
  if (parent.status !== "MATCHED") {
    return { status: "BLOCKED", reason: "UNRESOLVED_SENSE" };
  }
  if (!("glosses" in incoming)) {
    return { status: "BLOCKED", reason: "LEGACY_GLOSS" };
  }

  const members = records.filter((record) => record.senseId === parent.senseId);
  return {
    status: "RESOLVED",
    senseId: parent.senseId,
    glosses: incoming.glosses.map((item) => ({
      glossKey: item.glossKey,
      ...compareGloss(item, members),
    })),
  };
}
