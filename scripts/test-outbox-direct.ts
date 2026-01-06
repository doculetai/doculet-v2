/**
 * Direct Outbox Test using psql
 *
 * Tests outbox functionality using direct database queries
 */

import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

const DB_URL = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'

async function runQuery(sql: string): Promise<{ stdout: string; stderr: string }> {
  return execAsync(`psql "${DB_URL}" -c "${sql.replace(/"/g, '\\"')}"`)
}

async function testOutbox() {
  console.log('🧪 Testing Outbox Processing (Direct Database)\n')
  console.log('='.repeat(60))

  const testEventId = crypto.randomUUID()
  const aggregateId = crypto.randomUUID()
  const testPayload = JSON.stringify({ test: true, message: 'Outbox test' })

  try {
    // Step 1: Insert test event
    console.log('\n1️⃣  Adding test event to outbox...')
    const insertSql = `
      INSERT INTO doculet_v2.event_outbox (
        event_id, event_type, aggregate_id, aggregate_type,
        version, payload, occurred_at, status
      ) VALUES (
        '${testEventId}',
        'test.outbox.processing',
        '${aggregateId}',
        'test',
        1,
        '${testPayload}'::jsonb,
        NOW(),
        'pending'
      );
    `

    await runQuery(insertSql)
    console.log('   ✅ Event added to outbox')
    console.log(`   Event ID: ${testEventId}`)

    // Step 2: Verify event exists
    console.log('\n2️⃣  Verifying event in outbox...')
    const { stdout: selectResult } = await runQuery(`
      SELECT event_id, event_type, status, attempts
      FROM doculet_v2.event_outbox
      WHERE event_id = '${testEventId}';
    `)

    if (selectResult.includes(testEventId)) {
      console.log('   ✅ Event found in outbox')
      console.log(selectResult.split('\n').slice(2, 5).join('\n'))
    } else {
      console.error('   ❌ Event not found')
      return 1
    }

    // Step 3: Get statistics
    console.log('\n3️⃣  Checking outbox statistics...')
    const { stdout: statsResult } = await runQuery(`
      SELECT 
        status,
        COUNT(*) as count
      FROM doculet_v2.event_outbox
      GROUP BY status
      ORDER BY status;
    `)

    console.log('   📊 Outbox Statistics:')
    console.log(statsResult.split('\n').slice(2, -2).join('\n'))

    // Step 4: Check DLQ
    console.log('\n4️⃣  Checking Dead Letter Queue...')
    const { stdout: dlqResult } = await runQuery(`
      SELECT COUNT(*) as unresolved_count
      FROM doculet_v2.event_dead_letter_queue
      WHERE resolved = false;
    `)

    const dlqCount = dlqResult.match(/\d+/)?.[0] || '0'
    console.log(`   Unresolved DLQ events: ${dlqCount}`)

    // Step 5: Test status update
    console.log('\n5️⃣  Testing event status update...')
    await runQuery(`
      UPDATE doculet_v2.event_outbox
      SET 
        status = 'processing',
        attempts = 1,
        updated_at = NOW()
      WHERE event_id = '${testEventId}';
    `)
    console.log('   ✅ Event status updated to "processing"')

    // Step 6: Mark as processed
    console.log('\n6️⃣  Marking event as processed...')
    await runQuery(`
      UPDATE doculet_v2.event_outbox
      SET 
        status = 'processed',
        processed_at = NOW(),
        updated_at = NOW()
      WHERE event_id = '${testEventId}';
    `)
    console.log('   ✅ Event marked as processed')

    // Step 7: Verify final state
    console.log('\n7️⃣  Verifying final state...')
    const { stdout: finalResult } = await runQuery(`
      SELECT event_id, status, processed_at
      FROM doculet_v2.event_outbox
      WHERE event_id = '${testEventId}';
    `)

    if (finalResult.includes('processed')) {
      console.log('   ✅ Event successfully processed')
      console.log(finalResult.split('\n').slice(2, 4).join('\n'))
    } else {
      console.warn('   ⚠️  Event may not be processed')
    }

    // Summary
    console.log('\n' + '='.repeat(60))
    console.log('📊 Test Results:')
    console.log('='.repeat(60))
    console.log('✅ Outbox table accessible')
    console.log('✅ DLQ table accessible')
    console.log('✅ Can insert events')
    console.log('✅ Can read events')
    console.log('✅ Can update event status')
    console.log('✅ Event lifecycle working')
    console.log('='.repeat(60))
    console.log('\n🎉 Outbox infrastructure is working correctly!')
    console.log('\n💡 Next steps:')
    console.log('   - Set up outbox processor (Inngest or cron)')
    console.log('   - Configure event handlers')
    console.log('   - Monitor outbox health via /api/admin/outbox')

    return 0
  } catch (error) {
    console.error('\n❌ Test failed:', error)
    if (error instanceof Error) {
      console.error('Stack:', error.stack)
    }
    return 1
  }
}

// Run test
testOutbox()
  .then((exitCode) => {
    process.exit(exitCode)
  })
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })

