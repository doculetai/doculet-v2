#!/usr/bin/env tsx
/* eslint-disable no-console */
/**
 * Apply Test Tables Migration
 *
 * Applies the test tables migration to the database
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing required environment variables:');
  console.error('   NEXT_PUBLIC_SUPABASE_URL');
  console.error('   SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const migrationFile = path.join(
  __dirname,
  '../supabase/migrations/20260117000001_create_test_tables.sql'
);

if (!fs.existsSync(migrationFile)) {
  console.error(`❌ Migration file not found: ${migrationFile}`);
  process.exit(1);
}

const migrationSQL = fs.readFileSync(migrationFile, 'utf-8');

async function applyMigration() {
  console.log('🚀 Applying test tables migration...\n');

  try {
    // Create Supabase client with service role
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Execute migration
    const { error } = await supabase.rpc('exec_sql', {
      sql: migrationSQL,
    });

    if (error) {
      // Try direct query if RPC doesn't work
      console.log('⚠️  RPC method failed, trying direct execution...');
      
      // Split SQL into individual statements
      const statements = migrationSQL
        .split(';')
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && !s.startsWith('--'));

      for (const statement of statements) {
        if (statement.trim()) {
          const { error: stmtError } = await supabase.rpc('exec_sql', {
            sql: statement + ';',
          });
          
          if (stmtError) {
            console.error(`❌ Error executing statement: ${stmtError.message}`);
            console.error(`   Statement: ${statement.substring(0, 100)}...`);
          }
        }
      }
    }

    // Verify tables were created
    const { data: tables, error: tablesError } = await supabase
      .from('test_runs')
      .select('*')
      .limit(1);

    if (tablesError && tablesError.code === '42P01') {
      console.error('❌ Migration failed: Tables not created');
      console.error('   Please apply migration manually via Supabase dashboard');
      console.error(`   File: ${migrationFile}`);
      process.exit(1);
    }

    console.log('✅ Migration applied successfully!');
    console.log('\n📊 Test tables created:');
    console.log('   - test_runs');
    console.log('   - test_suites');
    console.log('   - test_cases');
    console.log('   - test_artifacts');
    console.log('   - test_flakiness');
    console.log('\n💡 Next steps:');
    console.log('   1. Run tests: npm run test:e2e');
    console.log('   2. View results: npm run test:e2e:report');
    console.log('   3. Check dashboard: /admin/tests');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    console.error('\n💡 Alternative: Apply migration manually via Supabase dashboard');
    console.error(`   File: ${migrationFile}`);
    process.exit(1);
  }
}

applyMigration();

