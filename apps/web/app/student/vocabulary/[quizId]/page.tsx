import Link from "next/link";
import { notFound } from "next/navigation";
import { quizDetail } from "@/lib/vocabulary/api";
import { requestQuiz, quizPath } from "@/api";
import { Quiz } from "./quiz";

export const dynamic = "force-dynamic";

export default async function VocabularyQuizPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  const { quizId } = await params;
  const quiz = quizDetail.nullable().parse(await requestQuiz(quizPath(quizId)));
  if (!quiz) notFound();
  const { questions } = quiz;
  return (
    <main className="admin-page vocabulary-page">
      <Link href="/student/vocabulary">← Vocabulary quizzes</Link>
      <h1>{quiz.title}</h1>
      <p className="admin-intro">
        Recall the forms for each English prompt. Check your answers when you finish.
      </p>
      <Quiz key={quizId} quizId={quizId} initialQuestions={questions} />
    </main>
  );
}
