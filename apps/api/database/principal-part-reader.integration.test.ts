import { Client } from "pg";
import { expect, it } from "vitest";
import { createPrincipalPartReader } from "./principal-part-reader";

it.skipIf(!process.env.TEST_DATABASE_URL)(
  "reads synthetic principal parts in ordinal order with distinct missing states",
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
          (-9351,'la','fixture','VERB'),(-9352,'en','fixture','VERB');
        INSERT INTO principal_part_role(id,language_code,part_of_speech,code,description)
        VALUES (-9361,'la','VERB','TEST_A','Synthetic first'),
          (-9362,'la','VERB','TEST_B','Synthetic second'),
          (-9363,'la','VERB','TEST_C','Synthetic third'),
          (-9364,'la','VERB','TEST_D','Synthetic fourth'),
          (-9365,'en','VERB','TEST_E','Synthetic foreign');
        INSERT INTO principal_part(lexeme_id,language_code,part_of_speech,role_id,
          ordinal,availability,citation_text,review_status) VALUES
          (-9351,'la','VERB',-9362,2,'UNKNOWN',NULL,'PENDING'),
          (-9351,'la','VERB',-9361,1,'PRESENT','testō','APPROVED'),
          (-9351,'la','VERB',-9363,3,'UNAVAILABLE',NULL,'REJECTED'),
          (-9351,'la','VERB',-9364,4,'NOT_APPLICABLE',NULL,'PENDING'),
          (-9352,'en','VERB',-9365,1,'UNKNOWN',NULL,'PENDING');
        INSERT INTO principal_part_source(lexeme_id,role_id,source_reference)
          VALUES (-9351,-9361,'first'),(-9351,-9361,'second');`);
      const reader = createPrincipalPartReader(db);
      const id = BigInt(-9351);
      const roleId = BigInt(-9361);
      const parts = await reader.findPartsByLexeme(id);
      expect(parts.map((part) => part.availability)).toEqual([
        "PRESENT",
        "UNKNOWN",
        "UNAVAILABLE",
        "NOT_APPLICABLE",
      ]);
      expect(parts[0]).toMatchObject({
        roleId,
        ordinal: 1,
        citationText: "testō",
        reviewStatus: "APPROVED",
        wordFormId: null,
        sources: [
          { sourceDocumentId: null, sourceReference: "first" },
          { sourceDocumentId: null, sourceReference: "second" },
        ],
      });
      expect(parts[2]).toMatchObject({
        sources: [],
        reviewStatus: "REJECTED",
        citationText: null,
      });
      expect(await reader.findPartByRole(id, roleId)).toEqual(parts[0]);
      expect(await reader.findPartByOrdinal(id, 2)).toEqual(parts[1]);
      expect(await reader.findPartByOrdinal(id, 5)).toBeNull();
      await expect(reader.findPartByOrdinal(id, 0)).rejects.toThrow();
      const roles = await reader.findRolesByPartOfSpeech("VERB");
      expect(
        roles.filter((role) => role.code.startsWith("TEST_")).map((role) => role.code),
      ).toEqual(["TEST_A", "TEST_B", "TEST_C", "TEST_D"]);
      expect(await reader.findRoleById(roleId)).toMatchObject({ code: "TEST_A" });
      expect(await reader.findRoleById(BigInt(-9365))).toBeNull();
      expect(await reader.findPartsByLexeme(BigInt(-9352))).toEqual([]);
    } finally {
      await db.query("ROLLBACK");
      await db.end();
    }
  },
);
