#!/usr/bin/env bash
# Validate ESPR migrations against a throwaway PostgreSQL server. Never point this at Supabase.
#
# Requires: psql, python3, and libpq variables (PGHOST, PGPORT, PGUSER, PGPASSWORD) for a superuser
# on a disposable server. Used by .github/workflows/database-validation.yml (PostgreSQL 17) and
# usable inside any cloud session that can start a local server.
#
# Steps: fresh database -> Supabase platform stub -> baseline migration -> catalog comparison with
# supabase/tests/baseline_catalog.json (live snapshot) -> remaining migrations in order ->
# supabase/tests/*.sql assertions.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB="${ESPR_VALIDATE_DB:-espr_validate}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
PSQL=(psql -X -q -v ON_ERROR_STOP=1)
case "${PGHOST:-}" in *supabase.co*|*supabase.com*|*pooler*) echo "Refusing to run against a Supabase host"; exit 2;; esac

server_major="$("${PSQL[@]}" -At -d postgres -c 'show server_version_num' | cut -c1-2)"
echo "PostgreSQL server major version: $server_major"

"${PSQL[@]}" -d postgres -c "DROP DATABASE IF EXISTS $DB" -c "CREATE DATABASE $DB"
"${PSQL[@]}" -d "$DB" -f "$ROOT/supabase/tests/platform_stub.sql"

mapfile -t MIGRATIONS < <(ls "$ROOT"/supabase/migrations/*.sql | sort)
BASELINE="${MIGRATIONS[0]}"
prepare() {  # PostgreSQL < 17 has no MAINTAIN privilege; strip it for older test servers only.
  if [ "$server_major" -lt 17 ]; then
    sed -E 's/, MAINTAIN//; s/GRANT MAINTAIN ON [^;]*;//' "$1" > "$WORK/$(basename "$1")"
    echo "$WORK/$(basename "$1")"
  else
    echo "$1"
  fi
}

echo "== Applying baseline $(basename "$BASELINE")"
"${PSQL[@]}" -d "$DB" -1 -f "$(prepare "$BASELINE")"

echo "== Comparing rebuilt catalog with live snapshot"
python3 "$ROOT/scripts/db_catalog.py" extract --psql "dbname=$DB" "$WORK/rebuilt.json"
IGNORE=(); [ "$server_major" -lt 17 ] && IGNORE=(--ignore-maintain)
python3 "$ROOT/scripts/db_catalog.py" compare "$ROOT/supabase/tests/baseline_catalog.json" "$WORK/rebuilt.json" "${IGNORE[@]}"

echo "== Baseline must refuse to re-apply over existing objects"
if "${PSQL[@]}" -d "$DB" -1 -f "$(prepare "$BASELINE")" >/dev/null 2>&1; then
  echo "FAIL: baseline re-applied without error"; exit 1
fi
echo "PASS: second application rejected"

for m in "${MIGRATIONS[@]:1}"; do
  echo "== Applying $(basename "$m")"
  "${PSQL[@]}" -d "$DB" -1 -f "$(prepare "$m")"
done

passed=0
for t in "$ROOT"/supabase/tests/[0-9]*.sql; do
  echo "== Test $(basename "$t")"
  if ! "${PSQL[@]}" -d "$DB" -f "$t" > "$WORK/out.log" 2>&1; then
    grep -E 'PASS|FAIL|ERROR' "$WORK/out.log" || cat "$WORK/out.log"
    echo "VALIDATION FAILED in $(basename "$t")"; exit 1
  fi
  grep -oE 'PASS .*' "$WORK/out.log" || true
  passed=$((passed + $(grep -c 'PASS ' "$WORK/out.log" || true)))
done
echo "VALIDATION PASSED: $passed assertions"
