import { z } from "zod";
import { vocabularyImport } from "./import.ts";

export const validationSummary = z.strictObject({
  synthetic: z.boolean(),
  entries: z.int().positive(),
  members: z.int().nonnegative(),
});
export const validationError = z.strictObject({
  code: z.enum([
    "UNAUTHORIZED",
    "INVALID_JSON",
    "UNSUPPORTED_MEDIA_TYPE",
    "INVALID_BATCH",
  ]),
  issues: z.array(
    z.strictObject({
      path: z.array(z.union([z.string(), z.int().nonnegative()])),
      message: z.string(),
    }),
  ),
});

export function validateVocabularyBatch(input: unknown) {
  const parsed = vocabularyImport.safeParse(input);
  if (!parsed.success) {
    return {
      status: 422,
      body: validationError.parse({
        code: "INVALID_BATCH",
        issues: parsed.error.issues.map(({ path, message }) => ({ path, message })),
      }),
    } as const;
  }
  const { synthetic, entries, list } = parsed.data;
  return {
    status: 200,
    body: validationSummary.parse({
      synthetic,
      entries: entries.length,
      members: list?.members.length ?? 0,
    }),
  } as const;
}
