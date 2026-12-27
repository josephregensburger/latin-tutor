import { expect, it, vi } from "vitest";

// Opt in with a dedicated migrated test database. Never use the app URL.
it.skipIf(!process.env.TEST_DATABASE_URL)("persists, reads and grades a synthetic quiz", async () => {
  const url = new URL(process.env.TEST_DATABASE_URL!);
  if (url.username !== "latin_test" || !/^\/[a-z0-9_]+_test$/.test(url.pathname) ||
      url.search || url.hash || url.protocol !== "postgresql:") {
    throw new Error("Expected a PostgreSQL test URL for latin_test without query parameters");
  }
  vi.stubEnv("DATABASE_URL", url.href);
  const { prisma } = await import("./prisma");
  const { gradeQuiz } = await import("@/app/student/vocabulary/[quizId]/actions");
  const quizzes = prisma.orm.public.VocabularyQuiz;
  const quiz = await quizzes.create({
    title: "Synthetic integration fixture",
    questions: (relation) => relation.create([
      { position: 0, partOfSpeech: "ADVERB", english: "Synthetic", answers: ["ā"] },
    ]),
  });
  try {
    const row = await quizzes.whereUnique({ id: quiz.id })
      .include("questions", (q) => q.orderBy((item) => item.position.asc())
        .select("id", "english", "partOfSpeech")).first();
    expect(row?.questions).toHaveLength(1);
    const id = row!.questions[0].id;
    const form = new FormData();
    form.set(id + "-0", "a");
    expect(await gradeQuiz(quiz.id, {}, form)).toEqual({
      questions: [{ id, answers: [{ submitted: "a", expected: "ā", correct: true }] }],
    });
  } finally {
    await quizzes.whereUnique({ id: quiz.id }).deleteFirst();
  }
});
