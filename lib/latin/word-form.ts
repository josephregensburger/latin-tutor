// Shared spelling transform. Search collisions alone never establish answer validity.
export function normalizeLatinSpelling(value: string): string {
  return value.normalize("NFD").replace(/\u0304/g, "").normalize("NFC")
    .trim().toLowerCase().replace(/\s+/g, " ");
}

export function latinWordFormSpelling(surfaceForm: string) {
  const searchForm = normalizeLatinSpelling(surfaceForm);
  if (!searchForm) throw new RangeError("Empty Latin word-form search key");
  return { surfaceForm, searchForm };
}

// Latin WordNet returns uirtus for virtus. Fold only lemma lookup candidates.
export function normalizeLatinLemma(lemma: string): string {
  return normalizeLatinSpelling(lemma).replaceAll("v", "u").replaceAll("j", "i");
}
