import { expect, it } from "vitest";
import {
  principalPartV1,
  type PrincipalPartRole,
} from "../contracts/lexical/principal-part";
import { isSchoolCitationEligible } from "./principal-part";

const role: PrincipalPartRole = {
  id: BigInt(1),
  languageCode: "la",
  partOfSpeech: "NOUN",
  code: "GENITIVE_SINGULAR",
  description: "Synthetic",
};
const part = principalPartV1.parse({
  languageCode: "la",
  partOfSpeech: "NOUN",
  lexemeId: BigInt(2),
  roleId: role.id,
  ordinal: 2,
  citationText: "-fixture",
  wordFormId: null,
  availability: "PRESENT",
  reviewStatus: "APPROVED",
  sources: [{ sourceDocumentId: null, sourceReference: "fixture:1" }],
});

it("allows reviewed abbreviated citations without a linked form", () => {
  expect(isSchoolCitationEligible(part, role, "BOTH")).toBe(true);
  expect(part.citationText).toBe("-fixture");
});

it.each([
  ["NOUN", 1, "NOMINATIVE_SINGULAR"],
  ["NOUN", 2, "GENITIVE_SINGULAR"],
  ["VERB", 1, "PRESENT_ACTIVE_INDICATIVE_1SG"],
  ["VERB", 2, "PRESENT_ACTIVE_INFINITIVE"],
  ["VERB", 3, "PERFECT_ACTIVE_INDICATIVE_1SG"],
  ["VERB", 4, "PERFECT_PASSIVE_PARTICIPLE"],
] as const)("checks school order for %s %i %s", (partOfSpeech, ordinal, code) => {
  const citation = { ...part, partOfSpeech, ordinal };
  const definition = { ...role, partOfSpeech, code };
  expect(isSchoolCitationEligible(citation, definition, "BOTH")).toBe(true);
  expect(
    isSchoolCitationEligible({ ...citation, ordinal: ordinal + 1 }, definition, "BOTH"),
  ).toBe(false);
});

it.each(["UNKNOWN", "UNAVAILABLE", "NOT_APPLICABLE"])(
  "retains %s without offering a prompt",
  (availability) => {
    const missing = principalPartV1.parse({
      ...part,
      availability,
      citationText: null,
      wordFormId: null,
    });
    expect(isSchoolCitationEligible(missing, role, "BOTH")).toBe(false);
    expect(
      principalPartV1.safeParse({ ...missing, citationText: "fixture" }).success,
    ).toBe(false);
    expect(
      principalPartV1.safeParse({ ...missing, wordFormId: BigInt(3) }).success,
    ).toBe(false);
  },
);

it("rejects missing text and excludes unverified or mismatched citations", () => {
  expect(principalPartV1.safeParse({ ...part, citationText: null }).success).toBe(
    false,
  );
  expect(isSchoolCitationEligible({ ...part, sources: [] }, role, "BOTH")).toBe(false);
  expect(
    isSchoolCitationEligible({ ...part, reviewStatus: "PENDING" }, role, "BOTH"),
  ).toBe(false);
  expect(
    isSchoolCitationEligible({ ...part, reviewStatus: "REJECTED" }, role, "BOTH"),
  ).toBe(false);
  expect(isSchoolCitationEligible(part, { ...role, id: BigInt(5) }, "BOTH")).toBe(
    false,
  );
  expect(isSchoolCitationEligible(part, { ...role, languageCode: "xx" }, "BOTH")).toBe(
    false,
  );
});

it.each([
  [1, "NOMINATIVE_PLURAL", "NOMINATIVE_SINGULAR"],
  [2, "GENITIVE_PLURAL", "GENITIVE_SINGULAR"],
] as const)(
  "checks number and position for noun citation %i %s",
  (ordinal, plural, singular) => {
    const citation = { ...part, ordinal };
    const pluralRole = { ...role, code: plural };
    const singularRole = { ...role, code: singular };
    expect(isSchoolCitationEligible(citation, pluralRole, "PLURAL_ONLY")).toBe(true);
    expect(
      isSchoolCitationEligible(
        { ...citation, ordinal: 3 - ordinal },
        pluralRole,
        "PLURAL_ONLY",
      ),
    ).toBe(false);
    expect(isSchoolCitationEligible(citation, singularRole, "PLURAL_ONLY")).toBe(false);
    for (const restriction of ["BOTH", "SINGULAR_ONLY"] as const) {
      expect(isSchoolCitationEligible(citation, singularRole, restriction)).toBe(true);
      expect(isSchoolCitationEligible(citation, pluralRole, restriction)).toBe(false);
    }
    expect(isSchoolCitationEligible(citation, singularRole)).toBe(false);
    expect(isSchoolCitationEligible(citation, pluralRole)).toBe(false);
  },
);
