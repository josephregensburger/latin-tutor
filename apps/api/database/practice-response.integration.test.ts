import { Client } from "pg";
import { expect, it } from "vitest";
import { recordPracticeResponse } from "./practice-response";

it.skipIf(!process.env.TEST_DATABASE_URL)("protects synthetic submissions and replays only matching receipts", async () => {
  const url = new URL(process.env.TEST_DATABASE_URL!);
  if (url.username !== "latin_test" || !/^\/[a-z0-9_]+_test$/.test(url.pathname) ||
      url.search || url.hash || url.protocol !== "postgresql:") {
    throw new Error("Expected an isolated test database");
  }
  const db = new Client({ connectionString: url.href });
  await db.connect();
  try {
    await db.query(`BEGIN;
      INSERT INTO person(id,is_test_user) VALUES (-101,false),(-102,true);
      INSERT INTO competency(id,competency_key,language_code,title) VALUES (-101,'la.synthetic','la','Synthetic');
      INSERT INTO practice_assessment(id,person_id) VALUES (-101,-101);
      INSERT INTO practice_item(id,assessment_id,ordinal,mode,prompt,template_key,template_version,
        answer_policy_key,answer_policy_version)
        VALUES (-101,-101,1,'EXAM','Synthetic','fixture',1,'fixture',1);
      INSERT INTO practice_item_competency(item_id,competency_id,cognitive_level,knowledge_type)
        VALUES (-101,-101,'REMEMBER','FACTUAL');
      INSERT INTO practice_accepted_answer(item_id,ordinal,answer) VALUES (-101,1,'fixture');
      UPDATE practice_item SET served_at=now() WHERE id=-101;`);
    const owner = BigInt(-101);
    const other = BigInt(-102);
    const input = { itemId: BigInt(-101), answer: "fixture", unsure: false } as const;
    await expect(recordPracticeResponse(db, other, input)).rejects.toThrow("unavailable");
    const receipt = await recordPracticeResponse(db, owner, input);
    expect(Object.keys(receipt).sort()).toEqual(["itemId", "submittedAt"]);
    await expect(recordPracticeResponse(db, other, input)).rejects.toThrow("unavailable");
    await expect(recordPracticeResponse(db, owner, { ...input, answer: "changed" })).rejects.toThrow("different");
    await db.query("UPDATE practice_assessment SET completed_at=now() WHERE id=-101");
    expect(await recordPracticeResponse(db, owner, input)).toEqual(receipt);
    await expect(recordPracticeResponse(db, owner, { ...input, confidence: "CONFIDENT" })).rejects.toThrow("different");
  } finally {
    await db.query("ROLLBACK");
    await db.end();
  }
});
