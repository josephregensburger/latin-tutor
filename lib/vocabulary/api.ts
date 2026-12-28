import { z } from "zod";
import { isVocabularyKind, type VocabularyKind } from "./fields";

export const quizList = z.array(
  z.object({
    id: z.string(),
    title: z.string(),
    questions: z.number().int().nonnegative(),
  }),
);
export const quizDetail = z.object({
  id: z.string(),
  title: z.string(),
  questions: z.array(
    z.object({
      id: z.string(),
      english: z.string(),
      partOfSpeech: z.custom<VocabularyKind>(isVocabularyKind),
    }),
  ),
});
export const quizCreated = z.union([
  z.object({ id: z.string() }),
  z.object({ error: z.string() }),
]);
export const quizResult = z.object({
  error: z.string().optional(),
  questions: z
    .array(
      z.object({
        id: z.string(),
        answers: z.array(
          z.object({
            submitted: z.string(),
            expected: z.string(),
            correct: z.boolean(),
          }),
        ),
      }),
    )
    .optional(),
});
export type QuizResult = z.infer<typeof quizResult>;
