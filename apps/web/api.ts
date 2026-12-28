import { notFound } from "next/navigation";

export function quizPath(id: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) notFound();
  return "/" + id;
}
export async function requestQuiz(path: string, form?: FormData): Promise<unknown> {
  const origin = process.env.API_URL || "http://127.0.0.1:3001";
  const response = await fetch(origin + "/internal/quizzes" + path, {
    method: form ? "POST" : "GET",
    body: form,
    cache: "no-store",
    redirect: "error",
    headers: { "X-Tutor-Request": "web" },
  });
  if (!response.ok) throw new Error("Quiz service unavailable");
  return response.json();
}
