import { expect, it, vi } from "vitest";
import { GET as list, POST as create } from "./app/internal/quizzes/route";
import { GET as detail } from "./app/internal/quizzes/[id]/route";
import { POST as grade } from "./app/internal/quizzes/[id]/grade/route";
import { quizDetail, quizList, quizCreated } from "../../lib/vocabulary/api";

function submission(form: FormData) {
  return new Request("http://localhost/internal/quizzes", {
    method: "POST",
    body: form,
    headers: { "X-Tutor-Request": "web" },
  });
}

it("rejects ordinary browser form posts before opening a connection", async () => {
  expect(
    (await create(new Request("http://localhost", { method: "POST" }))).status,
  ).toBe(403);
});

it("returns a validation message for empty quiz submissions", async () => {
  expect(await (await create(submission(new FormData()))).json()).toHaveProperty(
    "error",
  );
});

it.skipIf(!process.env.M15_DISPOSABLE_URL)(
  "serves a synthetic quiz without the key and grades the submitted form",
  async () => {
    const url = new URL(process.env.M15_DISPOSABLE_URL!);
    if (
      url.hostname !== "127.0.0.1" ||
      url.username !== "latin_test" ||
      url.pathname !== "/restricted_test" ||
      url.search ||
      url.hash ||
      url.protocol !== "postgresql:"
    )
      throw new Error("Expected the disposable restricted test database");
    vi.stubEnv("DATABASE_URL", url.href);
    const form = new FormData();
    form.set("title", "Synthetic API fixture");
    form.set("kind", "ADVERB");
    form.set("english-0", "Synthetic");
    form.set("answer-0-0", "ā");
    const created = quizCreated.parse(await (await create(submission(form))).json());
    if ("error" in created) throw new Error(created.error);
    const { id } = created;
    const context = { params: Promise.resolve({ id }) };
    try {
      expect(quizList.parse(await (await list()).json())).toContainEqual({
        id,
        title: "Synthetic API fixture",
        questions: 1,
      });
      const raw = await (await detail(new Request("http://localhost"), context)).json();
      expect(raw.questions[0]).not.toHaveProperty("answers");
      const question = quizDetail.parse(raw).questions[0];
      const answer = new FormData();
      answer.set(question.id + "-0", "a");
      const result = await grade(submission(answer), context);
      expect(await result.json()).toEqual({
        questions: [
          {
            id: question.id,
            answers: [{ submitted: "a", expected: "ā", correct: true }],
          },
        ],
      });
    } finally {
      const { prisma } = await import("./database/prisma");
      await prisma.orm.public.VocabularyQuiz.whereUnique({ id }).deleteFirst();
    }
  },
);
