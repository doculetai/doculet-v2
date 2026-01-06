# DDD/CA Analysis: Combined Verification Implementation

## Executive Summary

**Status**: ⚠️ **PARTIAL COMPLIANCE** - The implementation works but violates several DDD and Clean Architecture principles.

## Issues Identified

### 1. ❌ **API Routes Directly Use Infrastructure Services**

**Location**: `src/app/api/v2/verifications/combined/route.ts`

**Problem**:
```typescript
// ❌ WRONG: API directly instantiates infrastructure services
const documentRepository = new DocumentSupabaseRepository(supabase)
const verificationService = new CombinedVerificationService(...)
const result = await verificationService.aggregateWithMono(...)
```

**Should Be**:
```typescript
// ✅ CORRECT: API uses Application layer via Mediator
const mediator = await getMediator()
const result = await mediator.query(
  new GetCombinedVerificationQuery(studentId, { includeMono, compareWithIPEDS, ipedsId })
)
```

**Violation**: Clean Architecture dependency rule - Interface layer should depend on Application, not Infrastructure.

---

### 2. ❌ **No Domain Aggregate for Combined Verification**

**Missing**: `src/domain/verification/aggregates/combined-verification.ts`

**Problem**: Combined verification is a core business concept but has no domain representation. It's just a service that aggregates data.

**Should Have**:
- `CombinedVerification` aggregate extending `AggregateRoot<CombinedVerificationId>`
- Value Objects: `VerificationTier`, `CombinedVerificationStatus`, `VerificationMode`
- Domain Events: `CombinedVerificationCreatedEvent`, `MonoBalanceIncludedEvent`, `CertificateGeneratedEvent`
- Invariants: All parties must have verified documents before certificate generation

**Violation**: DDD principle - Core business concepts should be domain aggregates, not just services.

---

### 3. ❌ **No Application Layer (Commands/Queries)**

**Missing**:
- `src/application/verification/queries/get-combined-verification.ts`
- `src/application/verification/commands/generate-combined-certificate.ts`
- `src/application/verification/commands/toggle-mono-inclusion.ts`

**Problem**: Business logic is in Infrastructure layer instead of Application layer.

**Should Have**:
```typescript
// Query
export class GetCombinedVerificationQuery extends BaseQuery<CombinedVerificationDTO> {
  constructor(
    readonly studentId: string,
    readonly options: {
      includeMono?: boolean
      compareWithIPEDS?: boolean
      ipedsId?: string
    }
  ) {}
}

// Command
export class GenerateCombinedCertificateCommand extends BaseCommand<CertificateDTO> {
  constructor(
    readonly studentId: string,
    readonly verificationMode: 'requirement_based' | 'quality_based',
    readonly ipedsId?: string
  ) {}
}
```

**Violation**: CQRS pattern - All business operations should be Commands or Queries.

---

### 4. ❌ **Service in Wrong Layer**

**Location**: `src/infrastructure/services/combined-verification-service.ts`

**Problem**: `CombinedVerificationService` contains business logic but is in Infrastructure layer.

**Should Be**: Application Service in `src/application/verification/services/combined-verification-service.ts`

**Reason**: It orchestrates multiple repositories and contains business rules (aggregation logic, IPEDS comparison). This is Application layer responsibility.

**Violation**: Clean Architecture - Business logic should not be in Infrastructure layer.

---

### 5. ❌ **No Repository Interface in Domain**

**Missing**: `src/domain/verification/repositories/combined-verification-repository.ts`

**Problem**: Combined verification data is stored but there's no domain repository interface.

**Should Have**:
```typescript
export interface ICombinedVerificationRepository {
  findById(id: CombinedVerificationId): Promise<Result<CombinedVerification, NotFoundError>>
  findByStudentId(studentId: string): Promise<Result<CombinedVerification, NotFoundError>>
  save(verification: CombinedVerification): Promise<Result<void, PersistenceError>>
  update(verification: CombinedVerification): Promise<Result<void, PersistenceError>>
}
```

**Violation**: DDD - Repository interfaces belong in Domain layer, implementations in Infrastructure.

