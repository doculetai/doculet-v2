# P2 Enhancements Implementation Guide

## Overview

This document describes the implementation of P2 architectural enhancements:
1. **Outbox Pattern** - Guaranteed event delivery
2. **Dead Letter Queue** - Failed event handling
3. **Unit of Work Pattern** - Transaction support

---

## 1. Outbox Pattern

### Purpose

The Outbox Pattern ensures that domain events are published even if the application crashes between saving the aggregate and publishing events. Events are stored in the database within the same transaction as the aggregate changes.

### Implementation

#### Database Schema

**Table**: `doculet_v2.event_outbox`

```sql
CREATE TABLE doculet_v2.event_outbox (
  id UUID PRIMARY KEY,
  event_id UUID NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  aggregate_id UUID NOT NULL,
  aggregate_type TEXT NOT NULL,
  version INTEGER NOT NULL,
  payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  next_retry_at TIMESTAMPTZ,
  last_error TEXT,
  -- ... timestamps
);
```

#### Components

1. **EventOutbox** (`src/infrastructure/events/outbox/event-outbox.ts`)
   - `addEvents()` - Add events to outbox
   - `getPendingEvents()` - Get events ready for processing
   - `markAsProcessing()` - Mark event as being processed
   - `markAsProcessed()` - Mark event as successfully processed
   - `markAsFailed()` - Mark event as failed, schedule retry or move to DLQ

2. **OutboxProcessor** (`src/infrastructure/events/outbox/outbox-processor.ts`)
   - Processes pending events from the outbox
   - Publishes to event bus
   - Forwards to Inngest for async processing
   - Handles retries with exponential backoff

3. **TransactionalEventDispatcher** (`src/infrastructure/events/outbox/transactional-event-dispatcher.ts`)
   - Uses outbox when in a transaction
   - Falls back to immediate dispatch when no transaction

### Usage

```typescript
// In a repository with Unit of Work
const unitOfWork = createUnitOfWork(supabase)
await unitOfWork.begin()

try {
  // Save aggregate
  await repository.save(aggregate)
  
  // Events are automatically added to outbox
  // (via unitOfWork.addEvents())
  
  await unitOfWork.commit() // Events are persisted to outbox
} catch (error) {
  await unitOfWork.rollback()
}
```

### Processing

Events are processed by:
1. **Inngest Function** (`src/infrastructure/inngest/functions/process-outbox.ts`)
   - Runs every 10 seconds
   - Processes up to 100 events per run
   - Handles 5 events concurrently

2. **Cron Job** (`src/app/api/cron/process-outbox/route.ts`)
   - Alternative processing method
   - Can be called by Vercel Cron or external services
   - Protected by `CRON_SECRET` environment variable

---

## 2. Dead Letter Queue (DLQ)

### Purpose

The Dead Letter Queue stores events that failed processing after all retry attempts. Provides manual resolution and monitoring capabilities.

### Implementation

#### Database Schema

**Table**: `doculet_v2.event_dead_letter_queue`

```sql
CREATE TABLE doculet_v2.event_dead_letter_queue (
  id UUID PRIMARY KEY,
  outbox_id UUID NOT NULL REFERENCES event_outbox(id),
  event_id UUID NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  aggregate_id UUID NOT NULL,
  aggregate_type TEXT NOT NULL,
  version INTEGER NOT NULL,
  payload JSONB NOT NULL,
  failure_reason TEXT NOT NULL,
  failure_details JSONB,
  attempts INTEGER NOT NULL,
  last_error TEXT NOT NULL,
  resolved BOOLEAN NOT NULL DEFAULT false,
  resolved_at TIMESTAMPTZ,
  resolved_by UUID,
  resolution_notes TEXT,
  -- ... timestamps
);
```

#### Components

1. **DeadLetterQueue** (`src/infrastructure/events/outbox/dead-letter-queue.ts`)
   - `addEvent()` - Add failed event to DLQ
   - `getUnresolvedEvents()` - Get events needing attention
   - `markAsResolved()` - Mark event as manually resolved
   - `getEventById()` - Get specific event details

### Usage

Events are automatically moved to DLQ when:
- Processing fails after `max_attempts` (default: 3)
- Handler throws an error
- Event bus publish fails

Manual resolution:
```typescript
const dlq = new DeadLetterQueue(supabase)
await dlq.markAsResolved(eventId, userId, 'Manually reprocessed')
```

---

## 3. Unit of Work Pattern

### Purpose

The Unit of Work pattern provides transactional support for operations spanning multiple aggregates. Ensures all changes are committed atomically or rolled back together.

### Implementation

#### Components

1. **IUnitOfWork Interface** (`src/infrastructure/persistence/unit-of-work.ts`)
   ```typescript
   interface IUnitOfWork {
     begin(): Promise<Result<void, DatabaseError>>
     commit(): Promise<Result<void, DatabaseError>>
     rollback(): Promise<Result<void, DatabaseError>>
     isActive(): boolean
     addEvents(events: DomainEvent[]): void
     getClient(): SupabaseClient
   }
   ```

2. **SupabaseUnitOfWork** (`src/infrastructure/persistence/unit-of-work.ts`)
   - Manages transaction state
   - Collects operations to execute
   - Adds events to outbox on commit
   - Provides rollback capability

