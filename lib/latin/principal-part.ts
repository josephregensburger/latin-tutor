import type { Lexeme } from "../contracts/lexical/lexeme";
import type {
  PrincipalPart,
  PrincipalPartRole,
} from "../contracts/lexical/principal-part";

// Course order is separate from the open database vocabulary of citation roles.
type NounNumber = Extract<
  Lexeme["classification"],
  { partOfSpeech: "NOUN" }
>["numberRestriction"];

export function schoolCitationRoles(
  partOfSpeech: string,
  numberRestriction?: NounNumber,
): readonly string[] {
  if (partOfSpeech === "NOUN") {
    if (numberRestriction === "PLURAL_ONLY")
      return ["NOMINATIVE_PLURAL", "GENITIVE_PLURAL"];
    if (numberRestriction === "BOTH" || numberRestriction === "SINGULAR_ONLY")
      return ["NOMINATIVE_SINGULAR", "GENITIVE_SINGULAR"];
  }
  if (partOfSpeech === "VERB")
    return [
      "PRESENT_ACTIVE_INDICATIVE_1SG",
      "PRESENT_ACTIVE_INFINITIVE",
      "PERFECT_ACTIVE_INDICATIVE_1SG",
      "PERFECT_PASSIVE_PARTICIPLE",
    ];
  return [];
}

// Citation recall only. A linked form needs its own review for morphology practice.
export function isSchoolCitationEligible(
  part: PrincipalPart,
  role: PrincipalPartRole,
  numberRestriction?: NounNumber,
): part is Extract<PrincipalPart, { availability: "PRESENT" }> {
  return (
    part.availability === "PRESENT" &&
    part.reviewStatus === "APPROVED" &&
    part.sources.length > 0 &&
    part.languageCode === "la" &&
    role.languageCode === part.languageCode &&
    role.partOfSpeech === part.partOfSpeech &&
    role.id === part.roleId &&
    schoolCitationRoles(part.partOfSpeech, numberRestriction)[part.ordinal - 1] ===
      role.code
  );
}
