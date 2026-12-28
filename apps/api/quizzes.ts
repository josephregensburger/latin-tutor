import { randomInt } from "node:crypto";
import type { QuizResult } from "@/lib/vocabulary/api";
import {
  type VocabularyKind,
  isVocabularyKind,
  maxAnswerLength,
  maxQuestions,
  vocabularyFields,
  normalizeAnswer,
} from "@/lib/vocabulary/fields";

export async function listQuizzes() {
  const { prisma } = await import("./database/prisma");
  const quizzes = await prisma.orm.public.VocabularyQuiz.orderBy((quiz) =>
    quiz.createdAt.desc(),
  )
    .select("id", "title")
    .include("questions", (questions) => questions.count())
    .all();

  return quizzes;
}
export async function getQuiz(quizId: string) {
  const { prisma } = await import("./database/prisma");
  const quiz = await prisma.orm.public.VocabularyQuiz.whereUnique({ id: quizId })
    .include("questions", (questions) =>
      questions
        .orderBy((question) => question.position.asc())
        .select("id", "english", "partOfSpeech"),
    )
    .first();
  if (!quiz) return null;

  const questions = [...quiz.questions];
  for (let index = questions.length - 1; index > 0; index--) {
    const other = randomInt(index + 1);
    [questions[index], questions[other]] = [questions[other], questions[index]];
  }

  return { id: quiz.id, title: quiz.title, questions };
}
export async function createQuiz(form: FormData) {
  const title = String(form.get("title") ?? "").trim();
  const kinds = form.getAll("kind");
  if (!title || title.length > 120 || kinds.length < 1 || kinds.length > maxQuestions) {
    return "Enter a quiz title and between 1 and 100 questions.";
  }

  const questions: {
    position: number;
    partOfSpeech: VocabularyKind;
    english: string;
    answers: string[];
  }[] = [];
  for (const [position, partOfSpeech] of kinds.entries()) {
    const english = String(form.get(`english-${position}`) ?? "").trim();
    if (!isVocabularyKind(partOfSpeech) || !english || english.length > 240) {
      return `Enter a part of speech and an English prompt for question ${position + 1}.`;
    }
    const answers = vocabularyFields[partOfSpeech].answers.map((_, index) =>
      String(form.get(`answer-${position}-${index}`) ?? "").trim(),
    );
    if (answers.some((answer) => !answer || answer.length > maxAnswerLength)) {
      return `Enter every canonical answer for question ${position + 1}.`;
    }
    questions.push({ position, partOfSpeech, english, answers });
  }

  let quizId: string;
  try {
    const { prisma } = await import("./database/prisma");
    const quiz = await prisma.orm.public.VocabularyQuiz.create({
      title,
      questions: (relation) => relation.create(questions),
    });
    quizId = quiz.id;
  } catch (error) {
    console.error("Could not save vocabulary quiz", error);
    return "The quiz could not be saved. Check the database connection and try again.";
  }
  return { id: quizId };
}
export async function gradeQuiz(
  quizId: string,
  _previous: QuizResult,
  form: FormData,
): Promise<QuizResult> {
  try {
    const { prisma } = await import("./database/prisma");
    const quiz = await prisma.orm.public.VocabularyQuiz.whereUnique({ id: quizId })
      .include("questions", (questions) =>
        questions.orderBy((question) => question.position.asc()),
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
          const submitted = String(form.get(`${question.id}-${index}`) ?? "")
            .slice(0, maxAnswerLength)
            .trim();
          const isGender = fields[index] === "Gender";
          return {
            submitted,
            expected,
            correct:
              Boolean(submitted) &&
              normalizeAnswer(submitted, isGender) ===
                normalizeAnswer(expected, isGender),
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
