export const vocabularyFields = {
  NOUN: {
    label: "Noun",
    answers: ["Nominative singular", "Genitive singular", "Gender"],
  },
  PLURAL_NOUN: {
    label: "Plural noun",
    answers: ["Nominative plural", "Genitive plural", "Gender"],
  },
  INDECLINABLE_NOUN: {
    label: "Indeclinable noun",
    answers: ["Latin word", "Gender"],
  },
  ADVERB: {
    label: "Adverb",
    answers: ["Latin adverb"],
  },
  CONJUNCTION: {
    label: "Conjunction",
    answers: ["Latin conjunction"],
  },
  ADJECTIVE: {
    label: "Adjective",
    answers: ["Masculine nominative singular", "Feminine nominative singular", "Neuter nominative singular"],
  },
  ONE_TERMINATION_ADJECTIVE: {
    label: "Adjective (one termination)",
    answers: ["Nominative singular (all genders)", "Genitive singular"],
  },
  TWO_TERMINATION_ADJECTIVE: {
    label: "Adjective (two terminations)",
    answers: ["Masculine / feminine nominative singular", "Neuter nominative singular"],
  },
  VERB: {
    label: "Verb",
    answers: [
      "Present active indicative (1st-person singular)",
      "Present active infinitive",
      "Perfect active indicative (1st-person singular)",
      "Perfect passive participle",
    ],
  },
};

export type VocabularyKind = keyof typeof vocabularyFields;

export function isVocabularyKind(value: unknown): value is VocabularyKind {
  return typeof value === "string" && Object.hasOwn(vocabularyFields, value);
}

export const maxQuestions = 100;
export const maxAnswerLength = 120;

export function normalizeAnswer(value: string, isGender: boolean) {
  const normalized = value.normalize("NFD").replace(/\u0304/g, "").normalize("NFC")
    .trim().toLowerCase().replace(/\s+/g, " ");
  if (!isGender) return normalized;
  switch (normalized) {
    case "m":
    case "m.": return "masculine";
    case "f":
    case "f.": return "feminine";
    case "n":
    case "n.": return "neuter";
    default: return normalized;
  }
}
