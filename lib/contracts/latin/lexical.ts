import { z } from "zod";
import { normalizeLatinLemma } from "../../latin/word-form.ts";

export const textField = z
  .string()
  .regex(/\S/, "Blank field")
  .refine((value) => !value.includes("\u0000"), "NUL is unsupported");

// Keep the supplied headword distinct from its search key and citation parts.
export const lemmaV1 = textField
  .refine((value) => value === value.trim(), "Whitespace around lemma")
  .refine((value) => value === value.normalize("NFC"), "Expected NFC spelling")
  .refine((value) => normalizeLatinLemma(value).length > 0, "Empty lemma search key");

export type Lemma = z.infer<typeof lemmaV1>;

// Match the v1 word_form_features_schema_chk vocabulary.
export const wordFormFeaturesV1 = z.strictObject({
  Case: z.enum(["Nom", "Gen", "Dat", "Acc", "Abl", "Voc", "Loc"]).optional(),
  Gender: z.enum(["Masc", "Fem", "Neut", "Com"]).optional(),
  Number: z.enum(["Sing", "Plur", "Dual"]).optional(),
  Person: z.enum(["1", "2", "3"]).optional(),
  Mood: z.enum(["Ind", "Sub", "Imp"]).optional(),
  Tense: z.enum(["Pres", "Imp", "Past", "Pqp", "Fut"]).optional(),
  Aspect: z.enum(["Imp", "Perf", "Prog", "Prosp"]).optional(),
  TraditionalTense: z.enum(["Pres", "Imp", "Fut", "Perf", "Pqp", "FutPerf"]).optional(),
  Voice: z.enum(["Act", "Pass"]).optional(),
  VerbForm: z.enum(["Fin", "Inf", "Part", "Ger", "Gdv", "Sup"]).optional(),
  Degree: z.enum(["Pos", "Cmp", "Sup"]).optional(),
  PronType: z.enum(["Prs", "Dem", "Int", "Rel", "Ind", "Tot", "Neg"]).optional(),
  Reflex: z.enum(["Yes"]).optional(),
  Poss: z.enum(["Yes"]).optional(),
  NumType: z.enum(["Card", "Ord"]).optional(),
});

export type WordFormFeatures = z.infer<typeof wordFormFeaturesV1>;

// Reserve lexical columns, inflectional features and source metadata.
const reservedFeatureNames = new Set([
  "id",
  "lemma",
  "searchlemma",
  "languagecode",
  "partofspeech",
  "classification",
  "inherentfeatures",
  "lexemeid",
  "gloss",
  "definition",
  "reviewstatus",
  "origin",
  "source",
  "sourcekey",
  "sourcereference",
  "sourcedocumentid",
  "sourcelemma",
  "sourcelexemekey",
  "sourcepos",
  "sourcemorphology",
  "externaluri",
  "uri",
  "morpho",
  "morphology",
  "lwnmorphology",
  "lwnuri",
  "pos",
  "government",
  "case",
  "mood",
  "tense",
  "aspect",
  "traditionaltense",
  "voice",
  "verbform",
  "degree",
  "numtype",
  "surfaceform",
  "searchform",
  "wordforms",
  "senses",
  "principalparts",
  "verbframes",
  "lexemekey",
  "gender",
  "number",
  "person",
  "prontype",
  "reflex",
  "poss",
  "irregular",
  "indeclinable",
  "defective",
  "declension",
  "conjugation",
  "usage",
  "declensionsubtype",
  "conjugationsubtype",
  "declensionpattern",
  "terminationcount",
  "numberrestriction",
  "grammaticalperson",
  "personbehavior",
  "voicebehavior",
  "reflexivebehavior",
  "pronountype",
  "comparisonavailability",
  "comparisonirregular",
  "possessorperson",
  "possessornumber",
  "reflexive",
  "placement",
  "paradigmkey",
  "governedcase",
  "possessive",
]);

const inherentFeatureKey = z
  .string()
  .regex(/^[a-z][a-zA-Z0-9]*$/, "Expected a camelCase feature name")
  .refine(
    (key) => key === "lwnMorphology" || !reservedFeatureNames.has(key.toLowerCase()),
    "Reserved feature name",
  );

const scalarFeature = z.union([z.boolean(), z.number(), z.string()]);

// Zod skips __proto__ while constructing records. Report it before parsing.
export const inherentFeaturesV1 = z
  .unknown()
  .refine(
    (value) => value == null || !Object.hasOwn(value, "__proto__"),
    "Reserved feature name",
  )
  .pipe(z.record(inherentFeatureKey, scalarFeature))
  .pipe(z.object({ lwnMorphology: textField.optional() }).catchall(scalarFeature));

export type InherentFeatures = z.infer<typeof inherentFeaturesV1>;

const inflection = { irregular: z.boolean(), paradigmKey: textField.optional() };
const person = z.int().min(1).max(3);
const comparisonAvailability = z.enum(["FULL", "PARTIAL", "NONE"]);
const indeclinable = z.boolean();
const defective = z.boolean();

