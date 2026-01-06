1# Doculet v2 - DDD Implementation Plan

> **Reference**: `/docs/DOCULET-FRESH-REFERENCE.md`
> **Architecture**: Domain-Driven Design with **Full CQRS** + Clean Architecture
> **Last Updated**: January 4, 2026

---

## DDD to Clean Architecture Layer Mapping

### Layer Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         INTERFACE LAYER (Outer)                             │
│  src/interface/ + src/app/                                                  │
│  ─────────────────────────────────────────────────────────────────────────  │
│  • API Routes (Controllers)     • React Components      • API Client        │
│  • Request/Response DTOs        • Pages/Layouts         • Query Keys        │
│  • Input Validation (Zod)       • Forms                 • Hooks             │
├─────────────────────────────────────────────────────────────────────────────┤
│                         APPLICATION LAYER (Use Cases)                       │
│  src/application/                                                           │
│  ─────────────────────────────────────────────────────────────────────────  │
│  • Commands (Write Operations)  • Command Handlers      • Application DTOs  │
│  • Queries (Read Operations)    • Query Handlers        • DTO Mappers       │
│  • Mediator (CQRS Router)       • Application Errors    • Application Svc   │
├─────────────────────────────────────────────────────────────────────────────┤
│                         DOMAIN LAYER (Core - Inner)                         │
│  src/domain/                                                                │
│  ─────────────────────────────────────────────────────────────────────────  │
│  • Aggregates (Root Entities)   • Domain Events         • Domain Services   │
│  • Entities                     • Repository Interfaces • Domain Errors     │
│  • Value Objects                • Specifications        • Business Rules    │
├─────────────────────────────────────────────────────────────────────────────┤
│                         INFRASTRUCTURE LAYER (Outer)                        │
│  src/infrastructure/                                                        │
│  ─────────────────────────────────────────────────────────────────────────  │
│  • Repository Implementations   • External API Adapters • Database Mappers  │
│  • Supabase Client              • Email Service         • Event Dispatcher  │
│  • Persistence Mappers          • Payment Gateway       • Cache Service     │
└─────────────────────────────────────────────────────────────────────────────┘
```

### DDD Tactical Patterns → CA Layers

| DDD Pattern | Clean Architecture Layer | Location | Purpose |
|-------------|-------------------------|----------|---------|
| **Aggregate Root** | Domain | `src/domain/{context}/aggregates/` | Consistency boundary, state changes |
| **Entity** | Domain | `src/domain/{context}/entities/` | Identity-based objects within aggregate |
| **Value Object** | Domain | `src/domain/{context}/value-objects/` | Immutable, equality by value |
| **Domain Event** | Domain | `src/domain/{context}/events/` | Fact that happened in domain |
| **Domain Service** | Domain | `src/domain/{context}/services/` | Stateless business logic |
| **Repository Interface** | Domain | `src/domain/{context}/repositories/` | Data access contract (interface only) |
| **Repository Impl** | Infrastructure | `src/infrastructure/persistence/` | Actual data access (Supabase) |
| **Application Service** | Application | `src/application/{context}/` | Use case orchestration |
| **Command** | Application | `src/application/{context}/commands/` | Intent to change state |
| **Query** | Application | `src/application/{context}/queries/` | Intent to read data |
| **DTO** | Application/Interface | `src/application/{context}/dtos/` | Data transfer between layers |
| **Controller** | Interface | `src/app/api/v2/` | HTTP request handling |
| **Adapter** | Infrastructure | `src/infrastructure/services/` | External service integration |

### Dependency Rule

```
Interface → Application → Domain ← Infrastructure
    ↓            ↓           ↑           ↓
    └────────────┴───────────┴───────────┘
                    depends on
```

**Key Rules**:
1. **Domain has NO dependencies** - Pure TypeScript, no imports from other layers
2. **Application depends only on Domain** - Uses domain entities, value objects, repository interfaces
3. **Infrastructure implements Domain interfaces** - Repository implementations, adapters
4. **Interface depends on Application** - Uses commands, queries, DTOs

### Data Flow Examples

#### Command Flow (Write Operation)
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   API       │    │  Command    │    │  Aggregate  │    │ Repository  │
│   Route     │───→│  Handler    │───→│   Root      │───→│   Impl      │
│ (Interface) │    │(Application)│    │  (Domain)   │    │(Infra)      │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
      │                  │                  │                  │
      │ HTTP Request     │ Command          │ Domain           │ Database
      │ + Validation     │ + Dependencies   │ + Events         │ + Mapper
      ▼                  ▼                  ▼                  ▼

POST /api/v2/documents
      │
      ▼
UploadDocumentCommand { userId, file, type }
      │
      ▼
UploadDocumentHandler.execute(command)
      │
      ├─→ Validate business rules
      ├─→ Document.create({ ... })  // Aggregate factory
      ├─→ document.addDomainEvent(DocumentUploadedEvent)
      ├─→ repository.save(document)  // Interface method
      │         │
      │         ▼
      │   SupabaseDocumentRepository.save()  // Implementation
      │         │
      │         ├─→ DocumentMapper.toPersistence(document)
      │         ├─→ supabase.from('documents').insert(...)
      │         └─→ Dispatch domain events
      │
      └─→ Return Result<DocumentDTO, ApplicationError>
```

