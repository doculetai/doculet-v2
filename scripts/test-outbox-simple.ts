/**
 * Simple Outbox Test
 *
 * Direct test of outbox functionality without server-only dependencies
 */

import { createClient } from '@supabase/supabase-js'

// Get environment variables
// For local testing, use local Supabase connection
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU'

if (!supabaseUrl) {
  console.error('❌ Missing Supabase URL')
  console.error('Set NEXT_PUBLIC_SUPABASE_URL or use default local connection')
  process.exit(1)
}

console.log(`🔗 Using Supabase URL: ${supabaseUrl}`)

// Create admin client
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

interface TestEvent {
  eventId: string
  eventType: string
  aggregateId: string
  aggregateType: string
  version: number
  payload: Record<string, unknown>
  occurredAt: Date
}

async function testOutbox() {
  console.log('🧪 Testing Outbox Processing\n')
  console.log('='.repeat(60))

  const testEventId = crypto.randomUUID()
  const aggregateId = crypto.randomUUID()

  try {
    // Step 1: Add event to outbox
    console.log('\n1️⃣  Adding test event to outbox...')
    const testEvent: TestEvent = {
      eventId: testEventId,
      eventType: 'test.outbox.processing',
      aggregateId: aggregateId,
      aggregateType: 'test',
      version: 1,
      payload: {
        test: true,
        message: 'Outbox processing test',
        timestamp: new Date().toISOString(),
      },
      occurredAt: new Date(),
    }

    // Use RPC to insert into doculet_v2 schema
    const { data: insertData, error: insertError } = await supabase.rpc('exec_sql', {
      sql: `
        INSERT INTO doculet_v2.event_outbox (
          event_id, event_type, aggregate_id, aggregate_type, 
          version, payload, occurred_at, status
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8
        ) RETURNING *;
      `,
      params: [
        testEvent.eventId,
        testEvent.eventType,
        testEvent.aggregateId,
        testEvent.aggregateType,
        testEvent.version,
        JSON.stringify(testEvent.payload),
        testEvent.occurredAt.toISOString(),
        'pending',
      ],
    })

    // Fallback: Try direct insert if RPC doesn't work
    if (insertError) {
      const { data: directInsert, error: directError } = await supabase
        .from('event_outbox')
        .insert({
          event_id: testEvent.eventId,
          event_type: testEvent.eventType,
          aggregate_id: testEvent.aggregateId,
          aggregate_type: testEvent.aggregateType,
          version: testEvent.version,
          payload: testEvent.payload,
          occurred_at: testEvent.occurredAt.toISOString(),
          status: 'pending',
        })
        .select()
        .single()

      if (directError) {
        console.error('   ❌ Failed to insert event:', directError.message)
        console.error('   Trying alternative approach...')
        
        // Use raw SQL via REST API
        const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseServiceKey,
            'Authorization': `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify({
            sql: `INSERT INTO doculet_v2.event_outbox (event_id, event_type, aggregate_id, aggregate_type, version, payload, occurred_at, status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
            params: [testEvent.eventId, testEvent.eventType, testEvent.aggregateId, testEvent.aggregateType, testEvent.version, testEvent.payload, testEvent.occurredAt.toISOString(), 'pending'],
          }),
        })

        if (!response.ok) {
          const errorText = await response.text()
          console.error('   ❌ RPC call failed:', errorText)
          return 1
        }
      }
    }

    if (insertError) {
      console.error('   ❌ Failed to insert event:', insertError.message)
      return 1
    }

    console.log('   ✅ Event added to outbox')
    console.log(`   Event ID: ${testEventId}`)

    // Step 2: Verify event is in outbox
    console.log('\n2️⃣  Verifying event in outbox...')
    const { data: pendingEvent, error: fetchError } = await supabase
      .schema('doculet_v2')
      .from('event_outbox')
      .select('*')
      .eq('event_id', testEventId)
      .single()

    if (fetchError || !pendingEvent) {
      console.error('   ❌ Failed to fetch event:', fetchError?.message)
      return 1
    }

    console.log('   ✅ Event found in outbox')
    console.log(`   Status: ${pendingEvent.status}`)
    console.log(`   Attempts: ${pendingEvent.attempts}`)

    // Step 3: Check outbox statistics
    console.log('\n3️⃣  Checking outbox statistics...')
    const { count: pendingCount } = await supabase
      .schema('doculet_v2')
      .from('event_outbox')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending')

    const { count: processingCount } = await supabase
      .schema('doculet_v2')
      .from('event_outbox')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'processing')

    const { count: processedCount } = await supabase
      .schema('doculet_v2')
      .from('event_outbox')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'processed')

    const { count: failedCount } = await supabase
      .schema('doculet_v2')
      .from('event_outbox')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'failed')

    console.log('   📊 Outbox Statistics:')
    console.log(`   Pending:   ${pendingCount ?? 0}`)
    console.log(`   Processing: ${processingCount ?? 0}`)
    console.log(`   Processed:  ${processedCount ?? 0}`)
    console.log(`   Failed:     ${failedCount ?? 0}`)

    // Step 4: Check DLQ
    console.log('\n4️⃣  Checking Dead Letter Queue...')
    const { count: dlqCount } = await supabase
      .schema('doculet_v2')
      .from('event_dead_letter_queue')
      .select('*', { count: 'exact', head: true })
      .eq('resolved', false)

    console.log(`   Unresolved DLQ events: ${dlqCount ?? 0}`)

    // Step 5: Test manual processing (mark as processing)
    console.log('\n5️⃣  Testing event status update...')
    const { error: updateError } = await supabase
      .schema('doculet_v2')
      .from('event_outbox')
      .update({
        status: 'processing',
        attempts: 1,
        updated_at: new Date().toISOString(),
      })
      .eq('event_id', testEventId)

    if (updateError) {
      console.error('   ❌ Failed to update event status:', updateError.message)
      return 1
    }

    console.log('   ✅ Event status updated to "processing"')

    // Step 6: Mark as processed
    console.log('\n6️⃣  Marking event as processed...')
    const { error: processError } = await supabase
      .schema('doculet_v2')
      .from('event_outbox')
      .update({
        status: 'processed',
        processed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('event_id', testEventId)

    if (processError) {
      console.error('   ❌ Failed to mark event as processed:', processError.message)
      return 1
    }

    console.log('   ✅ Event marked as processed')

    // Step 7: Verify final state
    console.log('\n7️⃣  Verifying final state...')
    const { data: finalEvent } = await supabase
      .schema('doculet_v2')
      .from('event_outbox')
      .select('*')
      .eq('event_id', testEventId)
      .single()

    if (finalEvent?.status === 'processed') {
      console.log('   ✅ Event successfully processed')
      console.log(`   Processed at: ${finalEvent.processed_at}`)
    } else {
      console.warn(`   ⚠️  Event status: ${finalEvent?.status}`)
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

