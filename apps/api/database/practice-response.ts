import type { Client, Pool, PoolClient } from "pg";

type Submission = {
  itemId: bigint;
  confidence?: "CONFIDENT" | "UNCERTAIN" | null;
} & ({ unsure: true; answer: null } | { unsure: false; answer: string });

export class ConflictingResponseError extends Error {}
type Receipt = { itemId: string; submittedAt: Date };

// Server repository only. The actor comes from the authenticated session, never
// from submission data. Receipts deliberately exclude grades and exam feedback.
export async function recordPracticeResponse(
  db: Client | Pool | PoolClient,
  actorId: bigint,
  submission: Submission,
): Promise<Receipt> {
  const { itemId, answer, unsure, confidence = null } = submission;
  if (typeof unsure !== "boolean" ||
      (unsure ? answer !== null : typeof answer !== "string" || !answer.trim()) ||
      (confidence !== null && confidence !== "CONFIDENT" && confidence !== "UNCERTAIN")) {
    throw new Error("Invalid practice response");
  }

  const result = await db.query<Receipt>(`
    INSERT INTO public.practice_response (item_id, answer, unsure, confidence)
    SELECT i.id, $3, $4, $5
    FROM public.practice_item i
    JOIN public.practice_assessment a ON a.id = i.assessment_id
    WHERE i.id = $1 AND a.person_id = $2 AND a.completed_at IS NULL
      AND i.served_at IS NOT NULL AND i.mode <> 'LEARN'
    ON CONFLICT (item_id) DO NOTHING
    RETURNING item_id::text AS "itemId", submitted_at AS "submittedAt"
  `, [itemId, actorId, answer, unsure, confidence]);
  if (result.rows.length) return result.rows[0];

  // A separate read sees the winning transaction under READ COMMITTED.
  // Identical retries remain safe even if the run has since closed.
  const saved = await db.query<Receipt & { matches: boolean }>(`
    SELECT r.item_id::text AS "itemId", r.submitted_at AS "submittedAt",
      (r.answer IS NOT DISTINCT FROM $3 AND r.unsure = $4
        AND r.confidence IS NOT DISTINCT FROM $5) AS matches
    FROM public.practice_response r
    JOIN public.practice_item i ON i.id = r.item_id
    JOIN public.practice_assessment a ON a.id = i.assessment_id
    WHERE r.item_id = $1 AND a.person_id = $2
  `, [itemId, actorId, answer, unsure, confidence]);
  const row = saved.rows[0];
  if (!row) throw new Error("Practice item unavailable");
  if (!row.matches) throw new ConflictingResponseError("A different response is already recorded");
  return { itemId: row.itemId, submittedAt: row.submittedAt };
}
