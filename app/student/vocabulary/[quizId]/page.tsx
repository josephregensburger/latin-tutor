import { randomInt } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/database/prisma";
import { Quiz } from "./quiz";

export const dynamic = "force-dynamic";

export default async function VocabularyQuizPage({ params }: { params: Promise<{ quizId: string }> }) {
  const { quizId } = await params;
  const quiz = await prisma.vocabularyQuiz.findUnique({
    where: { id: quizId },
    select: {
      title: true,
      questions: {
        orderBy: { position: "asc" },
        select: { id: true, english: true, partOfSpeech: true },
      },
    },
  });
  if (!quiz) notFound();

  const questions = [...quiz.questions];
  for (let index = questions.length - 1; index > 0; index--) {
    const other = randomInt(index + 1);
    [questions[index], questions[other]] = [questions[other], questions[index]];
  }

  return (
    <main className="admin-page vocabulary-page">
      <Link href="/student/vocabulary">← Vocabulary quizzes</Link>
      <h1>{quiz.title}</h1>
      <p className="admin-intro">Recall the forms for each English prompt. Check your answers when you finish.</p>
      <Quiz key={quizId} quizId={quizId} initialQuestions={questions} />
    </main>
  );
}