3. **TransactionalRepositoryBase** (`src/infrastructure/persistence/supabase/transactional-repository-base.ts`)
   - Base class for repositories that support UoW
   - Automatically uses UoW client when active
   - Defers event dispatch until commit

### Usage

```typescript
import { createUnitOfWork } from '@/infrastructure/persistence/unit-of-work'
import { createClient } from '@/lib/supabase/server'

const supabase = await createClient()
const unitOfWork = createUnitOfWork(supabase)

// Begin transaction
await unitOfWork.begin()

try {
  // Perform multiple operations
  const user = await userRepository.findById(userId)
  const document = await documentRepository.findById(documentId)
  
  // Update aggregates
  user.completeOnboarding()
  document.markVerified()
  
  // Save (uses UoW client)
  await userRepository.update(user)
  await documentRepository.update(document)
  
  // Commit (events are added to outbox)
  await unitOfWork.commit()
} catch (error) {
  // Rollback on error
  await unitOfWork.rollback()
  throw error
}
```

### Integration with Repositories

Repositories need to:
1. Accept `IUnitOfWork` in constructor (optional)
2. Use `getClient()` from UoW when active
3. Defer event dispatch until commit

Example:
```typescript
class MyRepository extends TransactionalRepositoryBase<MyAggregate> {
  constructor(
    client: SupabaseClient,
    eventDispatcher: IEventDispatcher,
    unitOfWork?: IUnitOfWork
  ) {
    super(client, eventDispatcher, unitOfWork)
  }
  
  async save(aggregate: MyAggregate): Promise<Result<void, Error>> {
    const client = this.getClient() // Uses UoW client if active
    
    // Save aggregate
    await client.from('my_table').insert(data)
    
    // Events will be dispatched after commit
    await this.dispatchEvents(aggregate)
    
    return Result.ok(undefined)
  }
}
```

---

## Configuration

### Environment Variables

```bash
# Outbox Processing
CRON_SECRET=your-secret-key  # For cron job authentication

# Event Storage
USE_EVENT_STORE=true  # Enable event store

# Inngest
USE_INNGEST=true  # Enable Inngest forwarding
INNGEST_EVENT_KEY=your-key  # Inngest event key
```

### Inngest Function Registration

The outbox processor is registered as an Inngest function:

```typescript
// src/infrastructure/inngest/functions/index.ts
export const inngestFunctions = [
  // ... other functions
  processOutboxEvents, // Runs every 10 seconds
]
```

---

## Monitoring

### Outbox Metrics

- **Pending Events**: `SELECT COUNT(*) FROM event_outbox WHERE status = 'pending'`
- **Processing Events**: `SELECT COUNT(*) FROM event_outbox WHERE status = 'processing'`
- **Failed Events**: `SELECT COUNT(*) FROM event_outbox WHERE status = 'failed'`

### DLQ Metrics

- **Unresolved Events**: `SELECT COUNT(*) FROM event_dead_letter_queue WHERE resolved = false`
- **Events by Failure Reason**: `SELECT failure_reason, COUNT(*) FROM event_dead_letter_queue GROUP BY failure_reason`

### Health Checks

```typescript
// Check outbox health
const pending = await outbox.getPendingEvents(1)
if (pending.value.length > 1000) {
  // Alert: Too many pending events
}

// Check DLQ health
const unresolved = await dlq.getUnresolvedEvents(1)
if (unresolved.value.length > 100) {
  // Alert: Too many unresolved failures
}
```

---

## Best Practices

1. **Always use Unit of Work for multi-aggregate operations**
   - Ensures atomicity
   - Guarantees event delivery

2. **Monitor outbox processing**
   - Set up alerts for high pending counts
   - Monitor processing latency

3. **Review DLQ regularly**
   - Investigate failure patterns
   - Resolve or reprocess failed events

4. **Configure retry strategy**
   - Adjust `max_attempts` per event type
   - Use exponential backoff for transient failures

5. **Test failure scenarios**
   - Simulate handler failures
   - Verify DLQ behavior
   - Test rollback scenarios

---

## Migration Path

### Phase 1: Deploy Infrastructure ✅
- [x] Create database migrations
- [x] Implement EventOutbox
- [x] Implement DeadLetterQueue
- [x] Implement Unit of Work

### Phase 2: Integrate with Event Dispatcher
- [ ] Update event dispatcher to use outbox
- [ ] Update repositories to support UoW
- [ ] Test with sample operations

### Phase 3: Deploy Processing
- [ ] Deploy Inngest function
- [ ] Set up cron job
- [ ] Monitor processing

### Phase 4: Gradual Rollout
- [ ] Enable for critical operations first
- [ ] Monitor metrics
- [ ] Roll out to all operations

---

## Troubleshooting

### Events Not Processing

1. Check outbox processor is running
2. Verify Inngest function is registered
3. Check for errors in logs
4. Verify database connectivity

### Events Stuck in Processing

1. Check for crashed processors
2. Verify event handlers are working
3. Check for deadlocks
4. Manually reset status if needed

### High DLQ Count

1. Review failure reasons
2. Check handler implementations
3. Verify event payloads
4. Consider increasing max_attempts

---

**Last Updated**: January 2026

