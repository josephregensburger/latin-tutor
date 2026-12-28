import type { Client } from "pg";
import { developmentPeople, type DevelopmentRole } from "./development-identity";
import { recordPracticeResponse } from "./practice-response";

export class PracticeRequestError extends Error {
  constructor(readonly status: number) {
    super("Practice request rejected");
  }
}

// The fixture roles are server-side bindings. A test designation never grants access.
export async function practiceOwner(db: Client, role: DevelopmentRole, review: boolean) {
  if (review && role !== "parent") throw new PracticeRequestError(403);
  const owner = review ? "student" : role;
  const result = await db.query(`
    SELECT 1 FROM public.person actor, public.person target
    WHERE actor.id=$1 AND actor.is_test_user=$2 AND target.id=$3 AND target.is_test_user=$4
  `, [developmentPeople[role], role === "parent", developmentPeople[owner], owner === "parent"]);
  if (result.rowCount !== 1) throw new PracticeRequestError(403);
  return developmentPeople[owner];
}

// No caller-supplied owner, answer key, grade, assistance count or timestamp.
export async function startFixture(db: Client, role: DevelopmentRole) {
  const owner = await practiceOwner(db, role, false);
  const run = await db.query<{ id: string }>(`
    INSERT INTO public.practice_assessment(person_id) VALUES ($1) RETURNING id
  `, [owner]);
  const assessmentId = run.rows[0].id;
  const item = await db.query<{ id: string }>(`
    INSERT INTO public.practice_item(assessment_id,ordinal,mode,prompt,template_key,template_version,
      answer_policy_key,answer_policy_version)
    VALUES ($1,1,'INDEPENDENT','Synthetic practice · Copy the token: alpha','synthetic.m15',1,'fixture.exact',1)
    RETURNING id
  `, [assessmentId]);
  const itemId = item.rows[0].id;
  await db.query(`
    INSERT INTO public.practice_accepted_answer(item_id,ordinal,answer) VALUES ($1,1,'alpha')
  `, [itemId]);
  await db.query(`
    INSERT INTO public.practice_item_competency(item_id,competency_id,cognitive_level,knowledge_type)
    SELECT $1,id,'APPLY','PROCEDURAL' FROM public.competency
    WHERE id=-1501 AND competency_key='la.synthetic.m15' AND language_code='la'
  `, [itemId]);
  await db.query("UPDATE public.practice_item SET served_at=now() WHERE id=$1", [itemId]);
  return { assessmentId, itemId };
}

export async function readPractice(db: Client, role: DevelopmentRole, review: boolean, id: string | null) {
  const owner = await practiceOwner(db, role, review);
  const runs = await db.query(`
    SELECT a.id, a.started_at, a.completed_at, l.purpose, l.title
    FROM public.practice_assessment a LEFT JOIN public.learning_activity l ON l.id=a.learning_activity_id
    WHERE a.person_id=$1 AND ($2::bigint IS NULL OR a.id=$2) ORDER BY a.id
  `, [owner, id]);
  if (id !== null && !runs.rowCount) throw new PracticeRequestError(404);
  if (id === null) {
    const progress = await db.query(`
      SELECT c.competency_key, s.status, s.achieved_at, s.updated_at
      FROM public.person_competency s JOIN public.competency c ON c.id=s.competency_id
      WHERE s.person_id=$1 ORDER BY c.competency_key
    `, [owner]);
    return { assessments: runs.rows, progress: progress.rows };
  }
  const items = await db.query(`
    SELECT i.id, i.ordinal, i.mode, i.prompt, i.served_at, i.hints_used, i.acknowledged_at,
      r.answer, r.unsure, r.confidence, r.submitted_at,
      CASE WHEN i.mode <> 'EXAM' OR a.completed_at IS NOT NULL THEN r.correct END AS correct,
      CASE WHEN i.mode <> 'EXAM' OR a.completed_at IS NOT NULL THEN r.feedback END AS feedback
    FROM public.practice_assessment a JOIN public.practice_item i ON a.id=i.assessment_id
    LEFT JOIN public.practice_response r ON i.id=r.item_id
    WHERE a.person_id=$1 AND a.id=$2 AND i.served_at IS NOT NULL ORDER BY i.ordinal
  `, [owner, id]);
  return { assessment: runs.rows[0], items: items.rows };
}

export async function submitFixture(
  db: Client, role: DevelopmentRole, input: Parameters<typeof recordPracticeResponse>[2],
) {
  const owner = await practiceOwner(db, role, false);
  const run = await db.query<{ id: string; completed_at: Date | null }>(`
    SELECT a.id, a.completed_at FROM public.practice_assessment a
    JOIN public.practice_item i ON i.assessment_id=a.id
    WHERE a.person_id=$1 AND i.id=$2 AND i.served_at IS NOT NULL
      AND i.template_key='synthetic.m15' AND i.template_version=1 AND i.mode='INDEPENDENT'
      AND i.answer_policy_key='fixture.exact' AND i.answer_policy_version=1
    FOR UPDATE OF a
  `, [owner, input.itemId]);
  if (!run.rowCount) throw new PracticeRequestError(404);
  const receipt = await recordPracticeResponse(db, owner, input);
  if (!run.rows[0].completed_at) {
    // Exact text comparison is confined to this single synthetic fixture.
    await db.query(`
      UPDATE public.practice_response r SET correct=CASE WHEN unsure THEN NULL ELSE EXISTS (
        SELECT FROM public.practice_accepted_answer k WHERE k.item_id=r.item_id AND k.answer=r.answer
      ) END WHERE r.item_id=$1
    `, [input.itemId]);
    await db.query("UPDATE public.practice_assessment SET completed_at=clock_timestamp() WHERE id=$1 AND person_id=$2",
      [run.rows[0].id, owner]);
  }
  return receipt;
}