#### Query Flow (Read Operation)
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   API       │    │   Query     │    │ Repository  │    │   DTO       │
│   Route     │───→│  Handler    │───→│   Impl      │───→│  Mapper     │
│ (Interface) │    │(Application)│    │(Infra)      │    │(Application)│
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘

GET /api/v2/documents/123
      │
      ▼
GetDocumentByIdQuery { documentId, userId }
      │
      ▼
GetDocumentByIdHandler.execute(query)
      │
      ├─→ repository.findById(documentId)  // Interface method
      │         │
      │         ▼
      │   SupabaseDocumentRepository.findById()
      │         │
      │         ├─→ supabase.from('documents').select(...)
      │         └─→ DocumentMapper.toDomain(row)
      │
      ├─→ Verify ownership (document.belongsTo(userId))
      ├─→ DocumentDTOMapper.toDTO(document)
      └─→ Return Result<DocumentDTO, ApplicationError>
```

### Layer Responsibilities

#### Domain Layer (`src/domain/`)
```typescript
// ONLY contains:
// - Aggregates with business logic and invariants
// - Entities with identity
// - Value Objects with validation
// - Domain Events (facts)
// - Repository Interfaces (contracts)
// - Domain Services (stateless logic)
// - Domain Errors

// Example: Document Aggregate
class Document extends AggregateRoot<DocumentId> {
  private _status: DocumentStatus
  private _userId: UserId

  // Business logic IN the aggregate
  markVerified(verifiedBy: UserId, tier: VerificationTier): Result<void, DomainError> {
    if (!this._status.canTransitionTo('verified')) {
      return Result.fail(new InvalidStatusTransitionError(...))
    }
    this._status = DocumentStatus.verified()
    this.addDomainEvent(new DocumentVerifiedEvent({
      documentId: this._id.value,
      verifiedBy: verifiedBy.value,
      tier: tier.value,
    }))
    return Result.ok(undefined)
  }
}

// Repository Interface - NO implementation details
interface IDocumentRepository {
  findById(id: DocumentId): Promise<Document | null>
  findByUserId(userId: UserId): Promise<Document[]>
  save(document: Document): Promise<void>
}
```

#### Application Layer (`src/application/`)
```typescript
// ONLY contains:
// - Commands (intent to write)
// - Queries (intent to read)
// - Handlers (use case orchestration)
// - DTOs (data transfer)
// - Application Errors
// - Mediator (CQRS routing)

// Command - describes intent
class MarkDocumentVerifiedCommand implements BaseCommand<DocumentDTO> {
  constructor(
    public readonly documentId: string,
    public readonly verifiedBy: string,
    public readonly tier: VerificationTier,
  ) {}
}

// Handler - orchestrates use case
class MarkDocumentVerifiedHandler implements ICommandHandler<MarkDocumentVerifiedCommand, DocumentDTO> {
  constructor(
    private documentRepo: IDocumentRepository,  // Injected interface
    private userRepo: IUserRepository,
  ) {}

  async execute(cmd: MarkDocumentVerifiedCommand): Promise<Result<DocumentDTO, ApplicationError>> {
    // 1. Load aggregate
    const document = await this.documentRepo.findById(DocumentId.create(cmd.documentId))
    if (!document) return Result.fail(AppError.notFound('Document', cmd.documentId))

    // 2. Execute domain logic
    const result = document.markVerified(
      UserId.create(cmd.verifiedBy),
      cmd.tier
    )
    if (!Result.isOk(result)) return Result.fail(AppError.fromDomain(result.error))

    // 3. Persist
    await this.documentRepo.save(document)

    // 4. Return DTO
    return Result.ok(DocumentDTOMapper.toDTO(document))
  }
}
```

#### Infrastructure Layer (`src/infrastructure/`)
```typescript
// ONLY contains:
// - Repository Implementations
// - External Service Adapters
// - Persistence Mappers
// - Database Clients

// Repository Implementation - implements domain interface
class SupabaseDocumentRepository implements IDocumentRepository {
  constructor(private supabase: SupabaseClient) {}

  async findById(id: DocumentId): Promise<Document | null> {
    const { data, error } = await this.supabase
      .from('documents')
      .select('*')
      .eq('id', id.value)
      .single()

    if (error || !data) return null
    return DocumentMapper.toDomain(data)  // DB row → Domain entity
  }

  async save(document: Document): Promise<void> {
    const row = DocumentMapper.toPersistence(document)  // Domain → DB row
    await this.supabase.from('documents').upsert(row)
    await this.dispatchEvents(document.domainEvents)
  }
}

// Mapper - converts between domain and persistence
class DocumentMapper {
  static toDomain(row: DatabaseDocument): Document {
    return Document.reconstitute({
      id: DocumentId.create(row.id),
      userId: UserId.create(row.user_id),
      type: DocumentType.create(row.type),
      status: DocumentStatus.create(row.status),
      // ... more fields
    })
  }

  static toPersistence(document: Document): DatabaseDocument {
    return {
      id: document.id.value,
      user_id: document.userId.value,
      type: document.type.value,
      status: document.status.value,
      // ... more fields
    }
  }
}
```

#### Interface Layer (`src/interface/` + `src/app/`)
```typescript
// ONLY contains:
// - API Route Handlers (Controllers)
// - Request/Response Validation
// - React Components
// - API Client/Hooks

