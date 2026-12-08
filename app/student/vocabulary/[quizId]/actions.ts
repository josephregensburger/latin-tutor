"use server";

import { prisma } from "@/lib/database/prisma";
import { maxAnswerLength, normalizeAnswer, vocabularyFields } from "@/lib/vocabulary/fields";

export type QuizResult = {
  error?: string;
  questions?: {
    id: string;
    answers: { submitted: string; expected: string; correct: boolean }[];
  }[];
};

export async function gradeQuiz(quizId: string, _previous: QuizResult, form: FormData): Promise<QuizResult> {
  try {
    const quiz = await prisma.vocabularyQuiz.findUnique({
      where: { id: quizId },
      select: { questions: { orderBy: { position: "asc" } } },
    });
    if (!quiz) return { error: "This quiz is no longer available." };

    return {
      questions: quiz.questions.map((question) => ({
        id: question.id,
        answers: question.answers.map((expected, index) => {
          const submitted = String(form.get(`${question.id}-${index}`) ?? "").slice(0, maxAnswerLength).trim();
          const isGender = vocabularyFields[question.partOfSpeech].answers[index] === "Gender";
          return {
            submitted,
            expected,
            correct: Boolean(submitted) &&
              normalizeAnswer(submitted, isGender) === normalizeAnswer(expected, isGender),
          };
        }),
      })),
    };
  } catch (error) {
    console.error("Could not grade vocabulary quiz", error);
    return { error: "The quiz could not be graded. Try again." };
  }
}
