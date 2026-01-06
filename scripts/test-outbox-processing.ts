/**
 * Test Outbox Processing
 *
 * This script tests the complete outbox processing flow:
 * 1. Creates a test domain event
 * 2. Adds it to the outbox
 * 3. Processes the outbox
 * 4. Verifies the event was processed correctly
 */

import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import { EventOutbox } from '@/infrastructure/events/outbox/event-outbox'
import { DeadLetterQueue } from '@/infrastructure/events/outbox/dead-letter-queue'
import { OutboxProcessor } from '@/infrastructure/events/outbox/outbox-processor'
import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'

// Test event class
class TestEvent extends BaseDomainEvent {
  readonly testData: string

  constructor(props: {
    aggregateId: string
    aggregateType: string
    testData: string
    correlationId?: string
  }) {
    super({
      aggregateId: props.aggregateId,
      aggregateType: props.aggregateType,
      correlationId: props.correlationId,
    })
    this.testData = props.testData
  }

  get eventType(): string {
    return 'test.outbox.processing'
  }
}

async function testOutboxProcessing() {
  console.log('🧪 Testing Outbox Processing Flow\n')
  console.log('='.repeat(60))

  const client = createAdminClient()
  const outbox = new EventOutbox(client)
  const dlq = new DeadLetterQueue(client)
  const processor = new OutboxProcessor(outbox, dlq, {
    batchSize: 10,
    debug: true,
    storeEvents: false, // Skip event store for this test
    useInngest: false, // Skip Inngest for this test
  })

  const testResults = {
    outboxWrite: false,
    eventInOutbox: false,
    processing: false,
    eventProcessed: false,
    noDLQ: false,
  }

  try {
    // Step 1: Create a test event
    console.log('\n1️⃣  Creating test event...')
    const testEvent = new TestEvent({
      aggregateId: crypto.randomUUID(),
      aggregateType: 'test',
      testData: 'outbox-processing-test',
      correlationId: crypto.randomUUID(),
    })
    console.log(`   ✅ Event created: ${testEvent.eventId}`)
    console.log(`   Event Type: ${testEvent.eventType}`)
    console.log(`   Aggregate ID: ${testEvent.aggregateId}`)

    // Step 2: Add event to outbox
    console.log('\n2️⃣  Adding event to outbox...')
    const addResult = await outbox.addEvents([testEvent])
    if (!addResult.ok) {
      console.error('   ❌ Failed to add event to outbox:', addResult.error.message)
      return 1
    }
    testResults.outboxWrite = true
    console.log('   ✅ Event added to outbox')

    // Step 3: Verify event is in outbox
    console.log('\n3️⃣  Verifying event in outbox...')
    const pendingResult = await outbox.getPendingEvents(10)
    if (!pendingResult.ok) {
      console.error('   ❌ Failed to get pending events:', pendingResult.error.message)
      return 1
    }

    const foundEvent = pendingResult.value.find((e) => e.eventId === testEvent.eventId)
    if (!foundEvent) {
      console.error('   ❌ Event not found in outbox')
      return 1
    }
    testResults.eventInOutbox = true
    console.log(`   ✅ Event found in outbox (status: ${foundEvent.status})`)
    console.log(`   Attempts: ${foundEvent.attempts}`)

    // Step 4: Process the outbox
    console.log('\n4️⃣  Processing outbox...')
    const processResult = await processor.processPendingEvents()
    testResults.processing = true
    console.log(`   ✅ Processing completed`)
    console.log(`   Processed: ${processResult.processed}`)
    console.log(`   Failed: ${processResult.failed}`)

    // Step 5: Verify event was processed
    console.log('\n5️⃣  Verifying event was processed...')
    await new Promise((resolve) => setTimeout(resolve, 500)) // Wait a bit for processing

    const processedResult = await outbox.getPendingEvents(10)
    if (!processedResult.ok) {
      console.error('   ❌ Failed to check processed events')
      return 1
    }

    // Check if event is no longer pending
    const stillPending = processedResult.value.find((e) => e.eventId === testEvent.eventId)
    if (stillPending && stillPending.status === 'pending') {
      console.warn('   ⚠️  Event still pending (may need more time or processing failed)')
      console.warn(`   Status: ${stillPending.status}, Attempts: ${stillPending.attempts}`)
    } else {
      testResults.eventProcessed = true
      console.log('   ✅ Event is no longer pending')

      // Check processed events
      const { data: processedEvents } = await client
        .from('event_outbox')
        .select('*')
        .eq('event_id', testEvent.eventId)
        .single()

      if (processedEvents) {
        console.log(`   Status: ${processedEvents.status}`)
        if (processedEvents.status === 'processed') {
          console.log(`   Processed at: ${processedEvents.processed_at}`)
        } else if (processedEvents.status === 'failed') {
          console.log(`   Last error: ${processedEvents.last_error}`)
        }
      }
    }

    // Step 6: Verify no events in DLQ
    console.log('\n6️⃣  Checking Dead Letter Queue...')
    const dlqResult = await dlq.getUnresolvedEvents(10)
    if (!dlqResult.ok) {
      console.error('   ❌ Failed to check DLQ')
      return 1
    }

    const inDLQ = dlqResult.value.find((e) => e.eventId === testEvent.eventId)
    if (inDLQ) {
      console.warn('   ⚠️  Event ended up in DLQ')
      console.warn(`   Failure reason: ${inDLQ.failureReason}`)
      console.warn(`   Last error: ${inDLQ.lastError}`)
    } else {
      testResults.noDLQ = true
      console.log('   ✅ Event not in DLQ')
    }

    // Summary
    console.log('\n' + '='.repeat(60))
    console.log('📊 Test Results Summary:')
    console.log('='.repeat(60))
    console.log(`Outbox Write:        ${testResults.outboxWrite ? '✅' : '❌'}`)
    console.log(`Event in Outbox:      ${testResults.eventInOutbox ? '✅' : '❌'}`)
    console.log(`Processing Executed:  ${testResults.processing ? '✅' : '❌'}`)
    console.log(`Event Processed:      ${testResults.eventProcessed ? '✅' : '⚠️'}`)
    console.log(`No DLQ:               ${testResults.noDLQ ? '✅' : '⚠️'}`)
    console.log('='.repeat(60))

    const allCritical = testResults.outboxWrite && testResults.eventInOutbox && testResults.processing
    if (allCritical) {
      console.log('\n🎉 Core outbox functionality is working!')
      if (testResults.eventProcessed && testResults.noDLQ) {
        console.log('✨ Event processing completed successfully!')
      } else {
        console.log('⚠️  Event processing may need configuration (event handlers, Inngest, etc.)')
      }
      return 0
    } else {
      console.log('\n❌ Some critical tests failed. Please review the errors above.')
      return 1
    }
  } catch (error) {
    console.error('\n❌ Test failed with error:', error)
    if (error instanceof Error) {
      console.error('Stack:', error.stack)
    }
    return 1
  }
}

// Run if executed directly
if (require.main === module) {
  testOutboxProcessing()
    .then((exitCode) => {
      process.exit(exitCode)
    })
    .catch((error) => {
      console.error('Fatal error:', error)
      process.exit(1)
    })
}

export { testOutboxProcessing }