// API Route - thin controller
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    // 1. Auth
    const user = await requireAuth(req)

    // 2. Validate request body
    const body = await req.json()
    const validation = verifyDocumentSchema.safeParse(body)
    if (!validation.success) {
      return handleValidationError(validation.error)
    }

    // 3. Create command
    const command = new MarkDocumentVerifiedCommand(
      params.id,
      user.id,
      validation.data.tier
    )

    // 4. Execute via mediator
    const result = await mediator.send(command)

    // 5. Return response
    if (!Result.isOk(result)) return handleError(result.error)
    return successResponse(result.value)

  } catch (error) {
    return handleError(error)
  }
}
```

### Bounded Context Integration

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CONTEXT MAP                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────┐      ┌─────────────┐      ┌─────────────┐                  │
│  │   IDENTITY  │      │  DOCUMENT   │      │VERIFICATION │                  │
│  │   CONTEXT   │─────→│   CONTEXT   │─────→│   CONTEXT   │                  │
│  │             │      │             │      │             │                  │
│  │ BVN/NIN     │      │ Upload      │      │ Trust Score │                  │
│  │ Liveness    │      │ OCR         │      │ Fraud       │                  │
│  └─────────────┘      └─────────────┘      └─────────────┘                  │
│         │                    │                    │                          │
│         │   ┌────────────────┼────────────────────┘                          │
│         │   │                │                                               │
│         ▼   ▼                ▼                                               │
│  ┌─────────────┐      ┌─────────────┐      ┌─────────────┐                  │
│  │    USER     │      │ SPONSORSHIP │      │   PAYMENT   │                  │
│  │   CONTEXT   │←────→│   CONTEXT   │←────→│   CONTEXT   │                  │
│  │             │      │             │      │             │                  │
│  │ Profiles    │      │ Invitation  │      │ Wallet      │                  │
│  │ Roles       │      │ Attestation │      │ Credits     │                  │
│  └─────────────┘      └─────────────┘      └─────────────┘                  │
│                              │                    │                          │
│                              ▼                    ▼                          │
│                       ┌─────────────┐      ┌─────────────┐                  │
│                       │NOTIFICATION │      │    AUDIT    │                  │
│                       │   CONTEXT   │      │   CONTEXT   │                  │
│                       │             │      │             │                  │
│                       │ Email/SMS   │      │ Logging     │                  │
│                       └─────────────┘      └─────────────┘                  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘

Integration Patterns:
─────────────────────
→  Upstream/Downstream (event-driven)
↔  Partnership (shared kernel)
```

### Cross-Context Communication

#### Via Domain Events (Preferred)
```typescript
// Document context publishes event
class DocumentVerifiedEvent extends BaseDomainEvent {
  constructor(public readonly data: {
    documentId: string
    userId: string
    tier: string
  }) {
    super('document.verified')
  }
}

// Notification context subscribes
class SendVerificationEmailHandler {
  async handle(event: DocumentVerifiedEvent) {
    await this.emailService.send({
      to: event.data.userId,
      template: 'document-verified',
      data: { documentId: event.data.documentId }
    })
  }
}

// Payment context subscribes
class DebitVerificationCostHandler {
  async handle(event: DocumentVerifiedEvent) {
    await this.paymentService.debit({
      userId: event.data.userId,
      tier: event.data.tier,
      reason: `Verification ${event.data.documentId}`
    })
  }
}
```

#### Via Application Service (When Synchronous)
```typescript
// Verification handler calls Identity service
class StartVerificationHandler {
  constructor(
    private verificationRepo: IVerificationRepository,
    private identityService: IIdentityVerificationService,  // Domain service interface
  ) {}

  async execute(cmd: StartVerificationCommand) {
    // Check identity is verified first
    const identity = await this.identityService.getVerificationStatus(cmd.userId)
    if (!identity.isVerified) {
      return Result.fail(AppError.preconditionFailed('Identity not verified'))
    }
    // Proceed with document verification...
  }
}
```

---

## Current Status Summary (Updated Jan 5, 2026)

### Core Layers - COMPLETE
| Layer | Status | Details |
|-------|--------|---------|
| **Domain - Shared Kernel** | ✅ Complete | Result pattern, Entity, AggregateRoot, Value Objects |
| **Domain - Verification** | ✅ Complete | Full aggregate, events, repository interface |
| **Domain - Document** | ✅ Complete | Aggregate, value objects, domain service |
| **Domain - User** | ✅ Complete | Multi-role aggregate, events |
| **Domain - Identity** | ✅ Complete | BVN/NIN verification aggregate |
| **Domain - Auth** | ✅ Complete | Session, Password, TOTP, MagicLink, Device |
| **Domain - Notification** | ✅ Complete | Notification aggregate, channels, preferences |
| **Domain - Audit** | ✅ Complete | AuditLog aggregate, actions, resources |
| **Infrastructure - Supabase** | ✅ Complete | Client, base repo, all core repos |
| **Infrastructure - Core Mappers** | ✅ Complete | Identity, User, Document, Verification |
| **Infrastructure - Dojah** | ✅ Complete | Ported from doculet-fresh |
| **Infrastructure - Auth** | ✅ Complete | Supabase auth, Google OAuth, TOTP, MagicLink |
| **Application - CQRS Core** | ✅ Complete | BaseCommand, BaseQuery, Mediator, Errors |
| **Application - Identity** | ✅ Complete | 5 commands, 4 queries, DTOs |
| **Application - Document** | ✅ Complete | 11 commands, 7 queries, DTOs, tests |
| **Application - Verification** | ✅ Complete | 8 commands, 6 queries, DTOs, tests |
| **Application - User** | ✅ Complete | 8 commands, 7 queries, DTOs, tests |
| **Application - Auth** | ✅ Complete | 10+ commands, 5+ queries, DTOs |
| **Interface Layer (API)** | ✅ Complete | Core routes under /api/v2/ (docs, users, verifications, auth) |

