/** Normalize spacing and case while preserving punctuation for human review. */
export function normalizeAnswer(answer: string): string {
  return answer.trim().replace(/\s+/g, " ").toLocaleLowerCase("en");
}

/** Compare against reviewed translations; semantic equivalence remains a human decision. */
export function matchesAcceptedTranslation(
  answer: string,
  accepted: readonly string[],
): boolean {
  const normalized = normalizeAnswer(answer);
  return (
    normalized.length > 0 &&
    accepted.some((candidate) => normalizeAnswer(candidate) === normalized)
  );
}

/** Each element is a complete response. Commas can belong to one translation. */
export function matchesAllTranslations(
  submitted: readonly string[],
  accepted: readonly string[],
): boolean {
  return (
    submitted.length > 0 &&
    submitted.every((answer) => matchesAcceptedTranslation(answer, accepted))
  );
}
