import { timingSafeEqual } from "node:crypto";
import { validateVocabularyBatch } from "@/lib/contracts/vocabulary/validation";

const headers = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  const token = process.env.INGESTION_VALIDATION_TOKEN;
  if (
    process.env.NODE_ENV === "production" ||
    !token ||
    !/^[a-f0-9]{64}$/.test(token)
  ) {
    return new Response(null, { status: 404, headers });
  }
  const supplied = request.headers
    .get("authorization")
    ?.match(/^Bearer ([a-f0-9]{64})$/i)?.[1];
  if (!supplied || !timingSafeEqual(Buffer.from(supplied), Buffer.from(token))) {
    return Response.json(
      { code: "UNAUTHORIZED", issues: [] },
      { status: 401, headers: { ...headers, "WWW-Authenticate": "Bearer" } },
    );
  }
  const mediaType = request.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (mediaType !== "application/json") {
    return Response.json(
      { code: "UNSUPPORTED_MEDIA_TYPE", issues: [] },
      { status: 415, headers },
    );
  }
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json(
      { code: "INVALID_JSON", issues: [] },
      { status: 400, headers },
    );
  }
  const { status, body } = validateVocabularyBatch(input);
  return Response.json(body, { status, headers });
}
