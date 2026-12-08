import Link from "next/link";
import { prisma } from "@/lib/database/prisma";

export const dynamic = "force-dynamic";

export default async function VocabularyPage() {
  const quizzes = await prisma.vocabularyQuiz.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    select: { id: true, title: true, _count: { select: { questions: true } } },
  });

  return (
    <main className="admin-page vocabulary-page">
      <Link href="/student">← Student practice</Link>
      <h1>Vocabulary quizzes</h1>
      {quizzes.length ? (
        <ul className="quiz-list">
          {quizzes.map((quiz) => (
            <li key={quiz.id}>
              <Link href={`/student/vocabulary/${quiz.id}`}>{quiz.title}</Link>
              <span>{quiz._count.questions} {quiz._count.questions === 1 ? "question" : "questions"}</span>
            </li>
          ))}
        </ul>
      ) : <p>No vocabulary quizzes yet. <Link href="/admin/vocabulary">Create a quiz</Link>.</p>}
    </main>
  );
}
