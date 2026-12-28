import { Client } from "pg";
import { randomBytes } from "node:crypto";
import { expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/dev/practice/route";
import { GET as review } from "@/app/api/dev/practice/review/route";
import { developmentRole, developmentTarget } from "./development-identity";

const parent = randomBytes(32).toString("hex");
const student = randomBytes(32).toString("hex");

function credentials() {
  vi.stubEnv("PRACTICE_PARENT_TOKEN", parent);
  vi.stubEnv("PRACTICE_STUDENT_TOKEN", student);
}

function request(token: string, path = "", body?: object) {
  return new Request("http://localhost/api/dev/practice" + path, {
    method: body ? "POST" : "GET",
    headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
}

it("fails closed with missing, shared or unknown credentials and in production", async () => {
  credentials();
  expect(developmentRole("Bearer " + parent)).toBe("parent");
  expect(developmentRole("Bearer " + student)).toBe("student");
  expect(developmentRole("Bearer invalid")).toBeNull();
  expect(developmentRole(null)).toBeNull();
  vi.stubEnv("PRACTICE_STUDENT_TOKEN", parent);
  expect(developmentRole("Bearer " + parent)).toBeNull();
  credentials();
  vi.stubEnv("NODE_ENV", "production");
  expect((await GET(request(parent))).status).toBe(404);
  expect(developmentRole("Bearer " + parent)).toBeNull();
});

it("rejects development databases outside the restricted local test target", () => {
  const url = "postgresql://latin_test:fixture@127.0.0.1:1234/example_test";
  expect(developmentTarget(url)).toBe(url);
  for (const invalid of [undefined, url + "?host=other", url.replace("127.0.0.1","example.org"),
    url.replace("example_test","example"), url.replace("latin_test","postgres")]) {
    expect(() => developmentTarget(invalid)).toThrow();
  }
});

// Only the disposable db:check harness opts in. This test commits synthetic runs.
it.skipIf(!process.env.M15_DISPOSABLE_URL)("isolates owner writes and authorizes read-only Parent review", async () => {
  const url = developmentTarget(process.env.M15_DISPOSABLE_URL);
  expect(new URL(url).pathname).toBe("/restricted_test");
  vi.stubEnv("PRACTICE_DATABASE_URL", url);
  credentials();
  const start = (token: string) => POST(request(token, "", { action: "start" }));
  const list = async (token: string) => (await GET(request(token))).json();
  const empty = { assessments: [], progress: [] };
  expect(await list(student)).toEqual(empty);
  expect(await list(parent)).toEqual(empty);
  expect((await GET(request("invalid"))).status).toBe(401);
  expect((await review(request(student))).status).toBe(403);
  expect((await POST(request(parent, "", { action: "start", personId: "-1502" }))).status).toBe(400);
  const own = await (await start(parent)).json();
  expect((await GET(request(student, "?id=" + own.assessmentId))).status).toBe(404);
  expect((await review(request(parent, "?id=" + own.assessmentId))).status).toBe(404);
  const send = (token: string, itemId: string, answer: string | null) =>
    POST(request(token, "", { action: "submit", itemId, answer, unsure: answer === null }));
  expect((await send(student, own.itemId, "alpha")).status).toBe(404);
  expect((await send(parent, own.itemId, "alpha")).status).toBe(200);
  expect(await list(student)).toEqual(empty);

  const run = await (await start(student)).json();
  const path = "?id=" + run.assessmentId;
  expect((await GET(request(parent, path))).status).toBe(404);
  expect((await send(parent, run.itemId, "alpha")).status).toBe(404);
  const before = await (await GET(request(student, path))).json();
  expect(before.items[0]).toMatchObject({ answer: null, correct: null, submitted_at: null });
  expect(before.items[0]).not.toHaveProperty("answers");
  expect(await (await review(request(parent, path))).json()).toEqual(before);
  const replies = await Promise.all([send(student, run.itemId, null), send(student, run.itemId, null)]);
  expect(replies.map(r => r.status)).toEqual([200, 200]);
  expect(await replies[0].json()).toEqual(await replies[1].json());
  expect((await send(student, run.itemId, "alpha")).status).toBe(409);
  expect((await send(parent, run.itemId, null)).status).toBe(404);
  const after = await (await GET(request(student, path))).json();
  expect(after.items[0]).toMatchObject({ unsure: true, confidence: null, correct: null });
  expect(after.assessment.completed_at).toBeTruthy();
  expect(await (await review(request(parent, path))).json()).toEqual(after);
  expect(await (await review(request(parent))).json()).toEqual(await list(student));
  expect(await (await GET(request(student, path))).json()).toEqual(after);
  expect((await list(student)).progress).toEqual([]);

  // Simulate a prior manual decision and remediation run, independent of the answer.
  const db = new Client({ connectionString: url });
  await db.connect();
  try {
    await db.query(`
      BEGIN;
      INSERT INTO public.person_competency(person_id,competency_id,status,decision_source)
        VALUES (-1502,-1501,'NEEDS_REVIEW','MANUAL');
      INSERT INTO public.learning_activity(id,activity_key,version,title,origin,purpose,format)
        VALUES (-1501,'synthetic.m15',1,'Synthetic follow-up','MANUAL','REMEDIATION','LESSON');
      INSERT INTO public.learning_activity_step(activity_id,ordinal,mode,instruction)
        VALUES (-1501,1,'LEARN','Synthetic example');
      INSERT INTO public.learning_activity_competency(activity_id,competency_id) VALUES (-1501,-1501);
      INSERT INTO public.learning_step_competency(activity_id,ordinal,competency_id,cognitive_level,knowledge_type)
        VALUES (-1501,1,-1501,'UNDERSTAND','CONCEPTUAL');
      UPDATE public.learning_activity SET review_status='APPROVED' WHERE id=-1501;
      INSERT INTO public.practice_assessment(person_id,learning_activity_id) VALUES (-1502,-1501);
      COMMIT;
    `);
    const populated = await list(student);
    expect(populated.progress).toMatchObject([{ status: "NEEDS_REVIEW" }]);
    expect(populated.assessments).toContainEqual(expect.objectContaining({ purpose: "REMEDIATION" }));
    expect(await (await review(request(parent))).json()).toEqual(populated);
    expect((await list(parent)).progress).toEqual([]);
    const second = await (await start(parent)).json();
    expect((await send(parent, second.itemId, "wrong")).status).toBe(200);
    expect(await list(student)).toEqual(populated);
    const history = await db.query("SELECT status FROM public.person_competency_history WHERE person_id=-1502");
    expect(history.rows).toEqual([{ status: "NEEDS_REVIEW" }]);
  } finally {
    await db.end();
  }
});
