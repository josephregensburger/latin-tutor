import { createQuiz, listQuizzes } from "@/quizzes";

export async function GET() {
  return Response.json(await listQuizzes());
}
export async function POST(request: Request) {
  if (request.headers.get("X-Tutor-Request") !== "web")
    return new Response(null, { status: 403 });
  const form = await request.formData().catch(() => null);
  if (!form) return new Response(null, { status: 400 });
  const result = await createQuiz(form);
  return Response.json(typeof result === "string" ? { error: result } : result);
}
