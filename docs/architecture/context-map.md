# Context Map

This document describes how bounded contexts communicate and integrate with each other in the Doculet architecture.

---

## Table of Contents

1. [Context Map Overview](#context-map-overview)
2. [Relationship Types](#relationship-types)
3. [Upstream/Downstream Relationships](#upstreamdownstream-relationships)
4. [Shared Kernel](#shared-kernel)
5. [Anti-Corruption Layers](#anti-corruption-layers)
6. [Coordinators](#coordinators)
7. [Event-Driven Communication](#event-driven-communication)
8. [Integration Patterns](#integration-patterns)

---

## Context Map Overview

```mermaid
graph TB
    subgraph External["External Systems (Upstream)"]
        Dojah["Dojah API<br/>(Identity Provider)"]
        Mono["Mono API<br/>(Banking Provider)"]
        Paystack["Paystack API<br/>(Payment Provider)"]
        Supabase["Supabase<br/>(Auth/Storage)"]
    end

    subgraph ACL["Anti-Corruption Layers"]
        DojahACL["Dojah Translator"]
        MonoACL["Mono Translator"]
        PaystackACL["Paystack Translator"]
    end

    subgraph Core["Core Domain"]
        User["User Context"]
        Auth["Auth Context"]
        Document["Document Context"]
        Verification["Verification Context"]
        Identity["Identity Context"]
        Payment["Payment Context"]
        Banking["Banking Context"]
        Sponsorship["Sponsorship Context"]
        Student["Student Context"]
        University["University Context"]
        Notification["Notification Context"]
        Audit["Audit Context"]
        Fraud["Fraud Context"]
    end

    subgraph Shared["Shared Kernel"]
        SharedVO["Shared Value Objects"]
        SharedTypes["Result, DomainError"]
        EventBus["Event Bus"]
    end

    subgraph Coordinators["Cross-Context Coordinators"]
        VerificationCoord["Verification Coordinator"]
        PaymentCoord["Payment Coordinator"]
        SponsorshipCoord["Sponsorship Coordinator"]
        OnboardingCoord["User Onboarding Coordinator"]
    end

    %% External to ACL
    Dojah --> DojahACL
    Mono --> MonoACL
    Paystack --> PaystackACL

    %% ACL to Domain
    DojahACL --> Identity
    MonoACL --> Banking
    PaystackACL --> Payment

    %% Core relationships
    User --> Auth
    User --> Student
    Document --> Verification
    Verification --> Identity
    Verification --> Fraud
    Student --> University
    Payment --> Banking
    Sponsorship --> Payment
    Sponsorship --> Student

    %% Coordinators
    VerificationCoord --> Verification
    VerificationCoord --> Document
    VerificationCoord --> User
    PaymentCoord --> Payment
    PaymentCoord --> User
    SponsorshipCoord --> Sponsorship
    SponsorshipCoord --> Student
    SponsorshipCoord --> Payment
    OnboardingCoord --> User
    OnboardingCoord --> Student
    OnboardingCoord --> Document

    %% Event Bus
    EventBus --> Notification
    EventBus --> Audit

    %% Shared Kernel
    SharedVO --> User
    SharedVO --> Document
    SharedVO --> Verification
    SharedVO --> Payment
```

---

## Relationship Types

### Customer-Supplier (Upstream/Downstream)

| Upstream | Downstream | Description |
|----------|------------|-------------|
| User | Student | Student depends on User for identity |
| User | Auth | Auth manages sessions for Users |
| Document | Verification | Verification processes Documents |
| Verification | Fraud | Fraud aggregates signals from Verification |
| Payment | Sponsorship | Sponsorship uses Payment for disbursements |
| Identity | Verification | Verification uses Identity results |

### Conformist

| Context | Conforms To | Description |
|---------|-------------|-------------|
| All Contexts | Shared Kernel | Use common value objects and types |
| Notification | User | Conforms to user preferences schema |
| Audit | All Contexts | Conforms to event structure for logging |

### Partnership

| Context A | Context B | Description |
|-----------|-----------|-------------|
| Student | University | Collaborate on enrollment process |
| Sponsorship | Student | Collaborate on funding management |

---

## Upstream/Downstream Relationships

### External System Integrations (Upstream)

External systems are always upstream - we consume their APIs and must adapt to their data models.

```mermaid
flowchart LR
    subgraph External["External (Upstream)"]
        Dojah
        Mono
        Paystack
    end

    subgraph ACL["Anti-Corruption Layer"]
        DojahT["DojahTranslator"]
        MonoT["MonoTranslator"]
        PaystackT["PaystackTranslator"]
    end

    subgraph Domain["Domain (Downstream)"]
        Identity
        Banking
        Payment
    end

    Dojah --> DojahT
    Mono --> MonoT
    Paystack --> PaystackT

    DojahT --> Identity
    MonoT --> Banking
    PaystackT --> Payment
```

### Internal Context Dependencies

#### User Context (Upstream)

The User context is upstream to many other contexts since user identity is foundational.

```mermaid
flowchart TB
    User["User Context (Upstream)"]

    User --> Auth["Auth Context"]
    User --> Student["Student Context"]
    User --> Payment["Payment Context"]
    User --> Notification["Notification Context"]
    User --> Audit["Audit Context"]
```

#### Verification Pipeline

```mermaid
flowchart LR
    Document["Document<br/>(Upstream)"]
    Document --> Verification["Verification<br/>(Downstream)"]
    Identity["Identity<br/>(Supplier)"]
    Identity --> Verification
    Verification --> Fraud["Fraud<br/>(Consumer)"]
```

---

## Shared Kernel

The Shared Kernel contains code that multiple bounded contexts share. Changes to the shared kernel require coordination across all consuming contexts.

### Shared Value Objects

```typescript
// src/domain/shared/value-objects/

// Identifiers - used across all contexts
UserId          // Universal user identifier
Email           // Validated email address
PhoneNumber     // Validated phone number

// Financial
Money           // Amount + Currency
Currency        // Currency code (NGN, USD, etc.)

// Verification
RiskLevel       // low | medium | high | critical
VerificationTier // ai_only | bank_confirmed | full

// Nigerian Identity
BVN             // Bank Verification Number
NIN             // National Identification Number
```

### Shared Types

```typescript
// src/domain/shared/types/

// Result pattern for error handling
Result<T, E>    // Success or failure
DomainError     // Base error class
AsyncResult<T, E> // Promise<Result<T, E>>

// Pagination
PaginatedResult<T>
PaginationParams

// Domain Events
DomainEvent     // Base event interface
```

### Shared Base Classes

```typescript
// src/domain/shared/entities/

Entity<TId>     // Base entity
AggregateRoot<TId> // Base aggregate with events
ValueObject     // Base value object
```

### Shared Specifications

```typescript
// src/domain/shared/specifications/

ISpecification<T>         // Specification interface
CompositeSpecification<T> // Base with and/or/not
```

---

## Anti-Corruption Layers

Anti-Corruption Layers (ACLs) protect our domain from external system complexity. They translate external data models to domain models and vice versa.

### Dojah ACL (Identity Verification)

Location: `src/infrastructure/acl/dojah/`

```typescript
// DojahTranslator - Translates Dojah responses to domain models

class DojahTranslator {
  // BVN Translation
  static normalizeBVNResponse(raw: DojahBVNRawResponse): DojahNormalizedBVNResult
  static translateBVNToDomain(normalized, providedName): BVNVerificationResult
  static translateBVN(raw, providedName): BVNVerificationResult

  // NIN Translation
  static normalizeNINResponse(raw: DojahNINRawResponse): DojahNormalizedNINResult
  static translateNINToDomain(normalized, providedName): NINVerificationResult
  static translateNIN(raw, providedName): NINVerificationResult

  // Liveness & Face Match Translation
  static normalizeLivenessResponse(raw): DojahNormalizedLivenessResult
  static normalizeFaceMatchResponse(raw, matchedAgainst): DojahNormalizedFaceMatchResult
  static translateFaceToDomain(liveness, faceMatch?): FaceVerificationResult

  // Error Translation
  static translateErrorCode(message: string): DojahErrorCode
  static isRetryableError(code: DojahErrorCode): boolean

  // Value Object Creation
  static createBVN(value: string): Result<BVN, ValidationError>
  static createNIN(value: string): Result<NIN, ValidationError>

  // Private helpers for normalization
  - normalizeName(name: string): string
  - parseDate(dateStr: string): Date | null
  - normalizeGender(gender: string): 'male' | 'female' | 'unknown'
  - normalizePhone(phone: string): string | null
  - normalizeConfidenceScore(score: number): number  // 0-100
  - calculateNameMatch(provided, verified, parts): NameMatchResult
}
```

**Key Responsibilities:**
- Parse and validate raw API responses
- Normalize data formats (dates, names, phone numbers)
- Map to domain value objects
- Handle missing/invalid data gracefully
- Translate error codes to domain-specific codes

### Mono ACL (Banking)

Location: `src/infrastructure/acl/mono/`

```typescript
class MonoTranslator {
  // Account Translation
  static normalizeAccountResponse(raw): NormalizedBankAccount
  static translateAccountToDomain(normalized): BankAccountDTO

  // Transaction Translation
  static normalizeTransactions(raw): NormalizedTransaction[]
  static translateTransactionsToDomain(normalized): TransactionDTO[]

  // Identity Verification from Bank
  static translateBankIdentity(raw): BankIdentityResult

  // Error Translation
  static translateErrorCode(monoError): BankingErrorCode
}
```

### Paystack ACL (Payments)

Location: `src/infrastructure/acl/paystack/`

```typescript
class PaystackTranslator {
  // Payment Initialization
  static normalizeInitResponse(raw): NormalizedPaymentInit
  static translateInitToDomain(normalized): PaymentInitResult

  // Payment Verification
  static normalizeVerifyResponse(raw): NormalizedPaymentVerification
  static translateVerifyToDomain(normalized): PaymentVerificationResult

  // Webhook Translation
  static normalizeWebhookEvent(raw): NormalizedWebhookEvent
  static translateWebhookToDomain(normalized): PaymentEvent

  // Error Translation
  static translateErrorCode(paystackError): PaymentErrorCode
}
```

### ACL Architecture Pattern

```mermaid
flowchart TB
    subgraph External["External System"]
        API["External API"]
        RawTypes["Raw Response Types"]
    end

    subgraph ACL["Anti-Corruption Layer"]
        Client["API Client<br/>(HTTP/SDK)"]
        ExtTypes["External Types<br/>(Raw schemas)"]
        Translator["Translator<br/>(Normalization + Mapping)"]
        NormTypes["Normalized Types<br/>(Clean intermediate)"]
    end

    subgraph Domain["Domain Layer"]
        DomainTypes["Domain Types<br/>(Value Objects, DTOs)"]
        Aggregate["Aggregate Root"]
    end

    API --> Client
    RawTypes --> ExtTypes
    Client --> Translator
    ExtTypes --> Translator
    Translator --> NormTypes
    NormTypes --> Translator
    Translator --> DomainTypes
    DomainTypes --> Aggregate
```

---

## Coordinators

Coordinators are application-layer services that orchestrate cross-context operations. They ensure data consistency across bounded contexts.

### Verification Coordinator

Location: `src/application/coordinators/verification-coordinator.ts`

Orchestrates interactions between Verification, Document, and User contexts.

```typescript
class VerificationCoordinator {
  constructor(
    verificationRepository: IVerificationRepository,
    documentRepository: IDocumentRepository,
    userRepository: IUserRepository
  )

  // Event handlers for cross-context coordination
  registerEventHandlers(): void
  dispose(): void

  // Cross-context operations
  getUserVerificationSummary(userId: string): Promise<Result<UserVerificationSummaryDTO>>
  getDocumentVerificationResult(documentId: string): Promise<Result<DocumentVerificationResultDTO>>
  completeVerification(input: CompleteVerificationInput): Promise<Result<void>>
  rejectVerification(input: RejectVerificationInput): Promise<Result<void>>
  recalculateUserTrustScore(input: RecalculateUserTrustScoreInput): Promise<Result<number>>

  // Event handlers
  - handleVerificationCompleted(event: VerificationCompletedEvent): Promise<void>
  - handleVerificationRejected(event: VerificationRejectedEvent): Promise<void>
  - handleFraudDetected(event: FraudDetectedEvent): Promise<void>
  - handleTrustScoreCalculated(event: TrustScoreCalculatedEvent): Promise<void>
}
```

**Responsibilities:**
- Update document status when verification completes
- Recalculate user trust scores after verification events
- Trigger fraud alerts when fraud is detected
- Maintain consistency between verification and document state

### Payment Coordinator

Location: `src/application/coordinators/payment-coordinator.ts`

Orchestrates payment processing across Payment, User, and Notification contexts.

```typescript
class PaymentCoordinator {
  constructor(
    walletRepository: IWalletRepository,
    userRepository: IUserRepository,
    notificationRepository: INotificationRepository,
    paystackService: IPaystackService
  )

  // Payment operations
  initializePayment(input: InitializePaymentInput): Promise<Result<PaymentInitResult>>
  verifyPayment(reference: string): Promise<Result<PaymentVerificationResult>>
  handleWebhook(event: PaystackWebhookEvent): Promise<Result<void>>

  // Credit operations
  purchaseCredits(input: PurchaseCreditInput): Promise<Result<CreditPurchaseResult>>
  useCreditsForVerification(input: UseCreditsInput): Promise<Result<void>>

  // Cross-context coordination
  - notifyPaymentSuccess(userId, amount): Promise<void>
  - notifyPaymentFailure(userId, reason): Promise<void>
  - updateUserWallet(userId, amount, type): Promise<void>
}
```

### Sponsorship Coordinator

Location: `src/application/coordinators/sponsorship-coordinator.ts`

Orchestrates sponsor-student relationships across Sponsorship, Student, Payment, and Notification contexts.

```typescript
class SponsorshipCoordinator {
  constructor(
    sponsorshipRepository: ISponsorshipRepository,
    studentRepository: IStudentRepository,
    walletRepository: IWalletRepository,
    notificationRepository: INotificationRepository
  )

  // Sponsorship operations
  requestSponsorship(input: RequestSponsorshipInput): Promise<Result<SponsorshipDTO>>
  approveSponsorship(sponsorshipId: string, sponsorId: string): Promise<Result<void>>
  rejectSponsorship(sponsorshipId: string, sponsorId: string, reason: string): Promise<Result<void>>

  // Disbursement operations
  initiateDisbursement(input: DisbursementInput): Promise<Result<DisbursementResult>>
  processDisbursement(disbursementId: string): Promise<Result<void>>

  // Cross-context coordination
  - notifyStudentOfApproval(studentId, sponsorshipId): Promise<void>
  - notifySponsorOfRequest(sponsorId, studentId, requestId): Promise<void>
  - updateStudentFundingStatus(studentId): Promise<void>
  - processPaymentForDisbursement(amount, studentAccount): Promise<void>
}
```

### User Onboarding Coordinator

Location: `src/application/coordinators/user-onboarding-coordinator.ts`

Orchestrates the user onboarding flow across User, Student, Document, and Identity contexts.

```typescript
class UserOnboardingCoordinator {
  constructor(
    userRepository: IUserRepository,
    studentRepository: IStudentRepository,
    documentRepository: IDocumentRepository,
    identityService: IIdentityVerificationService,
    notificationRepository: INotificationRepository
  )

  // Onboarding operations
  startOnboarding(userId: string): Promise<Result<OnboardingStatus>>
  completeStep(userId: string, step: OnboardingStep, data: unknown): Promise<Result<OnboardingStatus>>
  getOnboardingStatus(userId: string): Promise<Result<OnboardingStatus>>

  // Step handlers
  - handleEmailVerification(userId): Promise<void>
  - handleProfileCompletion(userId, profileData): Promise<void>
  - handleIdentityVerification(userId, identityData): Promise<void>
  - handleDocumentUpload(userId, documents): Promise<void>

  // Cross-context coordination
  - createStudentProfile(userId, studentData): Promise<void>
  - linkDocumentsToStudent(userId, documentIds): Promise<void>
  - updateUserOnboardingProgress(userId, step): Promise<void>
}
```

---

## Event-Driven Communication

### Event Bus

The Event Bus provides in-process publish-subscribe for domain events.

Location: `src/infrastructure/events/event-bus.ts`

```typescript
class EventBusImpl {
  private subscriptions: Map<string, EventSubscription[]>
  private wildcardSubscriptions: EventSubscription[]

  // Subscribe to specific event type
  subscribe<T extends DomainEvent>(
    eventType: string,
    handler: EventHandler<T>,
    priority?: number
  ): () => void  // Returns unsubscribe function

  // Publish single event
  publish<T extends DomainEvent>(event: T): Promise<void>

  // Publish multiple events
  publishAll<T extends DomainEvent>(events: T[]): Promise<void>

  // Clear all subscriptions
  clear(): void

  // Debug helpers
  getHandlerCount(eventType?: string): number
}

// Singleton export
export const eventBus = new EventBusImpl()
```

### Event Flow Patterns

#### Document Verification Flow

```mermaid
sequenceDiagram
    participant D as Document Context
    participant V as Verification Context
    participant I as Identity Context
    participant F as Fraud Context
    participant N as Notification Context
    participant A as Audit Context

    D->>V: DocumentUploadedEvent
    V->>V: Start verification
    V->>I: Request identity check
    I-->>V: IdentityVerifiedEvent
    V->>F: FraudDetectedEvent (if signals found)
    F-->>V: Risk assessment
    V->>D: VerificationCompletedEvent
    D-->>D: Update status
    V->>N: NotifyUserEvent
    V->>A: AuditLogEvent
```

#### Payment Flow

```mermaid
sequenceDiagram
    participant U as User
    participant P as Payment Context
    participant PS as Paystack ACL
    participant W as Wallet
    participant N as Notification Context
    participant A as Audit Context

    U->>P: Initialize payment
    P->>PS: Create transaction
    PS-->>P: Authorization URL
    P-->>U: Redirect to Paystack

    Note over PS: User completes payment

    PS->>P: Webhook: payment.success
    P->>W: Credit wallet
    W-->>P: WalletCreditedEvent
    P->>N: PaymentSuccessfulEvent
    P->>A: AuditLogEvent
```

#### Sponsorship Flow

```mermaid
sequenceDiagram
    participant St as Student Context
    participant Sp as Sponsorship Context
    participant P as Payment Context
    participant N as Notification Context

    St->>Sp: RequestSponsorshipEvent
    Sp->>N: NotifySponsorEvent

    Note over Sp: Sponsor reviews

    Sp->>Sp: SponsorshipApprovedEvent
    Sp->>St: UpdateStudentFundingEvent
    Sp->>N: NotifyStudentEvent

    Note over Sp: Time passes...

    Sp->>P: DisbursementRequestedEvent
    P->>P: Process payment
    P-->>Sp: PaymentCompletedEvent
    Sp->>N: DisbursementCompletedEvent
```

### Event Subscription Patterns

#### Notification Context (Subscriber)

```typescript
// Subscribe to events that need notifications
eventBus.subscribe<UserCreatedEvent>('user.created', async (event) => {
  await notificationService.sendWelcomeEmail(event.userId)
})

eventBus.subscribe<VerificationCompletedEvent>('verification.completed', async (event) => {
  await notificationService.sendVerificationResult(event.userId, 'success')
})

eventBus.subscribe<PaymentSuccessfulEvent>('payment.successful', async (event) => {
  await notificationService.sendPaymentReceipt(event.userId, event.amount)
})
```

#### Audit Context (Subscriber)

```typescript
// Subscribe to all events for audit logging
eventBus.subscribe<DomainEvent>('*', async (event) => {
  const auditLogProps = EventToAuditTranslator.translateEvent(event)
  if (auditLogProps) {
    const auditLog = AuditLog.create(auditLogProps)
    await auditLogRepository.save(auditLog)
  }
})
```

#### Fraud Context (Subscriber)

```typescript
// Subscribe to events that may indicate fraud
eventBus.subscribe<VerificationRejectedEvent>('verification.rejected', async (event) => {
  await fraudService.recordRejection(event.userId, event.documentId, event.reason)
})

eventBus.subscribe<LoginAttemptFailedEvent>('auth.login_failed', async (event) => {
  await fraudService.recordFailedLogin(event.userId, event.ipAddress)
})

eventBus.subscribe<PaymentFailedEvent>('payment.failed', async (event) => {
  await fraudService.recordPaymentFailure(event.userId, event.reason)
})
```

---

## Integration Patterns

### Saga Pattern for Distributed Transactions

Sagas coordinate long-running transactions across multiple bounded contexts with compensation logic for failures.

Location: `src/application/sagas/`

#### Document Verification Saga

```mermaid
stateDiagram-v2
    [*] --> CreateVerification
    CreateVerification --> AnalyzeDocument: Success
    CreateVerification --> Compensate: Failure
    AnalyzeDocument --> CalculateTrustScore: Success
    AnalyzeDocument --> Compensate: Failure
    CalculateTrustScore --> UpdateDocumentStatus: Success
    CalculateTrustScore --> Compensate: Failure
    UpdateDocumentStatus --> NotifyUser: Success
    UpdateDocumentStatus --> Compensate: Failure
    NotifyUser --> CreateAuditLog: Success/Failure
    CreateAuditLog --> [*]: Complete
    Compensate --> [*]: Compensated
```

```typescript
class DocumentVerificationSaga extends Saga<VerificationSagaState> {
  protected buildSteps() {
    return [
      this.createVerificationStep(),     // Critical - has compensation
      this.analyzeDocumentStep(),        // Critical - has compensation
      this.calculateTrustScoreStep(),    // No compensation needed
      this.updateDocumentStatusStep(),   // Critical - has compensation
      this.notifyUserStep(),             // Non-critical - no compensation
      this.createAuditLogStep(),         // Non-critical - immutable
    ]
  }
}
```

### Repository Pattern with Domain Errors

Repositories return Results instead of throwing exceptions.

```typescript
interface IUserRepository {
  findById(id: UserId): Promise<Result<User, RepositoryError>>
  findByEmail(email: Email): Promise<Result<User | null, RepositoryError>>
  save(user: User): Promise<Result<void, RepositoryError>>
}

// Usage
const userResult = await userRepository.findById(userId)
if (Result.isErr(userResult)) {
  // Handle specific repository error
  if (userResult.error.code === 'NOT_FOUND') {
    return Result.fail(new UserNotFoundError(userId))
  }
  return Result.fail(userResult.error)
}
const user = userResult.value
```

### CQRS with Mediator

Commands and queries are handled by separate handlers via a mediator.

```typescript
// Command
class CreateUserCommand implements ICommand<UserId> {
  readonly commandType = 'CreateUser'
  constructor(
    public readonly email: string,
    public readonly role: string
  ) {}
}

// Query
class GetUserByIdQuery implements IQuery<UserDTO> {
  readonly queryType = 'GetUserById'
  constructor(public readonly userId: string) {}
}

// Usage via mediator
const userId = await mediator.send(new CreateUserCommand(email, role))
const user = await mediator.query(new GetUserByIdQuery(userId))
```

---

## Context Boundaries Summary

| Context | Owns | Consumes From | Publishes To |
|---------|------|---------------|--------------|
| User | User aggregate, profiles | Auth (sessions) | All contexts (UserEvents) |
| Auth | Sessions, login attempts | User (identity) | User, Audit |
| Document | Documents, metadata | User (ownership) | Verification, Audit |
| Verification | Verifications, trust scores | Document, Identity | Document, User, Fraud, Notification, Audit |
| Identity | Identity verification | User | Verification |
| Payment | Wallets, transactions | User | Notification, Audit |
| Banking | Bank accounts | User, Payment | Payment |
| Sponsorship | Sponsorships, disbursements | User, Student, Payment | Student, Notification, Audit |
| Student | Student profiles | User | University, Sponsorship |
| University | Applications, enrollments | Student | Student, Notification |
| Notification | Notifications, templates | All contexts (events) | Audit |
| Audit | Audit logs | All contexts (events) | (None - sink) |
| Fraud | Fraud signals, scores | All contexts (events) | Verification, Notification |

---

## Best Practices

### 1. Keep Contexts Loosely Coupled

- Use events for cross-context communication
- Avoid direct aggregate references across contexts
- Use coordinators for complex cross-context operations

### 2. Protect Domain with ACLs

- Never expose external data models to domain
- Translate early at the boundary
- Handle external errors gracefully

### 3. Respect Context Ownership

- Each context owns its data
- Use read models for cross-context queries
- Don't bypass repository interfaces

### 4. Design Events for Integration

- Events should be self-contained
- Include enough context for consumers
- Version events for backward compatibility
