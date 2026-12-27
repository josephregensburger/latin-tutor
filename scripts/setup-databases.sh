#!/bin/sh
set -eu
cd "$(dirname "$0")/.."

# Always administer the Compose service, never an ambient DATABASE_URL.
admin() {
  docker compose exec -T database sh -c '
    exec psql -X -qAt -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"
  '
}
dev=$(admin <<'SQL'
SELECT current_database() WHERE current_user <> 'latin_test' AND current_user = pg_get_userbyid((SELECT datdba FROM pg_database WHERE datname = current_database()));
SQL
)
case "$dev" in
  ''|*[!a-z0-9_]*|postgres|template[01]|*_test) echo "Unexpected development database" >&2; exit 1 ;;
esac
[ "${#dev}" -le 58 ] || exit 1
test_db="${dev}_test"
role=latin_test
file=.env.test.local
if [ ! -e "$file" ]; then
  (umask 077; set -C; password=$(openssl rand -hex 32)
   printf 'TEST_DATABASE_PASSWORD=%s\n' "$password" > "$file")
fi
password=$(sed -n 's/^TEST_DATABASE_PASSWORD=//p' "$file")
case "$password" in ''|*[!0-9a-f]*) echo "Invalid test password file" >&2; exit 1 ;; esac
[ "${#password}" -eq 64 ] || exit 1

# Refuse to take over an existing database or reuse a privileged login.
safe=$(admin <<SQL
SELECT NOT EXISTS (
  SELECT FROM pg_database WHERE datname = '$test_db' AND pg_get_userbyid(datdba) <> '$role'
) AND NOT EXISTS (
  SELECT FROM pg_roles WHERE rolname = '$role' AND
    (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR NOT rolcanlogin
     OR EXISTS (SELECT FROM pg_auth_members WHERE member = pg_roles.oid))
);
SQL
)
[ "$safe" = t ] || { echo "Check existing test database owner or role privileges" >&2; exit 1; }
admin <<SQL
BEGIN;
REVOKE CONNECT ON DATABASE "$dev" FROM PUBLIC;
GRANT CONNECT ON DATABASE "$dev" TO CURRENT_USER;
SELECT 'CREATE ROLE $role LOGIN PASSWORD ''$password'''
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '$role') \gexec
REVOKE CONNECT ON DATABASE "$dev" FROM $role;
COMMIT;
SELECT 'CREATE DATABASE "$test_db" OWNER $role'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '$test_db') \gexec
REVOKE CONNECT ON DATABASE "$test_db" FROM PUBLIC;
\connect "$test_db"
SELECT 'CREATE EXTENSION IF NOT EXISTS pg_jsonschema WITH SCHEMA public'
WHERE EXISTS (SELECT FROM pg_available_extensions WHERE name = 'pg_jsonschema') \gexec
SQL

# Use TCP to exercise password authentication instead of local socket trust.
probe() {
  printf '%s\n' "$password" | docker compose exec -T database sh -c '
    read -r PGPASSWORD
    export PGPASSWORD
    exec psql -X -wAt -h 127.0.0.1 -U latin_test -d "$1" -c "SELECT current_database()"
  ' sh "$1"
}
[ "$(probe "$test_db")" = "$test_db" ] || exit 1
if result=$(probe "$dev" 2>&1); then
  echo "Test login unexpectedly connected to development" >&2
  exit 1
fi
case "$result" in
  *"permission denied for database"*) echo "Verified $dev and $test_db. Test login denied development access." ;;
  *) echo "$result" >&2; exit 1 ;;
esac
