/**
 * Test Outbox Setup Script
 *
 * Verifies that the outbox and DLQ tables are properly configured
 * and can be accessed from the application.
 */

import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import { EventOutbox } from '@/infrastructure/events/outbox/event-outbox'
import { DeadLetterQueue } from '@/infrastructure/events/outbox/dead-letter-queue'

async function testOutboxSetup() {
  console.log('🧪 Testing Outbox Setup...\n')

  const client = createAdminClient()
  const outbox = new EventOutbox(client)
  const dlq = new DeadLetterQueue(client)

  const results = {
    outboxTable: false,
    dlqTable: false,
    outboxWrite: false,
    outboxRead: false,
    dlqRead: false,
  }

  try {
    // Test 1: Check outbox table exists
    console.log('1️⃣  Checking event_outbox table...')
    const { data: outboxCheck, error: outboxError } = await client
      .from('event_outbox')
      .select('id')
      .limit(1)

    if (outboxError && outboxError.code !== 'PGRST116') {
      console.error('   ❌ Outbox table error:', outboxError.message)
    } else {
      results.outboxTable = true
      console.log('   ✅ Outbox table accessible')
    }

    // Test 2: Check DLQ table exists
    console.log('\n2️⃣  Checking event_dead_letter_queue table...')
    const { data: dlqCheck, error: dlqError } = await client
      .from('event_dead_letter_queue')
      .select('id')
      .limit(1)

    if (dlqError && dlqError.code !== 'PGRST116') {
      console.error('   ❌ DLQ table error:', dlqError.message)
    } else {
      results.dlqTable = true
      console.log('   ✅ DLQ table accessible')
    }

    // Test 3: Test outbox write (add a test event)
    console.log('\n3️⃣  Testing outbox write...')
    const testEvent = {
      eventId: crypto.randomUUID(),
      eventType: 'test.event',
      aggregateId: crypto.randomUUID(),
      aggregateType: 'test',
      payload: { test: true },
      occurredAt: new Date(),
    }

    const addResult = await outbox.addEvents([testEvent])
    if (addResult.ok) {
      results.outboxWrite = true
      console.log('   ✅ Can write to outbox')
    } else {
      console.error('   ❌ Outbox write failed:', addResult.error.message)
    }

    // Test 4: Test outbox read
    console.log('\n4️⃣  Testing outbox read...')
    const readResult = await outbox.getPendingEvents(10)
    if (readResult.ok) {
      results.outboxRead = true
      console.log(`   ✅ Can read from outbox (${readResult.value.length} pending events)`)
    } else {
      console.error('   ❌ Outbox read failed:', readResult.error.message)
    }

    // Test 5: Test DLQ read
    console.log('\n5️⃣  Testing DLQ read...')
    const dlqReadResult = await dlq.getUnresolvedEvents(10)
    if (dlqReadResult.ok) {
      results.dlqRead = true
      console.log(`   ✅ Can read from DLQ (${dlqReadResult.value.length} unresolved events)`)
    } else {
      console.error('   ❌ DLQ read failed:', dlqReadResult.error.message)
    }

    // Summary
    console.log('\n' + '='.repeat(50))
    console.log('📊 Test Results Summary:')
    console.log('='.repeat(50))
    console.log(`Outbox Table:     ${results.outboxTable ? '✅' : '❌'}`)
    console.log(`DLQ Table:        ${results.dlqTable ? '✅' : '❌'}`)
    console.log(`Outbox Write:      ${results.outboxWrite ? '✅' : '❌'}`)
    console.log(`Outbox Read:       ${results.outboxRead ? '✅' : '❌'}`)
    console.log(`DLQ Read:          ${results.dlqRead ? '✅' : '❌'}`)
    console.log('='.repeat(50))

    const allPassed = Object.values(results).every((v) => v === true)
    if (allPassed) {
      console.log('\n🎉 All tests passed! Outbox setup is working correctly.')
      return 0
    } else {
      console.log('\n⚠️  Some tests failed. Please review the errors above.')
      return 1
    }
  } catch (error) {
    console.error('\n❌ Test failed with error:', error)
    return 1
  }
}

// Run if executed directly
if (require.main === module) {
  testOutboxSetup()
    .then((exitCode) => {
      process.exit(exitCode)
    })
    .catch((error) => {
      console.error('Fatal error:', error)
      process.exit(1)
    })
}

export { testOutboxSetup }

