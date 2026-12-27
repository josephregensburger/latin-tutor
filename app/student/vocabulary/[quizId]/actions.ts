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
    const quiz = await prisma.orm.public.VocabularyQuiz
      .whereUnique({ id: quizId })
      .include("questions", (questions) =>
        questions.orderBy((question) => question.position.asc())
      )
      .first();
    if (!quiz) return { error: "This quiz is no longer available." };

    return {
      questions: quiz.questions.map((question) => {
        const fields = vocabularyFields[question.partOfSpeech].answers;
        if (!question.answers || question.answers.length !== fields.length) {
          throw new Error("Incomplete vocabulary answer key");
        }
        const answers = question.answers.map((expected, index) => {
          if (!expected?.trim()) throw new Error("Missing vocabulary answer");
          const submitted = String(form.get(`${question.id}-${index}`) ?? "").slice(0, maxAnswerLength).trim();
          const isGender = fields[index] === "Gender";
          return {
            submitted,
            expected,
            correct: Boolean(submitted) &&
              normalizeAnswer(submitted, isGender) === normalizeAnswer(expected, isGender),
          };
        });
        return { id: question.id, answers };
      }),
    };
  } catch (error) {
    console.error("Could not grade vocabulary quiz", error);
    return { error: "The quiz could not be graded. Try again." };
  }
}
