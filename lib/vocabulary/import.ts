import type { VocabularyKind } from "./fields";

export type VocabularyEntry = { kind: VocabularyKind; english: string; answers: string[] };

const latinWord = "[\\p{L}1]+";
const gender = "[mfn]\\.";
const entryHeadings = [
  String.raw`(?<verb>${latinWord}(?:\s+${latinWord}){3})[ \t]*,`,
  String.raw`(?<adjective>${latinWord}(?:\s+${latinWord}){1,2})[ \t]*,\s*adj\.[ \t]*,`,
  String.raw`(?<noun>${latinWord}\s+${latinWord})[ \t]*,\s*(?<nounGender>${gender})(?:\s*,?\s*(?<plural>pl\.))?[ \t]*,`,
  String.raw`(?<indeclinable>${latinWord})[ \t]*,\s*indecl\.\s+noun[ \t]*,\s*(?<indeclinableGender>${gender})[ \t]*,`,
  String.raw`(?<adverb>${latinWord})[ \t]*,\s*adv\.[ \t]*,`,
  String.raw`(?<conjunction>${latinWord})[ \t]*,\s*(?:postpositive\s+)?conj\.[ \t]*,`,
];
const headings = new RegExp(String.raw`^[ \t]*(?:${entryHeadings.join("|")})`, "gmu");

const genders: Record<string, string> = { "m.": "masculine", "f.": "feminine", "n.": "neuter" };

function adjectiveKind(forms: string[]): VocabularyKind {
  if (forms.length === 3) return "ADJECTIVE";
  // In this school list, a two-form adjective ending in -is gives the genitive.
  return forms[1].endsWith("is") ? "ONE_TERMINATION_ADJECTIVE" : "TWO_TERMINATION_ADJECTIVE";
}

export function parseVocabulary(source: string): { entries: VocabularyEntry[]; corrected?: boolean; error?: string } {
  const headingsFound = [...source.matchAll(headings)];
  if (!headingsFound.length || source.slice(0, headingsFound[0].index).trim()) {
    return { entries: [], error: "Could not recognize the first entry. Start each entry on a new line with its Latin forms." };
  }

  const entries: VocabularyEntry[] = [];
  let corrected = false;
  for (const [index, heading] of headingsFound.entries()) {
    const { verb, adjective, noun, nounGender, plural, indeclinable, indeclinableGender, adverb, conjunction } = heading.groups!;
    const forms = verb ?? adjective ?? noun ?? indeclinable ?? adverb ?? conjunction;
    const definition = source.slice(heading.index + heading[0].length, headingsFound[index + 1]?.index).trim();
    const english = definition.replace(/\s+/g, " ").replace(/[,\s]*\([^()]*\)$/, "").replace(/;$/, "").trim();
    if (!english || definition.split(/\r?\n/).slice(1).some((line) => /^\s*[\p{L}1]+(?:[ \t]+[\p{L}1]+)*,\s*(?:adj\.|adv\.|[mfn]\.|indecl\.|(?:postpositive\s+)?conj\.)/u.test(line))) {
      return { entries: [], error: `Check the definition or entry format near “${forms.replace(/\s+/g, " ")}”.` };
    }
    corrected ||= forms.includes("1");
    const answers = forms.replaceAll("1", "l").split(/\s+/);
    const kind = verb ? "VERB" : adjective ? adjectiveKind(answers) : plural ? "PLURAL_NOUN" :
      noun ? "NOUN" : indeclinable ? "INDECLINABLE_NOUN" : conjunction ? "CONJUNCTION" : "ADVERB";
    const genderLabel = genders[nounGender ?? indeclinableGender];
    if (genderLabel) answers.push(genderLabel);
    entries.push({ kind, english, answers });
  }
  return { entries, corrected };
}