### Supporting Layers - HAVE ERRORS
| Layer | Status | Errors | Priority |
|-------|--------|--------|----------|
| **Domain - Sponsorship** | 🔧 Needs fixes | 100+ TS errors | P0 |
| **Domain - University** | 🔧 Needs fixes | 30+ TS errors | P1 |
| **Domain - Banking** | 🔧 Needs fixes | 15 TS errors | P2 |
| **Domain - Payment** | 🔧 Needs fixes | 10 TS errors | P2 |
| **Infrastructure - AI/OCR** | 🔧 Needs fixes | 33 TS errors | P1 |
| **Infrastructure - Event Handlers** | 🔧 Needs fixes | 41 TS errors | P1 |
| **Infrastructure - Mappers (supporting)** | 🔧 Needs fixes | 27 TS errors | P1 |

### Not Started
| Layer | Status | Notes |
|-------|--------|-------|
| **Infrastructure - Resend** | ⏳ TODO | Email adapter |
| **Infrastructure - Termii** | ⏳ TODO | SMS/OTP adapter |
| **API Routes - Sponsorship** | ⏳ TODO | Full CRUD needed |
| **API Routes - Banking** | ⏳ TODO | Mono integration |
| **API Routes - Payments** | ⏳ TODO | Paystack integration |
| **Dashboard Pages** | ⏳ TODO | All 4 role dashboards |
| **Marketing Pages** | ⏳ TODO | Landing, pricing, etc. |

---

## 1. Bounded Contexts Mapping

Based on the reference documentation, Doculet has **10 bounded contexts**:

### Core Domains (Competitive Advantage)
| Context | Purpose | Key Aggregates | Status |
|---------|---------|----------------|--------|
| **Verification** | Trust scoring, fraud detection | Verification | ✅ Complete |
| **Document** | File upload, analysis, sharing | Document | ✅ Complete |
| **Identity** | BVN/NIN verification | IdentityVerification | ✅ Complete |

### Supporting Domains (Enable Core)
| Context | Purpose | Key Aggregates | Status |
|---------|---------|----------------|--------|
| **User** | Registration, profiles, roles | User | ✅ Complete |
| **Sponsorship** | Student-sponsor relationships | Sponsorship, Attestation | ⏳ TODO |
| **Banking** | Bank account linking | LinkedAccount | ⏳ TODO |
| **University** | Applications, programs | University, Application | ⏳ TODO |

### Generic Domains (Commodity)
| Context | Purpose | Key Aggregates | Status |
|---------|---------|----------------|--------|
| **Payment** | Credits, transactions | CreditBalance, Transaction | ⏳ TODO |
| **Notification** | Email, push, in-app | Notification | ⏳ TODO |
| **Audit** | Activity logging | AuditLog | ⏳ TODO |

---

## 2. Completed Domain Implementations

### 2.1 Shared Kernel (`src/domain/shared/`) ✅ COMPLETE

```
shared/
├── entities/
│   ├── entity.ts            # Entity<TId> base class
│   ├── aggregate-root.ts    # AggregateRoot<TId>, BaseDomainEvent
│   └── index.ts
├── errors/
│   ├── domain-errors.ts     # ValidationError, NotFoundError, DatabaseError, etc.
│   └── index.ts
├── types/
│   ├── result.ts            # Result<T, E> pattern
│   └── index.ts
└── value-objects/
    ├── bvn.ts               # 11-digit Bank Verification Number
    ├── nin.ts               # 11-digit National ID Number
    ├── currency.ts          # NGN, USD, etc.
    ├── money.ts             # Amount + Currency
    ├── date-range.ts        # Start/end date pairs
    └── index.ts
```

### 2.2 Verification Context (`src/domain/verification/`) ✅ COMPLETE

```
verification/
├── aggregates/
│   ├── verification.ts      # Main aggregate root
│   └── index.ts
├── value-objects/
│   ├── verification-id.ts
│   ├── verification-status.ts  # State machine
│   ├── verification-tier.ts    # ai_only, bank_confirmed, full
│   ├── trust-score.ts          # 0-100 with components
│   ├── risk-level.ts           # low, medium, high, critical
│   └── index.ts
├── events/
│   ├── verification-events.ts  # 8 domain events
│   └── index.ts
├── services/
│   └── trust-score-calculator.ts
├── repositories/
│   ├── verification-repository.ts  # Interface
│   └── index.ts
└── index.ts
```

### 2.3 Document Context (`src/domain/document/`) ✅ COMPLETE

```
document/
├── aggregates/
│   ├── document.ts          # Main aggregate root
│   └── index.ts
├── value-objects/
│   ├── document-id.ts
│   ├── document-type.ts     # bank_statement, passport, etc.
│   ├── file-hash.ts         # SHA256/MD5 with integrity check
│   ├── file-size.ts         # Bytes with formatting
│   ├── share-token.ts       # Cryptographic share links
│   └── index.ts
├── events/
│   ├── document-events.ts   # 6 domain events
│   └── index.ts
├── services/
│   └── document-verification-orchestrator.ts
├── repositories/
│   ├── document-repository.ts  # Interface
│   └── index.ts
└── index.ts
```

