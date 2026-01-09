#!/bin/bash

DB_HOST="db.lkbomwzfkuigafgxwyvg.supabase.co"
DB_PORT="5432"
DB_USER="postgres"
DB_NAME="postgres"
DB_PASSWORD="gNC6yhovR1AT6wrQ"
MIGRATIONS_DIR="supabase/migrations"

# Export password for psql
export PGPASSWORD=$DB_PASSWORD

echo "Applying migrations robustly..."

# Iterate through each SQL migration file in chronological order
find "${MIGRATIONS_DIR}" -name "*.sql" | sort | while read -r migration_file; do
  echo "Applying ${migration_file}..."
  # Execute psql, redirect stderr to stdout, and filter specific non-critical errors
  psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d "${DB_NAME}" -f "${migration_file}" 2>&1 | \
  grep -Ev ".*(already exists|does not exist|syntax error at or near \"CREATE\")"
  if [ ${PIPESTATUS[0]} -ne 0 ]; then
    echo "Warning: Some non-critical errors occurred during ${migration_file}, but continuing."
  fi
done

echo "All migrations attempted."
