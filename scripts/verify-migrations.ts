/**
 * Migration Verification Script
 *
 * Verifies that all required migrations for P2 enhancements are applied.
 * Run this after deploying migrations to ensure tables exist.
 */

import { createAdminClient } from '@/infrastructure/persistence/supabase/client'

interface MigrationCheck {
  table: string
  exists: boolean
  columns?: string[]
}

/**
 * Verify that outbox and DLQ tables exist
 */
export async function verifyP2Migrations(): Promise<{
  success: boolean
  checks: MigrationCheck[]
  errors: string[]
}> {
  const client = createAdminClient()
  const checks: MigrationCheck[] = []
  const errors: string[] = []

  // Check event_outbox table
  try {
    const { data, error } = await client
      .from('event_outbox')
      .select('id, event_id, event_type, status')
      .limit(1)

    if (error && error.code !== 'PGRST116') {
      checks.push({ table: 'event_outbox', exists: false })
      errors.push(`event_outbox table check failed: ${error.message}`)
    } else {
      checks.push({
        table: 'event_outbox',
        exists: true,
        columns: ['id', 'event_id', 'event_type', 'status'],
      })
    }
  } catch (error) {
    checks.push({ table: 'event_outbox', exists: false })
    errors.push(`event_outbox table error: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }

  // Check event_dead_letter_queue table
  try {
    const { data, error } = await client
      .from('event_dead_letter_queue')
      .select('id, event_id, failure_reason, resolved')
      .limit(1)

    if (error && error.code !== 'PGRST116') {
      checks.push({ table: 'event_dead_letter_queue', exists: false })
      errors.push(`event_dead_letter_queue table check failed: ${error.message}`)
    } else {
      checks.push({
        table: 'event_dead_letter_queue',
        exists: true,
        columns: ['id', 'event_id', 'failure_reason', 'resolved'],
      })
    }
  } catch (error) {
    checks.push({ table: 'event_dead_letter_queue', exists: false })
    errors.push(
      `event_dead_letter_queue table error: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }

  const success = checks.every((check) => check.exists) && errors.length === 0

  return {
    success,
    checks,
    errors,
  }
}

/**
 * Run verification (for CLI usage)
 */
if (require.main === module) {
  verifyP2Migrations()
    .then((result) => {
      console.log('Migration Verification Results:')
      console.log('================================')
      console.log(`Success: ${result.success ? '✅' : '❌'}`)
      console.log('')

      result.checks.forEach((check) => {
        console.log(`${check.exists ? '✅' : '❌'} ${check.table}`)
        if (check.columns) {
          console.log(`   Columns: ${check.columns.join(', ')}`)
        }
      })

      if (result.errors.length > 0) {
        console.log('')
        console.log('Errors:')
        result.errors.forEach((error) => {
          console.log(`  - ${error}`)
        })
      }

      process.exit(result.success ? 0 : 1)
    })
    .catch((error) => {
      console.error('Verification failed:', error)
      process.exit(1)
    })
}