### 2.4 User Context (`src/domain/user/`) ✅ COMPLETE

```
user/
├── aggregates/
│   ├── user.ts              # Multi-role aggregate (student, sponsor, university, admin)
│   └── index.ts
├── value-objects/
│   ├── user-id.ts
│   ├── email.ts             # With domain extraction, edu detection
│   ├── phone-number.ts      # Nigerian format (+234)
│   ├── user-role.ts         # With permissions
│   ├── profile-status.ts    # State machine
│   └── index.ts
├── events/
│   ├── user-events.ts       # 14 domain events
│   └── index.ts
├── repositories/
│   ├── user-repository.ts   # Interface
│   └── index.ts
└── index.ts
```

### 2.5 Identity Context (`src/domain/identity/`) ✅ COMPLETE

```
identity/
├── aggregates/
│   ├── identity-verification.ts  # BVN/NIN verification workflow
│   └── index.ts
├── value-objects/
│   ├── identity-verification-id.ts
│   ├── verification-status.ts    # State machine with transitions
│   ├── verification-type.ts      # bvn, nin, bvn_face, nin_face, liveness, full
│   ├── name-match-result.ts      # Levenshtein fuzzy matching
│   └── index.ts
├── events/
│   ├── identity-events.ts        # 9 domain events
│   └── index.ts
├── repositories/
│   ├── identity-verification-repository.ts  # Interface
│   └── index.ts
└── index.ts
```

---

## 3. Infrastructure Layer ✅ FIRST REPOSITORY COMPLETE

### 3.1 Supabase Persistence (`src/infrastructure/persistence/`)

```
persistence/
├── supabase/
│   ├── client.ts                        # ✅ Server & admin client factory
│   ├── base-repository.ts               # ✅ Event dispatch, error handling
│   ├── identity-verification-repository.ts  # ✅ Full implementation
│   └── index.ts
└── mappers/
    ├── identity-verification-mapper.ts  # ✅ Complete
    ├── user-mapper.ts                   # ⏳ TODO
    ├── document-mapper.ts               # ⏳ TODO
    ├── verification-mapper.ts           # ⏳ TODO
    └── index.ts
```

### 3.2 External Services (`src/infrastructure/services/`) - TODO

```
services/
├── dojah/           # BVN/NIN API adapter
├── mono/            # Bank verification adapter
└── email/           # Resend email adapter
```

---

## 4. Resume Points (CRASH RECOVERY)

### Session: January 4, 2026 - Current

**Architecture Decisions Made**:
- ✅ **Full CQRS** pattern (separate command/query handlers with mediator)
- ✅ **Port existing Dojah** client from doculet-fresh (not build new)
- ✅ **All four repositories** priority (User, Document, Verification, Identity)
- ✅ **New clean routes** for Interface Layer (under /api/v2/)

**All Application Layers COMPLETE**:
- ✅ CQRS Infrastructure (BaseCommand, BaseQuery, Mediator, ApplicationError)
- ✅ Dojah Adapter (ported from doculet-fresh)
- ✅ Identity Context (5 commands, 4 queries, DTOs)
- ✅ Document Context (11 commands, 7 queries, DTOs, 3 test files)
- ✅ Verification Context (8 commands, 6 queries, DTOs, 4 test files)
- ✅ User Context (8 commands, 7 queries, DTOs, 5 test files)

**Phase 5 COMPLETE!** Interface Layer API Routes are done.

```
Phase 5: Interface Layer API Routes (src/app/api/v2/) ✅ COMPLETE
├── _shared/
│   ├── auth.ts              ✅ requireAuth(), requireRole(), optionalAuth()
│   ├── validation.ts        ✅ Zod schema validation + common schemas
│   ├── response.ts          ✅ successResponse(), handleError(), paginatedResponse()
│   └── index.ts             ✅ Re-exports
├── documents/
│   ├── route.ts             ✅ GET (list), POST (upload)
│   ├── [id]/
│   │   ├── route.ts         ✅ GET, PUT, DELETE
│   │   ├── analyze/route.ts ✅ POST (start analysis)
│   │   ├── verify/route.ts  ✅ POST (mark verified/rejected)
│   │   └── share/route.ts   ✅ GET, POST, DELETE (share links)
│   └── statistics/route.ts  ✅ GET (admin stats)
├── verifications/
│   ├── route.ts             ✅ GET (list), POST (start)
│   ├── [id]/
│   │   ├── route.ts         ✅ GET
│   │   ├── result/route.ts  ✅ POST (record result)
│   │   ├── complete/route.ts ✅ POST
│   │   └── reject/route.ts  ✅ POST
│   ├── pending-reviews/route.ts ✅ GET (admin)
│   └── statistics/route.ts  ✅ GET (admin stats)
└── users/
    ├── route.ts             ✅ GET (admin list)
    ├── me/
    │   ├── route.ts         ✅ GET, PUT (current user)
    │   ├── settings/route.ts ✅ GET, PUT
    │   └── onboarding/route.ts ✅ GET, PUT
    ├── [id]/
    │   ├── route.ts         ✅ GET, PUT, DELETE (admin)
    │   └── role/route.ts    ✅ PUT (admin role change)
    └── statistics/route.ts  ✅ GET (admin stats)
```

