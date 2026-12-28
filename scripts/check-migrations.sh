#!/bin/sh
# Only ever migrate databases in the fresh container created below.
set -eu
unset DATABASE_URL TEST_DATABASE_URL DATABASE_USERNAME DATABASE_PASSWORD
prisma=node_modules/.bin/prisma
node -e 'require("node:assert/strict").equal(require("./node_modules/prisma/package.json").version, require("./package.json").devDependencies.prisma)'
npm run db:generate
"$prisma" migration check

image=latin-tutor-pg17:0.3.4
password=$(openssl rand -hex 24)
test_password=$(openssl rand -hex 24)
container=$(docker run --rm --pull=never -d --tmpfs /var/lib/postgresql/data \
  -e POSTGRES_PASSWORD="$password" -p 127.0.0.1::5432 "$image")
trap 'docker stop "$container" >/dev/null' EXIT
trap 'exit 1' HUP INT TERM

attempts=0
until docker exec "$container" pg_isready -q -h 127.0.0.1 -U postgres; do
  attempts=$((attempts+1))
  [ "$attempts" -lt 60 ] || { echo 'PostgreSQL startup timeout' >&2; exit 1; }
  sleep 1
done
address=$(docker port "$container" 5432/tcp)
case "$address" in 127.0.0.1:*) ;; *) echo 'Expected loopback binding' >&2; exit 1 ;; esac
run_sql() {
  docker exec -i "$container" psql -X -q -v ON_ERROR_STOP=1 -U "$1" -d "$2"
}
run_sql postgres postgres <<SQL
CREATE DATABASE development_test;
CREATE DATABASE shadow_test;
REVOKE CONNECT ON DATABASE development_test, shadow_test FROM PUBLIC;
CREATE ROLE latin_test LOGIN PASSWORD '$test_password';
CREATE DATABASE restricted_test OWNER latin_test;
\connect restricted_test
CREATE EXTENSION pg_jsonschema WITH SCHEMA public;
SQL

# Prisma 8 plans offline. Replay the graph independently for the shadow check.
for db in development_test shadow_test restricted_test; do
  user=postgres
  secret=$password
  if [ "$db" = restricted_test ]; then
    user=latin_test
    secret=$test_password
  fi
  export DATABASE_URL="postgresql://$user:$secret@$address/$db"
  echo "Checking $db as $user"
  node --input-type=module - "$db" "$user" <<'JS'
import pg from 'pg';
import assert from 'node:assert/strict';
const client = new pg.Client({connectionString: process.env.DATABASE_URL});
await client.connect();
try {
  const {rows: [target]} = await client.query(`
    SELECT current_database() AS db, current_user AS login,
           current_setting('server_version_num')::int / 10000 AS major,
           (SELECT default_version FROM pg_available_extensions WHERE name='pg_jsonschema') AS extension,
           NOT EXISTS (SELECT FROM pg_tables WHERE schemaname='public') AS empty`);
  assert.deepEqual(target, {db: process.argv[2], login: process.argv[3], major: 17, extension: '0.3.4', empty: true});
} finally {
  await client.end();
}
JS
  # Exercise the upgrade from populated pre-gloss storage as well as clean installs.
  if [ "$db" = development_test ]; then
    "$prisma" db migrate --to 29288d64596b3940ef7868e475e3d94e001c94b5b788593fcd65e7e541eed5db --no-advance-ref
    run_sql "$user" "$db" <<'SQL'
INSERT INTO lexeme(id,language_code,lemma,part_of_speech) VALUES (-950,'la','synthetic','NOUN');
INSERT INTO principal_part_role(id,language_code,part_of_speech,code,description)
VALUES (-952,'la','NOUN','GENITIVE_SINGULAR','Existing synthetic description');
INSERT INTO principal_part(lexeme_id,language_code,part_of_speech,role_id,ordinal,citation_text)
VALUES (-950,'la','NOUN',-952,2,'-fixture');
INSERT INTO lexical_sense(id,lexeme_id,gloss,source_reference,review_status)
VALUES (-951,-950,'legacy fixture','fixture:legacy','APPROVED');
SQL
    "$prisma" db migrate --to pre-member-links --no-advance-ref
    run_sql "$user" "$db" <<'SQL'
