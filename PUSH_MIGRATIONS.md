# Push Migrations to Cloud Supabase

## Current Status

✅ **Local migrations**: All 15 migrations applied successfully  
⏸️ **Cloud migrations**: Projects are paused - need to unpause first

## Available Cloud Projects

1. **EXJAM** (gswpfaiqfwtudnwyilwn) - East US (Ohio)
2. **supabase-gray-xylophone** (siaepmycbrwbgmlejsoz) - East US (North Virginia)

## Steps to Push Migrations

### Option 1: Using Supabase CLI (Recommended)

1. **Unpause a project** in the Supabase dashboard:
   - Go to https://supabase.com/dashboard
   - Select your project
   - Click "Unpause" if it's paused

2. **Link to the project**:
   ```bash
   # For EXJAM project
   supabase link --project-ref gswpfaiqfwtudnwyilwn
   
   # OR for supabase-gray-xylophone project
   supabase link --project-ref siaepmycbrwbgmlejsoz
   ```

3. **Push all migrations**:
   ```bash
   supabase db push
   ```

4. **Verify migrations**:
   ```bash
   supabase migration list
   ```

### Option 2: Using the Script

Run the provided script:
```bash
./push-migrations-to-cloud.sh gswpfaiqfwtudnwyilwn
# OR
./push-migrations-to-cloud.sh siaepmycbrwbgmlejsoz
```

### Option 3: Manual via Supabase Dashboard

If CLI doesn't work, you can run migrations manually:

1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Copy and paste each migration file in order:
   - `supabase/migrations/20260105000001_create_doculet_v2_schema.sql`
   - `supabase/migrations/20260105000002_create_core_tables.sql`
   - ... (all 15 files in order)
   - `supabase/migrations/20260106000001_create_payment_tables.sql`

## Migration Files (in order)

1. ✅ `20260105000001_create_doculet_v2_schema.sql`
2. ✅ `20260105000002_create_core_tables.sql`
3. ✅ `20260105000003_create_auth_tables.sql`
4. ✅ `20260105000004_create_disbursement_tables.sql`
5. ✅ `20260105000005_create_document_shares_table.sql`
6. ✅ `20260105000006_create_domain_events_table.sql`
7. ✅ `20260105000007_enable_rls_all_tables.sql`
8. ✅ `20260105000008_create_rls_helper_functions.sql`
9. ✅ `20260105000009_create_materialized_views.sql`
10. ✅ `20260105000010_create_rls_policies.sql`
11. ✅ `20260105000020_create_auto_triggers.sql`
12. ✅ `20260105000021_create_database_functions.sql`
13. ✅ `20260105000022_create_performance_indexes.sql`
14. ✅ `20260105000023_create_branding_config_table.sql`
15. ✅ `20260105000024_extend_branding_config.sql`
16. ✅ `20260106000001_create_payment_tables.sql` (fixed RLS policies)

## Troubleshooting

### Project is paused
- Go to Supabase dashboard and unpause the project
- Wait a few minutes for the project to fully start

### Migration conflicts
- If migrations already exist in cloud, use `supabase db push --include-all` to force push
- Or reset cloud database (⚠️ **WARNING**: This will delete all data)

### Connection issues
- Ensure you're logged in: `supabase login`
- Check your project access permissions

## Verification

After pushing, verify in Supabase dashboard:
- Go to Database → Migrations
- All 15 migrations should be listed
- Check that `doculet_v2` schema exists
- Verify tables are created in the schema