**IF AGENT CRASHES, RESUME WITH Phase 6 (Remaining Domains)**:
- Sponsorship Context (Student-sponsor relationships, attestations)
- Banking Context (Bank account linking via Mono)
- University Context (Applications, programs)
- Payment Context (Credits, transactions)
- Notification Context (Email, push, in-app)
- Audit Context (Activity logging)

**Route Pattern to Follow**:
```typescript
// src/app/api/v2/documents/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { mediator } from '@/application'
import { GetUserDocumentsQuery } from '@/application/document'
import { requireAuth, handleError, successResponse } from '../_shared'

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const result = await mediator.query(new GetUserDocumentsQuery(user.id))
    if (!Result.isOk(result)) return handleError(result.error)
    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
```

**Key Patterns (if you forget)**:
```typescript
// Result pattern (static methods!)
Result.ok(value)
Result.fail(error)
Result.isOk(result)  // NOT result.isOk()

// CQRS pattern
mediator.send(new SomeCommand(...))  // For commands (state changes)
mediator.query(new SomeQuery(...))   // For queries (read-only)

// Handler pattern
export class SomeHandler implements ICommandHandler<SomeCommand, TResult> {
  readonly handlesCommand = 'context.commandName'
  async execute(command: SomeCommand): Promise<Result<TResult, ApplicationError>> { }
}
```

---

## 5. Key Patterns Used

### Result Pattern
```typescript
const result = User.create({ email: "test@example.com", role: "student" })
if (!result.isOk()) {
  return result.error // ValidationError
}
const user = result.value
```

### Aggregate Events
```typescript
class User extends AggregateRoot<UserId> {
  promote() {
    this.addDomainEvent(new UserPromotedEvent({ userId: this._id.value }))
  }
}
```

### State Machine Status
```typescript
class IdentityVerificationStatus {
  canTransitionTo(target: StatusType): boolean {
    return ALLOWED_TRANSITIONS[this._value]?.includes(target) ?? false
  }
}
```

### Repository Interface
```typescript
interface IUserRepository {
  findById(id: UserId): Promise<User | null>
  save(user: User): Promise<void>
}
```

---

## 6. Implementation Phases

### Phase 1: Core Domains ✅ COMPLETE
- [x] Shared Kernel (Result, Value Objects, Base Classes)
- [x] Verification Context
- [x] Document Context
- [x] Identity Context

### Phase 2: Supporting Domains ✅ COMPLETE
- [x] User Context

### Phase 3: Infrastructure ✅ COMPLETE
- [x] Supabase client factory
- [x] Base repository pattern
- [x] Identity verification mapper + repository
- [x] User mapper + repository
- [x] Document mapper + repository
- [x] Verification mapper + repository
- [x] Dojah service adapter (ported from doculet-fresh)

### Phase 4: Application Layer ✅ COMPLETE
Architecture: **Full CQRS with Mediator Pattern**

**CQRS Core (`src/application/shared/`)**:
- [x] BaseCommand, ICommandHandler interfaces
- [x] BaseQuery, IQueryHandler interfaces
- [x] Mediator (registry-based command/query routing)
- [x] ApplicationError, AppErrorCodes

**Identity Context (`src/application/identity/`)**:
- [x] 5 Commands: StartBVNVerification, StartNINVerification, CompleteVerification, FailVerification, RetryVerification
- [x] 4 Queries: GetVerificationById, GetVerificationByUserId, GetVerificationByReference, GetVerificationHistory
- [x] DTOs: IdentityVerificationDTO, IdentityVerificationSummaryDTO

**Document Context (`src/application/document/`)**:
- [x] 11 Commands: UploadDocument, StartAnalysis, RecordExtractedData, MarkVerified, RejectDocument, ArchiveDocument, CreateShareLink, RevokeShareLink, RecordShareLinkAccess, AddVersion, UpdateMetadata
- [x] 7 Queries: GetDocumentById, GetUserDocuments, GetDocumentStatus, GetDocumentVersions, GetShareLink, GetDocumentStatistics, FindDuplicateDocuments
- [x] DTOs: DocumentDTO, DocumentSummaryDTO, ShareLinkDTO, etc.
- [x] Mappers: Domain-to-DTO mappers
- [x] Tests: 3 test files

**Verification Context (`src/application/verification/`)**:
- [x] 8 Commands: StartVerification, RecordResult, RecordFraudSignal, CalculateTrustScore, CompleteVerification, RejectVerification, ExpireVerification, RequestManualReview
- [x] 6 Queries: GetVerificationById, GetDocumentVerifications, GetVerificationStatus, GetPendingReviews, GetVerificationStatistics, GetFraudSignals
- [x] DTOs: VerificationDTO, VerificationSummaryDTO, FraudSignalDTO, etc.
- [x] Mappers: Domain-to-DTO mappers
- [x] Tests: 4 test files

**User Context (`src/application/user/`)**:
- [x] 8 Commands: CreateUser, UpdateProfile, UpdateSettings, CompleteOnboardingStep, ActivateUser, DeactivateUser, ChangeRole, DeleteUser
- [x] 7 Queries: GetUserById, GetUserByEmail, GetUserProfile, GetUserSettings, GetOnboardingStatus, ListUsers, GetUserStatistics
- [x] DTOs: UserDTO, UserSummaryDTO, UserProfileDTO, OnboardingStatusDTO, etc.
- [x] Mappers: Domain-to-DTO mappers
- [x] Tests: 5 test files

