import { Client } from "pg";
import { expect, it } from "vitest";
import { createLexemeReader } from "./lexeme-reader";

it.skipIf(!process.env.TEST_DATABASE_URL)(
  "reads classified and incomplete Latin identities without ranking homographs",
  async () => {
    const url = new URL(process.env.TEST_DATABASE_URL!);
    if (
      url.username !== "latin_test" ||
      !/^\/[a-z0-9_]+_test$/.test(url.pathname) ||
      url.search ||
      url.hash ||
      url.protocol !== "postgresql:"
    ) {
      throw new Error("Expected an isolated test database");
    }
    const db = new Client({ connectionString: url.href });
    await db.connect();
    try {
      await db.query(`BEGIN;
      INSERT INTO lexeme(id,language_code,lemma,part_of_speech) VALUES
        (-9101,'la','iūstest','NOUN'),(-9102,'la','iūstest','VERB'),
        (-9103,'la','fixture-adjective','ADJECTIVE'),(-9104,'la','fixture-pronoun','PRONOUN'),
        (-9105,'la','fixture-adverb','ADVERB'),(-9106,'la','fixture-prep','PREPOSITION'),
        (-9107,'la','iūstest','NOUN'),(-9108,'xx','iūstest','NOUN'),
        (-9109,'la','justest','NOUN');
      INSERT INTO latin_noun(lexeme_id,gender,number_restriction) VALUES (-9101,'COMMON','BOTH');
      INSERT INTO latin_verb(lexeme_id,conjugation,conjugation_subtype,voice_behavior,person_behavior)
        VALUES (-9102,3,'THIRD_IO','STANDARD','PERSONAL');
      INSERT INTO latin_adjective(lexeme_id,comparison_availability) VALUES (-9103,'NONE');
      INSERT INTO latin_possessive(lexeme_id,possessor_person,possessor_number,reflexive)
        VALUES (-9103,1,'SINGULAR',false);
      INSERT INTO latin_pronoun(lexeme_id,pronoun_type,reflexive_behavior,usage)
        VALUES (-9104,'REFLEXIVE','REFLEXIVE','SUBSTANTIVAL');
      INSERT INTO latin_adverb(lexeme_id,comparison_availability) VALUES (-9105,'FULL');
      INSERT INTO latin_preposition(lexeme_id,placement) VALUES (-9106,'BOTH');
      INSERT INTO lexical_sense(id,lexeme_id) VALUES (9007199254740993,-9106);
      INSERT INTO latin_preposition_government(lexeme_id,sense_id,governed_case)
        VALUES (-9106,9007199254740993,'ABLATIVE');`);
      const reader = createLexemeReader(db);
      const identity = {
        id: BigInt(-9107),
        languageCode: "la",
        lemma: "iūstest",
        partOfSpeech: "NOUN",
        inherentFeatures: {},
      };
      expect(await reader.findIdentityById(identity.id)).toEqual(identity);
      expect(await reader.findById(identity.id)).toEqual({
        status: "UNCLASSIFIED",
        identity,
      });
      for (const id of [-9108, -9199]) {
        expect(await reader.findIdentityById(BigInt(id))).toBeNull();
        expect(await reader.findById(BigInt(id))).toEqual({ status: "NOT_FOUND" });
      }
      const expected = [
        {
          partOfSpeech: "NOUN",
          gender: "COMMON",
          numberRestriction: "BOTH",
          indeclinable: false,
          irregular: false,
        },
        {
          partOfSpeech: "VERB",
          conjugation: 3,
          conjugationSubtype: "THIRD_IO",
          voiceBehavior: "STANDARD",
          personBehavior: "PERSONAL",
          irregular: false,
          defective: false,
        },
        {
          partOfSpeech: "ADJECTIVE",
          comparisonAvailability: "NONE",
          irregular: false,
          comparisonIrregular: false,
          indeclinable: false,
          possessive: {
            possessorPerson: 1,
            possessorNumber: "SINGULAR",
            reflexive: false,
          },
        },
        {
          partOfSpeech: "PRONOUN",
          pronounType: "REFLEXIVE",
          reflexiveBehavior: "REFLEXIVE",
          usage: "SUBSTANTIVAL",
          irregular: false,
          defective: false,
          indeclinable: false,
        },
        { partOfSpeech: "ADVERB", comparisonAvailability: "FULL", irregular: false },
        {
          partOfSpeech: "PREPOSITION",
          placement: "BOTH",
          government: [
            { senseId: BigInt("9007199254740993"), governedCase: "ABLATIVE" },
          ],
        },
      ];
      for (const [index, classification] of expected.entries()) {
        const result = await reader.findById(BigInt(-9101 - index));
        expect(result.status).toBe("FOUND");
        if (result.status === "FOUND")
          expect(result.lexeme.classification).toEqual(classification);
      }
      const exact = await reader.search({ lemma: "iūstest" });
      expect(exact.map((item) => item.id)).toEqual([-9107, -9101, -9102].map(BigInt));
      expect(await reader.search({ lemma: "iūstest", limit: 1, offset: 1 })).toEqual([
        exact[1],
      ]);
      expect(await reader.search({ lemma: "iūstest", partOfSpeech: "VERB" })).toEqual([
        exact[2],
      ]);
      expect(await reader.search({ lemma: "JUSTEST" })).toEqual([]);
      const normalized = await reader.search({
        lemma: "JUSTEST",
        matchMode: "NORMALIZED",
      });
      expect(normalized).toHaveLength(4);
      expect(normalized).toEqual(
        expect.arrayContaining([
          ...exact,
          expect.objectContaining({ id: BigInt(-9109) }),
        ]),
      );
      expect(await reader.search({ partOfSpeech: "NOUN" })).toContainEqual(identity);
      expect(await reader.search({ lemma: "' OR true --" })).toEqual([]);
    } finally {
      await db.query("ROLLBACK");
      await db.end();
    }
  },
);
