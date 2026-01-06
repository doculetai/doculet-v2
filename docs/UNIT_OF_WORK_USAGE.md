# Unit of Work Pattern Usage Guide

## Overview

The Unit of Work pattern provides transactional support for operations spanning multiple aggregates. This ensures all changes are committed atomically or rolled back together.

---

## Quick Start

### Basic Usage

```typescript
import { createClient } from '@/lib/supabase/server'
import { createUnitOfWorkWithDispatcher } from '@/infrastructure/persistence/unit-of-work-factory'
import { DocumentSupabaseRepository } from '@/infrastructure/persistence/supabase/document-repository'

const supabase = await createClient()
const { unitOfWork, eventDispatcher } = createUnitOfWorkWithDispatcher(supabase)

await unitOfWork.begin()

try {
  const repository = new DocumentSupabaseRepository(supabase, eventDispatcher)
  
  // Your operations here
  await repository.save(document)
  
  await unitOfWork.commit() // Events added to outbox
} catch (error) {
  await unitOfWork.rollback()
  throw error
}
```

---

## Integration with Command Handlers

### Example: Multi-Aggregate Command

```typescript
// src/application/document/commands/verify-document-with-user.ts
import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { createUnitOfWorkWithDispatcher } from '@/infrastructure/persistence/unit-of-work-factory'
import { createClient } from '@/lib/supabase/server'
import { DocumentSupabaseRepository } from '@/infrastructure/persistence/supabase/document-repository'
import { UserSupabaseRepository } from '@/infrastructure/persistence/supabase/user-repository'

export class VerifyDocumentWithUserCommand extends BaseCommand<void> {
  readonly commandType = 'document.verifyWithUser'
  
  constructor(
    readonly documentId: string,
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

export class VerifyDocumentWithUserHandler
  implements ICommandHandler<VerifyDocumentWithUserCommand, void>
{
  readonly handlesCommand = 'document.verifyWithUser'

  async execute(command: VerifyDocumentWithUserCommand): Promise<Result<void, ApplicationError>> {
    const supabase = await createClient()
    const { unitOfWork, eventDispatcher } = createUnitOfWorkWithDispatcher(supabase)

    await unitOfWork.begin()

    try {
      const documentRepo = new DocumentSupabaseRepository(supabase, eventDispatcher)
      const userRepo = new UserSupabaseRepository(supabase, eventDispatcher)

      // Load aggregates
      const document = await documentRepo.findById(DocumentId.create(command.documentId))
      const user = await userRepo.findById(UserId.create(command.userId))

      if (!document || !user) {
        return Result.fail(AppError.notFound('Document or User'))
      }

      // Modify both aggregates
      document.markVerified(userId, 'ai_only')
      user.completeOnboardingStep('document_verification')

      // Save both - events collected
      await documentRepo.update(document)
      await userRepo.update(user)

      // Commit - atomic operation
      const commitResult = await unitOfWork.commit()
      if (!Result.isOk(commitResult)) {
        return Result.fail(AppError.persistence(commitResult.error.message))
      }

      return Result.ok(undefined)
    } catch (error) {
      await unitOfWork.rollback()
      return Result.fail(AppError.fromError(error))
    }
  }
}
```

---

## When to Use Unit of Work

### ✅ Use Unit of Work When:

1. **Multiple Aggregates Need to Change Together**
   - User completes onboarding AND document is verified
   - Payment is processed AND wallet is updated
   - Sponsorship is created AND invitation is accepted

2. **Events Must Be Published Atomically**
   - All events from multiple aggregates must be in outbox together
   - No partial event publishing

3. **Business Transaction Requirements**
   - Operations that must succeed or fail together
   - Consistency across aggregates

### ❌ Don't Use Unit of Work When:

1. **Single Aggregate Operations**
   - Just updating one document
   - Just updating user profile
   - Use normal repository operations

2. **Read-Only Operations**
   - Queries don't need transactions
   - Use normal repository queries

3. **Independent Operations**
   - Operations that can succeed independently
   - No consistency requirements

---

## Best Practices

### 1. Always Use Try-Catch

```typescript
await unitOfWork.begin()

try {
  // Operations
  await unitOfWork.commit()
} catch (error) {
  await unitOfWork.rollback()
  throw error
}
```

### 2. Check Commit Result

```typescript
const commitResult = await unitOfWork.commit()
if (!Result.isOk(commitResult)) {
  // Handle commit failure
  throw commitResult.error
}
```

### 3. Keep Transactions Short

- Don't hold transactions open for long
- Perform all operations quickly
- Avoid external API calls within transactions

### 4. Use Appropriate Error Handling

```typescript
try {
  // Operations
  await unitOfWork.commit()
} catch (error) {
  await unitOfWork.rollback()
  
  // Log error
  console.error('Transaction failed:', error)
  
  // Return appropriate result
  return Result.fail(AppError.fromError(error))
}
```

---

## Limitations

### Supabase Transaction Support

Supabase/PostgREST has limitations with traditional database transactions. The current implementation:

- ✅ Collects operations
- ✅ Adds events to outbox on commit
- ⚠️ Does not provide true database-level transactions

**For true atomicity**, consider:
- Using Supabase RPC functions with transaction support
- Using stored procedures
- Using Supabase's transaction API (if available)

---

## Testing

### Unit Test Example

```typescript
import { describe, it, expect } from 'vitest'
import { createUnitOfWorkWithDispatcher } from '@/infrastructure/persistence/unit-of-work-factory'

describe('Unit of Work', () => {
  it('should rollback on error', async () => {
    const { unitOfWork } = createUnitOfWorkWithDispatcher(mockSupabase)
    
    await unitOfWork.begin()
    
    try {
      // Operation that fails
      throw new Error('Test error')
      await unitOfWork.commit()
    } catch (error) {
      await unitOfWork.rollback()
      expect(unitOfWork.isActive()).toBe(false)
    }
  })
})
```

---

## Monitoring

### Check Transaction Health

```typescript
// Check if UoW is active (should be false after commit/rollback)
if (unitOfWork.isActive()) {
  console.warn('Unit of Work is still active - potential leak')
}
```

---

## Related Documentation

- `P2_ENHANCEMENTS_IMPLEMENTATION.md` - Full implementation details
- `src/infrastructure/events/outbox/usage-example.ts` - More examples
- `src/infrastructure/persistence/unit-of-work.ts` - Implementation

---

**Last Updated**: January 2026