### Phase 5: Interface Layer (API Routes) ✅ COMPLETE
New clean routes under `/api/v2/` using CQRS mediator:
- [x] Shared utilities (auth.ts, validation.ts, response.ts)
- [x] Document routes (`/api/v2/documents/`)
- [x] Verification routes (`/api/v2/verifications/`)
- [x] User routes (`/api/v2/users/`)
- [x] Mediator factory and singleton instance

### Phase 6: Remaining Domains ⏳ FUTURE
- [ ] Sponsorship Context
- [ ] Banking Context
- [ ] University Context
- [ ] Payment Context
- [ ] Notification Context
- [ ] Audit Context

---

## 7. Missing Architectural Considerations

The following areas have NOT yet been addressed and should be considered for a production-ready system:

### 7.1 Event Infrastructure (CRITICAL)

**Current State**: Domain events are defined but only have `NoOpEventDispatcher` and `LoggingEventDispatcher`. Events are collected but not actually processed.

**Missing**:
| Component | Purpose | Priority |
|-----------|---------|----------|
| **Event Store** | Persist domain events for replay/audit | High |
| **Event Bus** | Async dispatch to multiple handlers | High |
| **Event Handlers Registry** | Map events to handlers | High |
| **Outbox Pattern** | Guarantee event delivery with DB transactions | Medium |
| **Dead Letter Queue** | Handle failed event processing | Medium |

**Recommendation**: Start with synchronous in-process event dispatch, then add async queue (e.g., Inngest, Trigger.dev, or Supabase Edge Functions).

### 7.2 Next.js Middleware (HIGH)

**Current State**: No `middleware.ts` file exists. Auth is checked per-route in API handlers.

**Missing**:
```typescript
// src/middleware.ts - DOES NOT EXIST
export function middleware(request: NextRequest) {
  // Route protection
  // Rate limiting
  // Request logging
  // CORS handling
  // Security headers
}
```

**Impact**: Every protected route must manually call `requireAuth()`. No centralized protection for dashboard pages.

### 7.3 Caching Strategy (MEDIUM)

**Current State**: No caching implementation found. All reads hit the database directly.

**Missing**:
| Cache Level | Use Case | Implementation |
|-------------|----------|----------------|
| **Response Cache** | API responses | Next.js `revalidate` or `unstable_cache` |
| **Query Cache** | TanStack Query | `staleTime`, `cacheTime` configuration |
| **Data Cache** | Frequently accessed data | Redis or in-memory (Map) |
| **Session Cache** | User sessions | Already handled by Supabase Auth |

**Recommendation**: Start with TanStack Query's built-in cache, add Next.js caching for static/slow-changing data.

### 7.4 Rate Limiting (HIGH)

**Current State**: `RateLimitError` exists in application errors but no rate limiting is implemented.

**Missing**:
- API rate limiting (requests per minute/hour)
- Authentication rate limiting (login attempts)
- Verification rate limiting (prevent abuse of external APIs)
- File upload rate limiting

**Options**:
- Vercel Edge Middleware with `@upstash/ratelimit`
- Next.js middleware with in-memory store
- Supabase Edge Functions for API-level limiting

### 7.5 Background Jobs / Queues (HIGH)

**Current State**: No background job infrastructure.

**Missing Use Cases**:
| Job | Trigger | Purpose |
|-----|---------|---------|
| Verification expiration | Scheduled (cron) | Auto-expire pending verifications |
| Document analysis | After upload | Async OCR/AI processing |
| Email sending | After events | Send notifications |
| Report generation | Scheduled/manual | Generate verification reports |
| Cleanup | Scheduled | Delete expired tokens, temp files |

**Options**:
- Inngest (event-driven, built for Next.js)
- Trigger.dev (similar to Inngest)
- Supabase Edge Functions + pg_cron
- Vercel Cron Jobs (limited)

### 7.6 CI/CD Pipeline (HIGH)

**Current State**: No `.github/workflows/` directory.

**Missing**:
```yaml
# .github/workflows/ci.yml - DOES NOT EXIST
- Type checking (tsc --noEmit)
- Linting (eslint)
- Unit tests (vitest)
- Integration tests
- Build verification
- Preview deployments
- Production deployment
```

### 7.7 Monitoring & Observability (HIGH)

**Current State**: PLAN.md mentions Sentry + Vercel Analytics but neither is implemented.

**Missing**:
| Tool | Purpose | Status |
|------|---------|--------|
| **Sentry** | Error tracking, performance | Not installed |
| **Vercel Analytics** | Web vitals, usage | Not configured |
| **Structured Logging** | Consistent log format | Using console.log |
| **Health Checks** | API status endpoints | Not implemented |
| **Metrics** | Business metrics (verifications/day) | Not implemented |

**Recommendation**: Add Sentry immediately for error visibility in production.

### 7.8 Database Migrations & RLS (CRITICAL)

**Current State**: No `supabase/migrations/` directory. Database schema not defined in code.

**Missing**:
- Migration files for all tables
- Row Level Security (RLS) policies
- Database indexes for performance
- Triggers for audit logging
- Functions for complex operations

**Risk**: Without migrations, schema is managed manually in Supabase dashboard. No version control.

