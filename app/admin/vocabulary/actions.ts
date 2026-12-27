"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/database/prisma";
import { type VocabularyKind, isVocabularyKind, maxAnswerLength, maxQuestions, vocabularyFields } from "@/lib/vocabulary/fields";

export async function createQuiz(_previous: string, form: FormData): Promise<string> {
  const title = String(form.get("title") ?? "").trim();
  const kinds = form.getAll("kind");
  if (!title || title.length > 120 || kinds.length < 1 || kinds.length > maxQuestions) {
    return "Enter a quiz title and between 1 and 100 questions.";
  }

  const questions: { position: number; partOfSpeech: VocabularyKind; english: string; answers: string[] }[] = [];
  for (const [position, partOfSpeech] of kinds.entries()) {
    const english = String(form.get(`english-${position}`) ?? "").trim();
    if (!isVocabularyKind(partOfSpeech) || !english || english.length > 240) {
      return `Enter a part of speech and an English prompt for question ${position + 1}.`;
    }
    const answers = vocabularyFields[partOfSpeech].answers.map((_, index) =>
      String(form.get(`answer-${position}-${index}`) ?? "").trim()
    );
    if (answers.some((answer) => !answer || answer.length > maxAnswerLength)) {
      return `Enter every canonical answer for question ${position + 1}.`;
    }
    questions.push({ position, partOfSpeech, english, answers });
  }

  let quizId: string;
  try {
    const quiz = await prisma.orm.public.VocabularyQuiz.create({
      title,
      questions: (relation) => relation.create(questions),
    });
    quizId = quiz.id;
  } catch (error) {
    console.error("Could not save vocabulary quiz", error);
    return "The quiz could not be saved. Check the database connection and try again.";
  }
  revalidatePath("/student/vocabulary");
  redirect(`/student/vocabulary/${quizId}`);
}