const latinNoun = z
  .strictObject({
    partOfSpeech: z.literal("NOUN"),
    ...inflection,
    indeclinable,
    gender: z.enum(["MASCULINE", "FEMININE", "NEUTER", "COMMON"]),
    declension: z.int().min(1).max(5).optional(),
    declensionSubtype: textField.optional(),
    numberRestriction: z.enum(["BOTH", "SINGULAR_ONLY", "PLURAL_ONLY"]),
  })
  .refine((x) => !x.indeclinable || !x.declension, {
    path: ["declension"],
    message: "Indeclinable noun has a declension",
  });

const latinVerb = z
  .strictObject({
    partOfSpeech: z.literal("VERB"),
    ...inflection,
    defective,
    conjugation: z.int().min(1).max(4).optional(),
    conjugationSubtype: z.literal("THIRD_IO").optional(),
    voiceBehavior: z.enum(["STANDARD", "DEPONENT", "SEMI_DEPONENT"]),
    personBehavior: z.enum(["PERSONAL", "IMPERSONAL", "BOTH"]),
  })
  .refine((x) => !x.conjugationSubtype || x.conjugation === 3, {
    path: ["conjugation"],
    message: "THIRD_IO requires conjugation 3",
  });

const latinPossessive = z.strictObject({
  possessorPerson: person,
  possessorNumber: z.enum(["SINGULAR", "PLURAL", "BOTH"]),
  reflexive: z.boolean(),
});

const latinAdjective = z
  .strictObject({
    partOfSpeech: z.literal("ADJECTIVE"),
    ...inflection,
    indeclinable,
    declensionPattern: z.enum(["FIRST_SECOND", "THIRD"]).optional(),
    terminationCount: z.int().min(1).max(3).optional(),
    comparisonAvailability,
    comparisonIrregular: z.boolean(),
    possessive: latinPossessive.optional(),
  })
  .refine((x) => !x.indeclinable || !x.declensionPattern, {
    path: ["declensionPattern"],
    message: "Indeclinable adjective has a declension pattern",
  });

const latinPronoun = z
  .strictObject({
    partOfSpeech: z.literal("PRONOUN"),
    ...inflection,
    indeclinable,
    defective,
    pronounType: z.enum([
      "PERSONAL",
      "REFLEXIVE",
      "DEMONSTRATIVE",
      "RELATIVE",
      "INTERROGATIVE",
      "INDEFINITE",
      "INTENSIVE",
      "IDENTITY",
      "NEGATIVE",
    ]),
    grammaticalPerson: person.optional(),
    reflexiveBehavior: z.enum(["REFLEXIVE", "NON_REFLEXIVE", "BOTH"]),
    usage: z.enum(["SUBSTANTIVAL", "ADJECTIVAL", "BOTH"]),
  })
  .refine((x) => !x.indeclinable || !x.paradigmKey, {
    path: ["paradigmKey"],
    message: "Indeclinable pronoun has a paradigm",
  })
  .refine((x) => x.pronounType !== "REFLEXIVE" || x.reflexiveBehavior === "REFLEXIVE", {
    path: ["reflexiveBehavior"],
    message: "Reflexive pronoun requires reflexive behavior",
  });

const latinAdverb = z.strictObject({
  partOfSpeech: z.literal("ADVERB"),
  ...inflection,
  comparisonAvailability,
});

const latinPrepositionGovernment = z.strictObject({
  senseKey: textField,
  governedCase: z.enum([
    "NOMINATIVE",
    "GENITIVE",
    "DATIVE",
    "ACCUSATIVE",
    "ABLATIVE",
    "VOCATIVE",
    "LOCATIVE",
  ]),
});

const latinPreposition = z.strictObject({
  partOfSpeech: z.literal("PREPOSITION"),
  placement: z.enum(["PREPOSITIVE", "POSTPOSITIVE", "BOTH"]),
  government: z.array(latinPrepositionGovernment),
});

const sharedClassifications = [
  latinNoun,
  latinVerb,
  latinAdjective,
  latinPronoun,
  latinAdverb,
] as const;

export const latinClassificationV1 = z.discriminatedUnion("partOfSpeech", [
  ...sharedClassifications,
  latinPreposition,
]);

// Imports reference source-local keys. Persisted government references a sense ID.
const persistedGovernment = latinPrepositionGovernment
  .omit({ senseKey: true })
  .extend({ senseId: z.bigint() });

const persistedPreposition = latinPreposition.extend({
  government: z.array(persistedGovernment),
});

export const persistedLatinClassificationV1 = z.discriminatedUnion("partOfSpeech", [
  ...sharedClassifications,
  persistedPreposition,
]);

export type PersistedLatinClassification = z.infer<
  typeof persistedLatinClassificationV1
>;

export type LatinNoun = z.infer<typeof latinNoun>;
export type LatinVerb = z.infer<typeof latinVerb>;
export type LatinPossessive = z.infer<typeof latinPossessive>;
export type LatinAdjective = z.infer<typeof latinAdjective>;
export type LatinPronoun = z.infer<typeof latinPronoun>;
export type LatinAdverb = z.infer<typeof latinAdverb>;
export type LatinPrepositionGovernment = z.infer<typeof latinPrepositionGovernment>;
export type LatinPreposition = z.infer<typeof latinPreposition>;
export type LatinClassification = z.infer<typeof latinClassificationV1>;
