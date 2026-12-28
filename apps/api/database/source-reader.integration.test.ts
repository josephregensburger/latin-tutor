import { Client } from "pg";
import { expect, it } from "vitest";
import { createSourceReader } from "./source-reader";
import { createSenseReader } from "./sense-reader";

it.skipIf(!process.env.TEST_DATABASE_URL)(
  "isolates synthetic revisions and entry-local senses from independent citations",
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
   INSERT INTO source_document(id,source_key,title,reference,revision) VALUES
     (-9811,'fixture-doc-a','Synthetic',NULL,NULL),
     (9007199254742993,'fixture-doc-b','Synthetic','fixture','v2');
   INSERT INTO lexeme(id,language_code,lemma,part_of_speech) VALUES
     (-9821,'la','xa','NOUN'),(-9822,'en','xa','NOUN');
   INSERT INTO lexeme_source_identity
     (source_document_id,source_lexeme_key,lexeme_id,source_lemma,reviewed_lemma) VALUES
     (-9811,'first',-9821,'xā','xa'),(-9811,'second',-9821,'xa','xa'),
     (-9811,'third',-9821,'xa','xa'),(-9811,'foreign',-9822,'xa','xa'),
     (9007199254742993,'first',-9821,'xa','xa');
   INSERT INTO lexical_sense(id,lexeme_id) VALUES
     (9007199254742995,-9821),(-9832,-9821),(-9833,-9821);
   INSERT INTO lexical_sense_source_identity
     (source_document_id,source_lexeme_key,source_sense_key,lexeme_id,sense_id,reviewed_evidence)
   VALUES
     (-9811,'first','two',-9821,-9832,'v1:'||repeat('b',64)),
     (-9811,'first','one',-9821,9007199254742995,'v1:'||repeat('a',64)),
     (-9811,'second','one',-9821,-9832,'v1:'||repeat('c',64)),
     (9007199254742993,'first','one',-9821,-9833,'v1:'||repeat('d',64));
   INSERT INTO lexical_sense_source(sense_id,source_document_id,source_reference)
   VALUES (-9833,-9811,'citation only'),(-9833,NULL,'legacy');`);
      const reader = createSourceReader(db);
      const original = {
        id: BigInt(-9811),
        sourceKey: "fixture-doc-a",
        title: "Synthetic",
        reference: null,
        revision: null,
      };
      const revision = {
        id: BigInt("9007199254742993"),
        sourceKey: "fixture-doc-b",
        title: "Synthetic",
        reference: "fixture",
        revision: "v2",
      };
      expect(await reader.findDocumentByKey(original.sourceKey)).toEqual(original);
      expect(await reader.findDocumentById(revision.id)).toEqual(revision);
      expect(
        await reader.findDocumentsByIds([
          revision.id,
          original.id,
          revision.id,
          BigInt(-9899),
        ]),
      ).toEqual([original, revision]);
      expect(await reader.findDocumentsByIds([])).toEqual([]);
      expect(await reader.findDocumentByKey("missing")).toBeNull();
      expect(await reader.findDocumentById(BigInt(-9899))).toBeNull();
      await expect(
        reader.findDocumentById(BigInt("9223372036854775808")),
      ).rejects.toThrow();
      const lookup = (lexemeKey: string, sourceKey = original.sourceKey) =>
        reader.findEntry({ sourceKey, lexemeKey });
      const first = await lookup("first");
      expect(first).toEqual({
        sourceKey: original.sourceKey,
        sourceDocumentId: original.id,
        lexemeKey: "first",
        lexemeId: BigInt(-9821),
        sourceLemma: "xā",
        reviewedLemma: "xa",
        senses: [
          {
            senseKey: "one",
            senseId: BigInt("9007199254742995"),
            reviewedEvidence: "v1:" + "a".repeat(64),
          },
          {
            senseKey: "two",
            senseId: BigInt(-9832),
            reviewedEvidence: "v1:" + "b".repeat(64),
          },
        ],
      });
      const entries = await reader.findEntriesByLexeme(BigInt(-9821));
      expect(entries).toHaveLength(4);
      expect(entries[0]).toEqual(first);
      expect(entries[1]).toMatchObject({
        lexemeKey: "second",
        senses: [{ senseKey: "one", senseId: BigInt(-9832) }],
      });
      expect(entries[2]).toMatchObject({ lexemeKey: "third", senses: [] });
      expect(entries[3]).toEqual(await lookup("first", revision.sourceKey));
      expect(entries[3]).toMatchObject({
        sourceDocumentId: revision.id,
        senses: [{ senseId: BigInt(-9833) }],
      });
      expect(await lookup("foreign")).toBeNull();
      expect(await lookup("missing")).toBeNull();
      expect(await reader.findEntriesByLexeme(BigInt(-9822))).toEqual([]);
      const cited = await createSenseReader(db).findSenseById(BigInt(-9833));
      expect(cited?.sources).toEqual([
        { sourceDocumentId: original.id, sourceReference: "citation only" },
        { sourceDocumentId: null, sourceReference: "legacy" },
      ]);
    } finally {
      await db.query("ROLLBACK");
      await db.end();
    }
  },
);