### 7.9 Testing Infrastructure (MEDIUM)

**Current State**: 12 test files exist in `application/` but no test configuration.

**Missing**:
| Test Type | Tool | Status |
|-----------|------|--------|
| Unit Tests | Vitest | Files exist, no config |
| Integration Tests | Vitest + Supabase | Not started |
| E2E Tests | Playwright | Not started |
| Component Tests | Storybook | Not started |
| API Tests | Supertest/Vitest | Not started |

**Missing Files**:
```
vitest.config.ts
playwright.config.ts
.storybook/
__tests__/
```

### 7.10 API Documentation (LOW)

**Current State**: No OpenAPI/Swagger documentation.

**Missing**:
- OpenAPI 3.0 spec for `/api/v2/` routes
- API documentation site (Swagger UI, Redoc)
- Postman/Insomnia collection
- SDK generation for university integrations

### 7.11 Security Hardening (HIGH)

**Current State**: Basic auth exists (`requireAuth`, `requireRole`), but missing several security layers.

**Missing**:
| Security Measure | Status |
|------------------|--------|
| CORS configuration | Not configured |
| Security headers (CSP, HSTS) | Not configured |
| Input sanitization | Zod validation only |
| SQL injection prevention | Supabase handles |
| XSS prevention | React handles |
| CSRF protection | Not implemented |
| API key authentication | Not implemented |
| Webhook signature verification | Not implemented |

### 7.12 Environment Configuration (LOW)

**Current State**: No typed environment validation.

**Missing**:
```typescript
// src/lib/env.ts - DOES NOT EXIST
import { z } from 'zod'

const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  DOJAH_API_KEY: z.string().min(1),
  // ... all env vars
})

export const env = envSchema.parse(process.env)
```

### 7.13 Data Migration Strategy (MEDIUM)

**Current State**: No plan for migrating data from doculet-fresh (v1) to doculet-v2.

**Missing**:
- Data transformation scripts
- Migration validation
- Rollback plan
- Downtime strategy
- User communication plan

### 7.14 Unit of Work / Transaction Support (MEDIUM)

**Current State**: Each repository operation is independent. No transaction grouping.

**Missing**:
```typescript
// Unit of Work pattern for atomic operations
interface IUnitOfWork {
  begin(): Promise<void>
  commit(): Promise<void>
  rollback(): Promise<void>
  documentRepository: IDocumentRepository
  verificationRepository: IVerificationRepository
}
```

**Impact**: Complex operations that span multiple aggregates can't be atomic.

### 7.15 Feature Flags (LOW)

**Current State**: No feature flag system.

**Use Cases**:
- Rolling out new verification tiers
- A/B testing UI changes
- Gradual migration from v1 to v2

**Options**: LaunchDarkly, Vercel Edge Config, custom implementation

---

### Priority Matrix

| Priority | Items |
|----------|-------|
| **P0 - Critical** | Database Migrations/RLS, Event Infrastructure |
| **P1 - High** | Middleware, Rate Limiting, Background Jobs, CI/CD, Monitoring, Security |
| **P2 - Medium** | Caching, Testing, Data Migration, Transactions |
| **P3 - Low** | API Docs, Env Validation, Feature Flags |

---

## 8. Directory Structure

```
src/
├── domain/               ✅ CORE COMPLETE
│   ├── shared/           ✅ Complete (Result, Entity, AggregateRoot, Value Objects)
│   ├── verification/     ✅ Complete (Aggregate, Events, Repository Interface)
│   ├── document/         ✅ Complete (Aggregate, Events, Repository Interface)
│   ├── user/             ✅ Complete (Multi-role Aggregate, Events)
│   ├── identity/         ✅ Complete (BVN/NIN Verification Aggregate)
│   ├── sponsorship/      ⏳ TODO
│   ├── banking/          ⏳ TODO
│   ├── university/       ⏳ TODO
│   ├── payment/          ⏳ TODO
│   ├── notification/     ⏳ TODO
│   └── audit/            ⏳ TODO
│
├── infrastructure/       ✅ CORE COMPLETE
│   ├── persistence/
│   │   ├── supabase/     ✅ Complete (Client, BaseRepo, All Core Repos)
│   │   └── mappers/      ✅ Complete (Identity, User, Document, Verification)
│   └── services/
│       └── dojah/        ✅ Complete (Ported from doculet-fresh)
│
├── application/          ✅ CORE COMPLETE
│   ├── shared/           ✅ CQRS Core (Command, Query, Mediator, Errors)
│   ├── identity/         ✅ 5 Commands, 4 Queries, DTOs
│   ├── document/         ✅ 11 Commands, 7 Queries, DTOs, Tests
│   ├── verification/     ✅ 8 Commands, 6 Queries, DTOs, Tests
│   └── user/             ✅ 8 Commands, 7 Queries, DTOs, Tests
│
└── app/api/v2/           ✅ COMPLETE (New clean API routes)
    ├── _shared/          ✅ (auth.ts, validation.ts, response.ts)
    ├── auth/             ✅ (login, register, logout, magic-link, password-reset, totp, sessions, google)
    ├── documents/        ✅ (routes, [id], analyze, verify, share, statistics)
    ├── verifications/    ✅ (routes, [id], result, complete, reject, pending-reviews, statistics)
    └── users/            ✅ (routes, me, settings, onboarding, [id], role, statistics)
```
