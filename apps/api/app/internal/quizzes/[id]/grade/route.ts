import { gradeQuiz } from "@/quizzes";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (request.headers.get("X-Tutor-Request") !== "web")
    return new Response(null, { status: 403 });
  const form = await request.formData().catch(() => null);
  if (!form) return new Response(null, { status: 400 });
  return Response.json(await gradeQuiz((await params).id, {}, form));
}
