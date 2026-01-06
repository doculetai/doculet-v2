#!/bin/bash
# Apply Supabase migrations to cloud database
set -e

DB_URL="postgres://postgres.lkbomwzfkuigafgxwyvg:ecPNHHNfrSw9pH2u@aws-1-us-east-1.pooler.supabase.com:5432/postgres?sslmode=require"
MIGRATIONS_DIR="supabase/migrations"

echo "🚀 Applying migrations to cloud database..."
echo ""

# List of migrations in order
MIGRATIONS=(
  "20260105000001_create_doculet_v2_schema.sql"
  "20260105000002_create_core_tables.sql"
  "20260105000003_create_auth_tables.sql"
  "20260105000004_create_disbursement_tables.sql"
  "20260105000005_create_document_shares_table.sql"
  "20260105000006_create_domain_events_table.sql"
  "20260105000007_enable_rls_all_tables.sql"
  "20260105000008_create_rls_helper_functions.sql"
  "20260105000009_create_materialized_views.sql"
  "20260105000010_create_rls_policies.sql"
  "20260105000020_create_auto_triggers.sql"
  "20260105000021_create_database_functions.sql"
  "20260105000022_create_performance_indexes.sql"
  "20260105000023_create_branding_config_table.sql"
  "20260105000024_extend_branding_config.sql"
  "20260106000001_create_payment_tables.sql"
)

for migration in "${MIGRATIONS[@]}"; do
  if [ -f "$MIGRATIONS_DIR/$migration" ]; then
    echo "📄 Applying: $migration"
    psql "$DB_URL" -f "$MIGRATIONS_DIR/$migration" || {
      echo "❌ Failed to apply $migration"
      exit 1
    }
    echo "✅ Applied: $migration"
    echo ""
  else
    echo "⚠️  Migration file not found: $migration"
  fi
done

echo "🎉 All migrations applied successfully!"
