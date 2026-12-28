import { Client } from "pg";
import { developmentRole, developmentTarget } from "@/database/development-identity";
import { PracticeRequestError, readPractice, startFixture, submitFixture } from "@/database/development-practice";
import { ConflictingResponseError } from "@/database/practice-response";

function identifier(value: unknown): string {
  if (typeof value !== "string" || !/^[1-9]\d{0,18}$/.test(value) ||
      BigInt(value) > BigInt("9223372036854775807")) throw new PracticeRequestError(400);
  return value;
}

function parseSubmission(body: Record<string, unknown>) {
  const itemId = BigInt(identifier(body.itemId));
  const { answer, unsure, confidence = null } = body;
  if (Object.keys(body).some(k => !["action", "answer", "itemId", "unsure", "confidence"].includes(k)) ||
      (confidence !== null && confidence !== "UNCERTAIN" && confidence !== "CONFIDENT")) {
    throw new PracticeRequestError(400);
  }
  if (unsure === true && answer === null) return { itemId, answer, unsure, confidence } as const;
  if (unsure === false && typeof answer === "string" && answer.trim() && answer.length <= 256) {
    return { itemId, answer, unsure, confidence } as const;
  }
  throw new PracticeRequestError(400);
}

function respond(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function handlePractice(request: Request, review: boolean) {
  if (process.env.NODE_ENV === "production" || !process.env.PRACTICE_DATABASE_URL) {
    return respond(null, 404);
  }
  const role = developmentRole(request.headers.get("authorization"));
  if (!role) return respond(null, 401);
  if (review && role !== "parent") return respond(null, 403);
  const params = new URL(request.url).searchParams;
  const read = request.method === "GET";
  if (!read && (review || request.method !== "POST")) return respond(null, 405);
  if (params.size && (!read || params.size !== 1 || !params.has("id"))) return respond(null, 400);

  let db: Client | undefined;
  try {
    const id = params.has("id") ? identifier(params.get("id")) : null;
    let submission: ReturnType<typeof parseSubmission> | undefined;
    if (!read) {
      if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return respond(null, 415);
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== "object" || Array.isArray(body)) return respond(null, 400);
      if (body.action === "submit") submission = parseSubmission(body);
      else if (body.action !== "start" || Object.keys(body).length !== 1) return respond(null, 400);
    }
    db = new Client({ connectionString: developmentTarget(process.env.PRACTICE_DATABASE_URL) });
    await db.connect();
    await db.query(read ? "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY" : "BEGIN");
    const result = read ? await readPractice(db, role, review, id)
      : submission ? await submitFixture(db, role, submission) : await startFixture(db, role);
    await db.query("COMMIT");
    return respond(result);
  } catch (error) {
    if (error instanceof PracticeRequestError) return respond(null, error.status);
    if (error instanceof ConflictingResponseError) return respond(null, 409);
    return respond(null, 500);
  } finally {
    // Disconnecting rolls back any incomplete transaction.
    await db?.end();
  }
}
