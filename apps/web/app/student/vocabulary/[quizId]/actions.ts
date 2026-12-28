"use server";
import { quizResult, type QuizResult } from "@/lib/vocabulary/api";
import { requestQuiz, quizPath } from "@/api";
export async function gradeQuiz(
  quizId: string,
  _previous: QuizResult,
  form: FormData,
): Promise<QuizResult> {
  try {
    return quizResult.parse(await requestQuiz(quizPath(quizId) + "/grade", form));
  } catch {
    return { error: "The quiz could not be graded. Try again." };
  }
}