INSERT INTO course_run(id,course_key,name,academic_year,language_code)
VALUES (-950,'upgrade-fixture','Synthetic','fixture','la');
INSERT INTO curriculum_list(id,course_run_id,language_code,list_key,title,kind)
VALUES (-950,-950,'la','upgrade','Synthetic','VOCABULARY');
INSERT INTO curriculum_list_member(list_id,ordinal,language_code,lexeme_id,source_text)
VALUES (-950,1,'la',-950,'original'),(-950,3,'la',-950,NULL);
INSERT INTO curriculum_list_member_sense(list_id,ordinal,lexeme_id,sense_id)
VALUES (-950,1,-950,-951);
INSERT INTO curriculum_list_member_gloss(list_id,ordinal,sense_id,gloss_id)
SELECT -950,1,-951,id FROM lexical_gloss WHERE sense_id=-951;
SQL
  fi
  npm run db:migrate -- --no-advance-ref
  if [ "$db" = development_test ]; then
    run_sql "$user" "$db" <<'SQL'
DO $$
BEGIN
  IF (SELECT count(*) FROM curriculum_list_member_lexeme
      WHERE list_id=-950 AND lexeme_id=-950 AND ordinal IN (1,3)) <> 2
    OR NOT EXISTS (
      SELECT FROM curriculum_list_member m
      JOIN curriculum_list_member_lexeme l USING (list_id,ordinal,lexeme_id)
      JOIN curriculum_list_member_sense s USING (list_id,ordinal,lexeme_id)
      JOIN curriculum_list_member_gloss g USING (list_id,ordinal,sense_id)
      WHERE m.list_id=-950 AND m.ordinal=1 AND m.source_text='original' AND s.sense_id=-951
    ) THEN RAISE EXCEPTION 'Legacy curriculum links lost'; END IF;
  IF NOT EXISTS (
    SELECT FROM principal_part p JOIN principal_part_role r ON r.id=p.role_id
    WHERE p.lexeme_id=-950 AND p.role_id=-952 AND p.ordinal=2 AND p.citation_text='-fixture'
      AND p.availability='PRESENT' AND p.review_status='PENDING'
      AND r.description='Existing synthetic description'
  ) THEN RAISE EXCEPTION 'Legacy principal part migration failed'; END IF;
  IF NOT EXISTS (
    SELECT FROM lexical_sense s JOIN lexical_gloss g ON g.sense_id=s.id
    JOIN lexical_sense_source ss ON ss.sense_id=s.id
    JOIN lexical_gloss_source gs ON gs.gloss_id=g.id
    WHERE s.id=-951 AND s.review_status='APPROVED' AND g.review_status='PENDING'
      AND g.language_code='und' AND g.gloss='legacy fixture'
      AND ss.source_reference='fixture:legacy' AND gs.source_reference=ss.source_reference
  ) THEN RAISE EXCEPTION 'Legacy translation migration failed'; END IF;
END $$;
SQL
  fi
  "$prisma" db verify
  run_sql "$user" "$db" <<'SQL'
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_extension WHERE extname='pg_jsonschema'
    AND extversion='0.3.4' AND extnamespace='public'::regnamespace) THEN
    RAISE EXCEPTION 'Expected pg_jsonschema 0.3.4 in public';
  END IF;
END $$;
SQL
  for suite in lexical curriculum competency-state assessments; do
    run_sql "$user" "$db" < "scripts/check-$suite.sql" >/dev/null
    echo "$db: $suite passed"
  done
  # Ignore the random psql restriction token in recent pg_dump releases.
  dump=$(docker exec "$container" pg_dump -U postgres -d "$db" --schema-only --schema=public --no-owner --no-privileges)
  schema=$(printf '%s\n' "$dump" | sed '/^\\restrict /d; /^\\unrestrict /d')
  if [ "$db" = development_test ]; then
    expected=$schema
  else
    [ "$schema" = "$expected" ] || { echo "Public schema mismatch in $db" >&2; exit 1; }
  fi
done
echo 'All three public schemas match.'
npm run db:migrate -- --no-advance-ref
PRACTICE_DATABASE_URL=$DATABASE_URL npm run db:seed:practice
PRACTICE_DATABASE_URL=$DATABASE_URL npm run db:seed:practice
M15_DISPOSABLE_URL=$DATABASE_URL TEST_DATABASE_URL=$DATABASE_URL npm test
