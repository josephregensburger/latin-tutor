"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { quizCreated } from "@/lib/vocabulary/api";
import { requestQuiz } from "@/api";

export async function createQuiz(_previous: string, form: FormData): Promise<string> {
  let id: string;
  try {
    const result = quizCreated.parse(await requestQuiz("", form));
    if ("error" in result) return result.error;
    id = result.id;
  } catch {
    return "The quiz could not be saved. Check the connection and try again.";
  }
  revalidatePath("/student/vocabulary");
  redirect(`/student/vocabulary/${id}`);
}
