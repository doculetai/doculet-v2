# Unit of Work Refactoring Plan for Combined Verification

**Date**: January 2026  
**Status**: 📋 **PLANNED** - Architectural improvement

---

## Problem Statement

The `CombinedVerificationService.aggregateAndUpdate()` method currently updates the `CombinedVerification` aggregate without using Unit of Work (UoW), even though it:

1. Reads from multiple aggregates (documents, sponsorships, bank accounts)
2. Performs calculations and updates
3. Saves the combined verification aggregate

**Risk**: If any operation fails partway through, the system could be left in an inconsistent state.

---

## Current Implementation

**Location**: `src/application/verification/services/combined-verification-service.ts`

```typescript
async aggregateAndUpdate(
  verification: CombinedVerification,
  includeMono: boolean = true
): Promise<Result<void, ApplicationError>> {
  // 1. Read from multiple aggregates (documents, sponsorships, bank accounts)
  // 2. Calculate totals
  // 3. Update aggregate
  // 4. Save without UoW
  const updateResult = await this.combinedVerificationRepository.update(verification)
  // ...
}
```

**Issues**:
- No transactional boundary
- If update fails, partial calculations may have been performed
- Events from multiple aggregates not published atomically

---

## Proposed Solution

### Option 1: Add UoW Support to Service (Recommended)

**Approach**: Pass UoW context through the service layer

**Changes Required**:

1. **Modify Service Constructor**:
```typescript
export class CombinedVerificationService {
  constructor(
    private readonly combinedVerificationRepository: ICombinedVerificationRepository,
    private readonly documentRepository: IDocumentRepository,
    private readonly sponsorshipRepository: ISponsorshipRepository,
    bankAccountRepository: IBankAccountRepository,
    private readonly ipedsService?: IIPEDSService,
    private readonly unitOfWork?: IUnitOfWork // Optional UoW
  ) {
    // ...
  }
}
```

2. **Modify Handler to Create UoW**:
```typescript
// In GetCombinedVerificationHandler
async execute(query: GetCombinedVerificationQuery): Promise<Result<...>> {
  const supabase = await createClient()
  const { unitOfWork, eventDispatcher } = createUnitOfWorkWithDispatcher(supabase)
  
  await unitOfWork.begin()
  
  try {
    // Create service with UoW
    const service = new CombinedVerificationService(
      combinedVerificationRepository,
      documentRepository,
      sponsorshipRepository,
      bankAccountRepository,
      ipedsService,
      unitOfWork
    )
    
    const result = await service.aggregateAndUpdate(verification, includeMono)
    
    if (Result.isOk(result)) {
      await unitOfWork.commit()
    } else {
      await unitOfWork.rollback()
    }
    
    return result
  } catch (error) {
    await unitOfWork.rollback()
    throw error
  }
}
```

3. **Use UoW in Service**:
```typescript
async aggregateAndUpdate(...): Promise<Result<void, ApplicationError>> {
  // ... calculations ...
  
  // Register aggregate with UoW if available
  if (this.unitOfWork?.isActive()) {
    this.unitOfWork.registerAggregate(verification)
  }
  
  // Update will use UoW's event collection
  const updateResult = await this.combinedVerificationRepository.update(verification)
  
  // UoW commit will publish events atomically
  return updateResult
}
```

**Pros**:
- Maintains application layer independence
- UoW is optional (backward compatible)
- Events published atomically

**Cons**:
- Requires passing UoW through service layer
- Handler needs to manage UoW lifecycle

---

### Option 2: Move to Command Handler (Alternative)

**Approach**: Create a command for updating combined verification

**Changes Required**:

1. **Create Command**:
```typescript
// src/application/verification/commands/update-combined-verification.ts
export class UpdateCombinedVerificationCommand extends BaseCommand<void> {
  constructor(
    readonly studentId: string,
    readonly includeMono: boolean = true,
    correlationId?: string
  ) {
    super(correlationId)
  }
}
```

2. **Create Command Handler with UoW**:
```typescript
export class UpdateCombinedVerificationHandler
  implements ICommandHandler<UpdateCombinedVerificationCommand, void>
{
  async execute(command: UpdateCombinedVerificationCommand): Promise<Result<void, ApplicationError>> {
    const supabase = await createClient()
    const { unitOfWork, eventDispatcher } = createUnitOfWorkWithDispatcher(supabase)
    
    await unitOfWork.begin()
    
    try {
      // Get or create verification
      const verificationResult = await this.verificationService.getOrCreateCombinedVerification(...)
      
      // Aggregate and update (service uses repositories with UoW)
      const aggregateResult = await this.verificationService.aggregateAndUpdate(...)
      
      if (Result.isOk(aggregateResult)) {
        const commitResult = await unitOfWork.commit()
        if (!Result.isOk(commitResult)) {
          return Result.fail(...)
        }
      } else {
        await unitOfWork.rollback()
        return aggregateResult
      }
      
      return Result.ok(undefined)
    } catch (error) {
      await unitOfWork.rollback()
      return Result.fail(...)
    }
  }
}
```

3. **Refactor Query Handler**:
```typescript
// Query handler becomes read-only
// Calls command handler for updates if needed
```

**Pros**:
- Clear separation: Queries read, Commands write
- UoW managed in command handler
- Better CQRS alignment

**Cons**:
- Requires refactoring query handler
- More complex flow

---

## Recommendation

**Use Option 1** for immediate improvement with minimal changes.

**Consider Option 2** for long-term architectural improvement (better CQRS alignment).

---

## Implementation Steps

### Phase 1: Add UoW Support (Option 1)

1. ✅ Add optional `unitOfWork` parameter to `CombinedVerificationService` constructor
2. ✅ Modify `aggregateAndUpdate()` to register aggregate with UoW if available
3. ✅ Update `GetCombinedVerificationHandler` to create and manage UoW
4. ✅ Test with concurrent updates to verify transactional consistency

### Phase 2: Consider Command Handler (Option 2) - Future

1. Create `UpdateCombinedVerificationCommand` and handler
2. Refactor query handler to be read-only
3. Move update logic to command handler
4. Update API routes to use command for updates

---

## Testing Strategy

1. **Concurrency Tests**:
   - Simulate concurrent updates to same verification
   - Verify only one succeeds, others get optimistic lock errors

2. **Failure Scenarios**:
   - Test partial failures during aggregation
   - Verify rollback works correctly
   - Verify events not published on failure

3. **Integration Tests**:
   - Test full flow with UoW
   - Verify events published atomically
   - Verify database consistency

---

## Migration Notes

- **Backward Compatibility**: UoW is optional, existing code continues to work
- **Gradual Migration**: Can be rolled out incrementally
- **No Breaking Changes**: Service interface remains the same

---

## Related Issues

- See `DDD_CA_RUNTIME_ISSUES_ANALYSIS.md` for context
- See `docs/UNIT_OF_WORK_USAGE.md` for UoW patterns

---

**Status**: Ready for implementation when needed. Current implementation works but lacks transactional guarantees.