---

### 6. ❌ **Direct Database Access in Service**

**Location**: `src/infrastructure/services/combined-verification-service.ts`

**Problem**:
```typescript
// ❌ Directly creates infrastructure repository
private async getIPEDSRepository(): Promise<IPEDSRepository> {
  const client = await createClient()
  this.ipedsRepository = new IPEDSRepository(client)
}
```

**Should Be**: IPEDS repository should be injected via constructor, and IPEDS data access should go through a domain repository interface.

**Violation**: Dependency Inversion Principle - High-level modules should not depend on low-level modules.

---

### 7. ⚠️ **No Domain Events**

**Missing**: Domain events for combined verification lifecycle.

**Should Have**:
- `CombinedVerificationCreatedEvent`
- `MonoBalanceIncludedEvent`
- `MonoBalanceExcludedEvent`
- `IPEDSComparisonPerformedEvent`
- `CombinedCertificateGeneratedEvent`

**Impact**: No event-driven architecture support, harder to integrate with other bounded contexts.

---

## What Was Done Correctly ✅

1. **Infrastructure Services for External Integrations**:
   - `MonoVerificationService` - ✅ Correctly in Infrastructure (external service adapter)
   - `AutoSuggestService` - ✅ Correctly in Infrastructure (external service adapter)

2. **Repository Interfaces Used**:
   - Services use domain repository interfaces (`IDocumentRepository`, `ISponsorshipRepository`, `IBankAccountRepository`) ✅

3. **Separation of Concerns**:
   - UI components properly separated ✅
   - API routes separated from business logic ✅

---

## Recommended Refactoring

### Step 1: Create Domain Aggregate

```typescript
// src/domain/verification/aggregates/combined-verification.ts
export class CombinedVerification extends AggregateRoot<CombinedVerificationId> {
  // Encapsulates business rules
  // Emits domain events
  // Enforces invariants
}
```

### Step 2: Create Application Commands/Queries

```typescript
// src/application/verification/queries/get-combined-verification.ts
export class GetCombinedVerificationQuery extends BaseQuery<CombinedVerificationDTO> {
  // ...
}

// src/application/verification/commands/generate-combined-certificate.ts
export class GenerateCombinedCertificateCommand extends BaseCommand<CertificateDTO> {
  // ...
}
```

### Step 3: Move Service to Application Layer

```typescript
// src/application/verification/services/combined-verification-service.ts
export class CombinedVerificationService {
  // Orchestrates domain operations
  // Uses domain repositories
  // Returns DTOs
}
```

### Step 4: Update API Routes

```typescript
// src/app/api/v2/verifications/combined/route.ts
export async function GET(req: NextRequest) {
  const mediator = await getMediator()
  const result = await mediator.query(
    new GetCombinedVerificationQuery(studentId, options)
  )
  // ...
}
```

### Step 5: Create Repository Interface

```typescript
// src/domain/verification/repositories/combined-verification-repository.ts
export interface ICombinedVerificationRepository {
  // Domain repository interface
}
```

---

## Impact Assessment

| Issue | Severity | Impact |
|-------|----------|--------|
| API directly uses Infrastructure | High | Breaks dependency rule, hard to test |
| No Domain Aggregate | High | Business logic not encapsulated, no events |
| No Application Layer | High | Business logic in wrong layer |
| Service in Infrastructure | Medium | Violates layer boundaries |
| No Repository Interface | Medium | Tight coupling to implementation |
| No Domain Events | Low | Limits extensibility |

---

## Conclusion

The implementation **works functionally** but **violates core DDD/CA principles**. It should be refactored to:

1. Create a `CombinedVerification` domain aggregate
2. Move business logic to Application layer (Commands/Queries)
3. Update API routes to use Mediator pattern
4. Add domain events for extensibility
5. Create repository interface in Domain layer

This refactoring will improve:
- **Testability**: Can mock repositories and services
- **Maintainability**: Clear separation of concerns
- **Extensibility**: Domain events enable event-driven features
- **Consistency**: Matches existing codebase patterns

