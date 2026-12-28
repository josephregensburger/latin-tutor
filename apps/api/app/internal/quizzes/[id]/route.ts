import { getQuiz } from "@/quizzes";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return Response.json(await getQuiz((await params).id));
}
