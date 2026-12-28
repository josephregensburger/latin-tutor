// Run with Node 24. No school content and no initial learner history.
import process from "node:process";
import { URL } from "node:url";
import console from "node:console";
import { Client } from "pg";
import { developmentPeople, developmentTarget } from "../apps/api/database/development-identity.ts";

const connectionString = developmentTarget(process.env.PRACTICE_DATABASE_URL);
const db = new Client({ connectionString });
await db.connect();
try {
  await db.query("BEGIN");
  const target = await db.query(`
    SELECT current_database() AS name, current_user AS login, rolsuper
    FROM pg_roles WHERE rolname = current_user
  `);
  const row = target.rows[0];
  if (row.name !== new URL(connectionString).pathname.slice(1) || row.login !== "latin_test" || row.rolsuper) {
    throw new Error("Unexpected seed target");
  }
  await db.query("LOCK TABLE public.person, public.competency IN SHARE ROW EXCLUSIVE MODE");
  const ids = [developmentPeople.parent, developmentPeople.student];
  const existing = await db.query(`
    SELECT id FROM public.person WHERE id IN ($1,$2)
    UNION ALL SELECT id FROM public.competency WHERE competency_key='la.synthetic.m15' OR id=-1501
  `, ids);
  if (existing.rowCount === 0) {
    await db.query("INSERT INTO public.person(id,is_test_user) VALUES ($1,true),($2,false)", ids);
    await db.query(`
      INSERT INTO public.competency(id,competency_key,language_code,title)
      VALUES (-1501,'la.synthetic.m15','la','Synthetic fixture · copy a token')
    `);
  }
  const verified = await db.query(`
    SELECT 1 FROM public.person p, public.person s, public.competency c
    WHERE p.id=$1 AND p.is_test_user AND s.id=$2 AND NOT s.is_test_user
      AND c.id=-1501 AND c.competency_key='la.synthetic.m15' AND c.language_code='la'
      AND c.title='Synthetic fixture · copy a token'
  `, ids);
  if (verified.rowCount !== 1) throw new Error("Conflicting development fixtures. No changes applied.");
  await db.query("COMMIT");
  console.log("Verified synthetic development identities and shared competency. No history seeded.");
} finally {
  await db.end();
}
