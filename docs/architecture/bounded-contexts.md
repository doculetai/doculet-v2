# Bounded Contexts Overview

This document describes all bounded contexts in the Doculet DDD architecture, their responsibilities, aggregates, value objects, domain events, and repository interfaces.

---

## Table of Contents

1. [User Context](#1-user-context)
2. [Auth Context](#2-auth-context)
3. [Document Context](#3-document-context)
4. [Verification Context](#4-verification-context)
5. [Identity Context](#5-identity-context)
6. [Payment Context](#6-payment-context)
7. [Banking Context](#7-banking-context)
8. [Sponsorship Context](#8-sponsorship-context)
9. [Student Context](#9-student-context)
10. [University Context](#10-university-context)
11. [Notification Context](#11-notification-context)
12. [Audit Context](#12-audit-context)
13. [Fraud Context](#13-fraud-context)
14. [Shared Kernel](#14-shared-kernel)

---

## 1. User Context

### Purpose and Responsibility

The User Context is the core identity context managing user accounts, profiles, roles, and onboarding status across the platform. It serves as the central authority for user identity information.

### Key Aggregates

#### User (Aggregate Root)

The User aggregate manages the complete lifecycle of a user account.

```typescript
class User extends AggregateRoot<UserId> {
  // Properties
  - email: Email
  - role: UserRole (student | sponsor | university | admin)
  - status: UserStatus (pending | active | suspended | deactivated | deleted)
  - profile: UserProfile
  - onboarding: OnboardingProgress
  - createdAt: Date
  - updatedAt: Date

  // Key Commands
  - activate(): Transition from pending to active
  - suspend(reason): Suspend user account
  - deactivate(reason): User-initiated deactivation
  - delete(deletedBy): Soft delete account
  - updateProfile(props): Update profile information
  - completeOnboardingStep(step): Progress onboarding
  - markEmailVerified(): Verify email
  - markIdentityVerified(): Mark identity as verified
}
```

### Value Objects

| Value Object | Description |
|--------------|-------------|
| `UserId` | Unique identifier (UUID-based) |
| `Email` | Validated email address |
| `UserRole` | Role type enumeration |
| `UserStatus` | State machine for user lifecycle |
| `UserProfile` | Name, phone, avatar, preferences |
| `OnboardingProgress` | Tracks onboarding completion steps |

### Domain Events Published

| Event | Trigger | Description |
|-------|---------|-------------|
| `UserCreatedEvent` | User.create() | New user registered |
| `UserActivatedEvent` | User.activate() | User account activated |
| `UserSuspendedEvent` | User.suspend() | User suspended by admin |
| `UserDeactivatedEvent` | User.deactivate() | User self-deactivated |
| `UserDeletedEvent` | User.delete() | User account deleted |
| `UserProfileUpdatedEvent` | User.updateProfile() | Profile information changed |
| `UserRoleChangedEvent` | User.changeRole() | User role modified |
| `UserEmailVerifiedEvent` | User.markEmailVerified() | Email verified |
| `UserIdentityVerifiedEvent` | User.markIdentityVerified() | KYC completed |
| `UserStatusChangedEvent` | Any status transition | Generic status change |

### Repository Interface

```typescript
interface IUserRepository {
  findById(id: UserId): Promise<Result<User, RepositoryError>>
  findByEmail(email: Email): Promise<Result<User | null, RepositoryError>>
  findAll(filters?, pagination?, sort?): Promise<PaginatedResult<User>>
  save(user: User): Promise<Result<void, RepositoryError>>
  update(user: User): Promise<Result<void, RepositoryError>>
  delete(id: UserId): Promise<Result<void, RepositoryError>>
  exists(id: UserId): Promise<boolean>
  existsByEmail(email: Email): Promise<boolean>
  count(filters?): Promise<number>
  getStatsByStatus(): Promise<UserStatusStats>
}
```

### Relationships

- **Identity Context**: Receives identity verification results
- **Student Context**: Users with student role have corresponding Student aggregate
- **Notification Context**: User preferences drive notification delivery
- **Auth Context**: Authentication sessions linked to users

---

## 2. Auth Context

### Purpose and Responsibility

The Auth Context manages authentication sessions, login attempts, trusted devices, and multi-factor authentication. It is responsible for secure access control.

### Key Aggregates

#### AuthSession (Aggregate Root)

Manages active authentication sessions for users.

```typescript
class AuthSession extends AggregateRoot<SessionId> {
  - userId: UserId
  - sessionToken: SessionToken
  - deviceFingerprint: DeviceFingerprint
  - ipAddress: string
  - userAgent: string
  - expiresAt: Date
  - lastActivityAt: Date
  - isMfaVerified: boolean
}
```

### Entities

| Entity | Description |
|--------|-------------|
| `LoginAttempt` | Tracks login attempts for rate limiting |
| `TrustedDevice` | Devices that skip MFA verification |

### Value Objects

| Value Object | Description |
|--------------|-------------|
| `SessionToken` | Secure session identifier |
| `DeviceFingerprint` | Device identification hash |
| `Password` | Hashed password with strength validation |
| `MagicLinkToken` | Passwordless login token |
| `TOTPSecret` | Time-based OTP secret |

### Domain Events Published

| Event | Trigger | Description |
|-------|---------|-------------|
| `UserLoggedInEvent` | Successful login | User authenticated |
| `UserLoggedOutEvent` | Session termination | User signed out |
| `LoginAttemptFailedEvent` | Invalid credentials | Failed login tracked |
| `SessionExpiredEvent` | Token expiration | Session invalidated |
| `MfaEnabledEvent` | MFA setup | 2FA activated |
| `DeviceTrustedEvent` | Device recognition | Device marked trusted |
| `SuspiciousLoginDetectedEvent` | Anomaly detection | Security alert raised |

### Repository Interface

```typescript
interface ISessionRepository {
  findById(id: SessionId): Promise<AuthSession | null>
  findByToken(token: SessionToken): Promise<AuthSession | null>
  findActiveByUser(userId: UserId): Promise<AuthSession[]>
  save(session: AuthSession): Promise<void>
  delete(id: SessionId): Promise<void>
  deleteAllForUser(userId: UserId): Promise<void>
  deleteExpired(): Promise<number>
}
```

### Domain Services

```typescript
interface IAuthDomainService {
  validatePassword(password: Password, hash: string): Promise<boolean>
  generateMagicLink(email: Email): Promise<MagicLinkToken>
  validateMfaCode(secret: TOTPSecret, code: string): boolean
  detectSuspiciousLogin(attempt: LoginAttempt): boolean
}
```

---

## 3. Document Context

### Purpose and Responsibility

The Document Context manages document uploads, storage, metadata, and verification status. It handles the complete lifecycle of documents from upload to archival.

### Key Aggregates

#### Document (Aggregate Root)

```typescript
class Document extends AggregateRoot<DocumentId> {
  - userId: UserId
  - type: DocumentType
  - status: DocumentStatus (pending | processing | verified | rejected | expired | archived)
  - fileName: string
  - fileSize: number
  - mimeType: string
  - storageKey: string
  - metadata: DocumentMetadata
  - verificationId?: string
  - trustScore?: number
  - certificateId?: string
  - expiresAt?: Date

  // Commands
  - startProcessing(): Begin document analysis
  - markVerified(verificationId, trustScore, certificateId?): Verification passed
  - reject(reason): Verification failed
  - expire(): Mark as expired
  - archive(archivedBy): Move to archive
  - restore(): Restore from archive
}
```

### Value Objects

| Value Object | Description |
|--------------|-------------|
| `DocumentId` | Unique document identifier |
| `DocumentType` | Type classification (passport, transcript, etc.) |
| `DocumentStatus` | State machine for document lifecycle |
| `DocumentMetadata` | Extracted document data |
| `StorageKey` | Cloud storage reference |

### Domain Events Published

| Event | Trigger | Description |
|-------|---------|-------------|
| `DocumentUploadedEvent` | Document.create() | New document uploaded |
| `DocumentProcessingStartedEvent` | Document.startProcessing() | Analysis begun |
| `DocumentVerifiedEvent` | Document.markVerified() | Verification successful |
| `DocumentRejectedEvent` | Document.reject() | Verification failed |
| `DocumentExpiredEvent` | Document.expire() | Document past validity |
| `DocumentArchivedEvent` | Document.archive() | Moved to archive |
| `DocumentRestoredEvent` | Document.restore() | Restored from archive |

### Specifications

```typescript
// Document-specific business rules as specifications
class DocumentExpiringSoonSpec extends CompositeSpecification<Document>
class DocumentRequiresVerificationSpec extends CompositeSpecification<Document>
class DocumentPendingReviewSpec extends CompositeSpecification<Document>
```

### Repository Interface

```typescript
interface IDocumentRepository {
  findById(id: DocumentId): Promise<Result<Document, RepositoryError>>
  findByUserId(userId: UserId, pagination?): Promise<PaginatedResult<Document>>
  findByType(type: DocumentType, filters?): Promise<Document[]>
  findExpiring(withinDays: number): Promise<Document[]>
  save(document: Document): Promise<Result<void, RepositoryError>>
  update(document: Document): Promise<Result<void, RepositoryError>>
  delete(id: DocumentId): Promise<Result<void, RepositoryError>>
  getStatsByUser(userId: string): Promise<DocumentStats>
}
```

---

## 4. Verification Context

### Purpose and Responsibility

The Verification Context orchestrates document verification processes, manages trust scores, and coordinates with external verification services. It determines verification tiers and risk levels.

### Key Aggregates

#### Verification (Aggregate Root)

```typescript
class Verification extends AggregateRoot<VerificationId> {
  - documentId: DocumentId
  - userId: UserId
  - tier: VerificationTier (ai_only | bank_confirmed | full)
  - status: VerificationStatus (pending | in_progress | verified | rejected | expired)
  - trustScore?: TrustScore
  - riskLevel: RiskLevel
  - fraudSignals: FraudSignal[]
  - certificateId?: string
  - expiresAt?: Date
  - requiresManualReview: boolean

  // Commands
  - startVerification(): Begin verification process
  - recordTrustScore(score, confidenceLevel): Set trust metrics
  - addFraudSignal(signal): Record fraud indicator
  - complete(certificateId?): Mark as verified
  - reject(reason): Mark as rejected
  - escalateToManualReview(): Flag for human review
}
```

### Value Objects

| Value Object | Description |
|--------------|-------------|
| `VerificationId` | Unique verification identifier |
| `VerificationTier` | Level of verification (ai_only, bank_confirmed, full) |
| `VerificationStatus` | State machine for verification lifecycle |
| `TrustScore` | 0-100 confidence score |
| `RiskLevel` | Risk classification (low, medium, high, critical) |
| `FraudSignal` | Individual fraud indicator |

### Domain Events Published

| Event | Trigger | Description |
|-------|---------|-------------|
| `VerificationStartedEvent` | Verification.startVerification() | Process initiated |
| `VerificationCompletedEvent` | Verification.complete() | Successfully verified |
| `VerificationRejectedEvent` | Verification.reject() | Verification failed |
| `TrustScoreCalculatedEvent` | Verification.recordTrustScore() | Score computed |
| `FraudDetectedEvent` | Verification.addFraudSignal() | Fraud indicator found |
| `ManualReviewRequiredEvent` | Verification.escalateToManualReview() | Human review needed |
| `VerificationExpiredEvent` | Expiration check | Verification past validity |

### Specifications

```typescript
class VerificationHighRiskSpec extends CompositeSpecification<Verification>
class VerificationExpiredSpec extends CompositeSpecification<Verification>
class VerificationPendingSpec extends CompositeSpecification<Verification>
```

### Repository Interface

```typescript
interface IVerificationRepository {
  findById(id: VerificationId): Promise<Verification | null>
  findByDocumentId(documentId: DocumentId): Promise<Verification[]>
  findByUserId(userId: UserId, pagination?): Promise<PaginatedResult<Verification>>
  findPendingReview(pagination?): Promise<PaginatedResult<Verification>>
  findExpired(limit?): Promise<Verification[]>
  save(verification: Verification): Promise<void>
  delete(id: VerificationId): Promise<void>
  count(filters?): Promise<number>
  getStatistics(filters?): Promise<VerificationStatistics>
}
```

---

## 5. Identity Context

### Purpose and Responsibility

The Identity Context manages Nigerian identity verification (BVN, NIN), liveness checks, and face matching. It integrates with external identity providers (Dojah) through anti-corruption layers.

### Key Aggregates

#### IdentityVerification (Aggregate Root)

```typescript
class IdentityVerification extends AggregateRoot<IdentityVerificationId> {
  - userId: UserId
  - status: IdentityVerificationStatus
  - tier: VerificationTier
  - bvnVerification?: BVNVerificationResult
  - ninVerification?: NINVerificationResult
  - faceVerification?: FaceVerificationResult
  - verifiedName?: string
  - verifiedDateOfBirth?: Date
  - nameMatchScore?: number
  - overallConfidence: number
  - completedAt?: Date

  // Commands
  - recordBVNVerification(result): Store BVN check result
  - recordNINVerification(result): Store NIN check result
  - recordFaceVerification(result): Store liveness/face match
  - complete(): Mark identity as verified
  - reject(reason): Mark as failed
}
```

### Value Objects

| Value Object | Description |
|--------------|-------------|
| `BVN` | Bank Verification Number (11 digits) |
| `NIN` | National Identification Number (11 digits) |
| `NameMatchResult` | Name comparison result with similarity score |
| `LivenessScore` | Liveness detection confidence |
| `FaceMatchScore` | Face comparison confidence |

### Domain Events Published

| Event | Trigger | Description |
|-------|---------|-------------|
| `IdentityVerificationStartedEvent` | Process initiated | Verification begun |
| `BVNVerifiedEvent` | BVN check passed | BVN validated |
| `NINVerifiedEvent` | NIN check passed | NIN validated |
| `FaceVerifiedEvent` | Liveness check passed | Face matched |
| `IdentityVerifiedEvent` | All checks passed | Full identity confirmed |
| `IdentityVerificationFailedEvent` | Any check failed | Verification rejected |

---

## 6. Payment Context

### Purpose and Responsibility

The Payment Context manages wallets, transactions, credits, and payment processing. It integrates with Paystack for payment processing.

### Key Aggregates

#### Wallet (Aggregate Root)

```typescript
class Wallet extends AggregateRoot<WalletId> {
  - userId: UserId
  - balanceCents: number
  - currency: Currency
  - creditBalance: number
  - status: WalletStatus
  - transactions: WalletTransaction[]

  // Commands
  - credit(amountCents, reference, description): Add funds
  - debit(amountCents, reference, description): Remove funds
  - addCredits(count, source): Add verification credits
  - useCredits(count, purpose): Consume credits
  - freeze(reason): Block wallet operations
  - unfreeze(): Restore wallet operations
}
```

#### Transaction (Entity)

```typescript
class WalletTransaction {
  - transactionId: TransactionId
  - type: TransactionType (credit | debit)
  - amountCents: number
  - balanceAfterCents: number
  - reference: string
  - description: string
  - metadata: Record<string, unknown>
  - createdAt: Date
}
```

### Value Objects

| Value Object | Description |
|--------------|-------------|
| `WalletId` | Unique wallet identifier |
| `TransactionId` | Unique transaction identifier |
| `Money` | Amount with currency |
| `PaymentReference` | External payment reference |
| `CreditPackage` | Verification credit bundle |

### Domain Events Published

| Event | Trigger | Description |
|-------|---------|-------------|
| `WalletCreatedEvent` | Wallet.create() | New wallet created |
| `WalletCreditedEvent` | Wallet.credit() | Funds added |
| `WalletDebitedEvent` | Wallet.debit() | Funds removed |
| `CreditsAddedEvent` | Wallet.addCredits() | Credits purchased |
| `CreditsUsedEvent` | Wallet.useCredits() | Credits consumed |
| `WalletFrozenEvent` | Wallet.freeze() | Wallet blocked |
| `PaymentSuccessfulEvent` | Payment processed | Paystack payment confirmed |
| `PaymentFailedEvent` | Payment failed | Payment rejected |

### Policies

```typescript
class PricingPolicy {
  // Determines pricing based on user tier, volume, promotions
  static evaluate(context: PricingContext): Result<PricingResult>
  static calculateVerificationPrice(tier, userTier): Result<PriceResult>
  static calculateVolumeDiscount(quantity, subtotal): PricingDiscount | null
  static validatePromoCode(code): { valid: boolean; discount?: number }
}
```

---

## 7. Banking Context

### Purpose and Responsibility

The Banking Context manages bank account verification and linking through Mono integration. It verifies account ownership and transaction history.

### Key Aggregates

#### BankAccount (Aggregate Root)

```typescript
class BankAccount extends AggregateRoot<BankAccountId> {
  - userId: UserId
  - bankCode: string
  - bankName: string
  - accountNumber: string
  - accountName: string
  - monoAccountId?: string
  - isVerified: boolean
  - isPrimary: boolean
  - lastSynced?: Date

  // Commands
  - linkWithMono(monoAccountId): Connect to Mono
  - verify(): Mark as verified
  - markAsPrimary(): Set as default account
  - unlink(): Disconnect from Mono
}
```

### Domain Events Published

| Event | Trigger | Description |
|-------|---------|-------------|
| `BankAccountAddedEvent` | Account linked | New account added |
| `BankAccountVerifiedEvent` | Verification passed | Account ownership confirmed |
| `BankAccountUnlinkedEvent` | Account removed | Account disconnected |
| `BankAccountTransactionSyncedEvent` | Transactions fetched | History updated |

---

## 8. Sponsorship Context

### Purpose and Responsibility

The Sponsorship Context manages sponsor-student relationships, funding commitments, and disbursement tracking.

### Key Aggregates

#### Sponsorship (Aggregate Root)

```typescript
class Sponsorship extends AggregateRoot<SponsorshipId> {
  - sponsorId: UserId
  - studentId: UserId
  - status: SponsorshipStatus
  - relationship: string
  - committedAmountCents: number
  - disbursedAmountCents: number
  - currency: string
  - terms?: SponsorshipTerms
  - disbursements: Disbursement[]

  // Commands
  - approve(): Sponsor approves relationship
  - reject(reason): Sponsor declines
  - recordDisbursement(amount, reference): Track payment
  - complete(): Mark sponsorship as fulfilled
  - terminate(reason): End sponsorship early
}
```

### Domain Events Published

| Event | Trigger | Description |
|-------|---------|-------------|
| `SponsorshipRequestedEvent` | Student requests sponsor | Request initiated |
| `SponsorshipApprovedEvent` | Sponsor approves | Relationship confirmed |
| `SponsorshipRejectedEvent` | Sponsor declines | Request denied |
| `DisbursementRecordedEvent` | Payment made | Funds transferred |
| `SponsorshipCompletedEvent` | All funds disbursed | Sponsorship fulfilled |
| `SponsorshipTerminatedEvent` | Early termination | Relationship ended |

---

## 9. Student Context

### Purpose and Responsibility

The Student Context manages student-specific functionality including academic profiles, verification progress, applications, and enrollment tracking.

### Key Aggregates

#### Student (Aggregate Root)

```typescript
class Student extends AggregateRoot<StudentId> {
  - userId: UserId  // StudentId = UserId
  - status: StudentStatus
  - targetUniversity?: string
  - targetProgram?: string
  - intakeYear?: number
  - academicLevel?: AcademicLevel
  - studyMode?: StudyMode
  - financialProfile: FinancialProfile
  - verificationProgress: VerificationProgress
  - applicationHistory: ApplicationHistoryEntry[]
  - documentIds: string[]
  - sponsorshipIds: string[]
  - currentEnrollmentId?: string

  // Commands
  - completeProfile(props): Set academic details
  - addDocument(documentId): Link document
  - addSponsor(sponsorshipId, sponsorUserId): Link sponsor
  - submitForVerification(step, documentIds): Start verification
  - completeVerificationStep(step): Progress verification
  - enroll(enrollmentId, universityId, programId): Begin enrollment
  - graduate(programCompleted): Complete studies
  - withdraw(reason, withdrawnBy): Leave program
}
```

### Value Objects

| Value Object | Description |
|--------------|-------------|
| `StudentId` | Same as UserId for students |
| `StudentStatus` | State machine (pending, profile_incomplete, documents_pending, verified, enrolled, active, graduated, withdrawn, suspended) |
| `AcademicLevel` | Current education level |
| `StudyMode` | Full-time, part-time, online |
| `FinancialProfile` | Funding requirements and sources |
| `VerificationProgress` | Step-by-step verification tracking |

### Domain Events Published

| Event | Trigger | Description |
|-------|---------|-------------|
| `StudentCreatedEvent` | Student registered | New student profile |
| `StudentProfileCompletedEvent` | Profile filled | Academic details set |
| `StudentDocumentAddedEvent` | Document linked | Document attached |
| `StudentSponsorAddedEvent` | Sponsor linked | Sponsorship connected |
| `StudentVerificationSubmittedEvent` | Verification started | Documents submitted |
| `StudentVerifiedEvent` | All verified | Fully verified student |
| `StudentEnrolledEvent` | Enrollment created | Study begins |
| `StudentGraduatedEvent` | Graduation | Program completed |
| `StudentWithdrawnEvent` | Withdrawal | Left program |
| `StudentStatusChangedEvent` | Any status change | State transition |

---

## 10. University Context

### Purpose and Responsibility

The University Context manages universities, programs, applications, and enrollments. It handles the academic institution side of the platform.

### Key Aggregates

#### Application (Aggregate Root)

```typescript
class Application extends AggregateRoot<ApplicationId> {
  - studentId: UserId
  - universityId: UniversityId
  - programId: ProgramId
  - status: ApplicationStatus
  - intake: Intake
  - submittedDocuments: string[]
  - notes: ApplicationNote[]
  - decision?: ApplicationDecision
  - decidedAt?: Date

  // Commands
  - submit(): Submit application
  - review(): Begin review
  - requestDocuments(documentTypes): Ask for more docs
  - accept(conditions?): Accept applicant
  - reject(reason): Decline applicant
  - waitlist(): Put on waitlist
  - withdraw(): Student withdraws
}
```

#### Enrollment (Aggregate Root)

```typescript
class Enrollment extends AggregateRoot<EnrollmentId> {
  - studentId: UserId
  - universityId: UniversityId
  - programId: ProgramId
  - applicationId: ApplicationId
  - intake: Intake
  - status: EnrollmentStatus
  - fundingVerifications: FundingVerification[]

  // Commands
  - activate(): Begin enrollment
  - recordFundingVerification(...): Track funds
  - complete(degreeAwarded?): Graduate
  - withdraw(reason): Leave program
  - defer(deferredTo): Postpone enrollment
  - suspend(reason): Temporarily pause
  - reinstate(): Resume from suspension
}
```

#### Program (Entity)

```typescript
class Program {
  - programId: ProgramId
  - universityId: UniversityId
  - name: string
  - type: ProgramType
  - duration: number
  - fundingRequirement: FundingRequirement
  - intakes: Intake[]
  - isAcceptingApplications: boolean
}
```

### Domain Events Published

| Event | Trigger | Description |
|-------|---------|-------------|
| `ApplicationSubmittedEvent` | Application.submit() | Application received |
| `ApplicationAcceptedEvent` | Application.accept() | Offer made |
| `ApplicationRejectedEvent` | Application.reject() | Application declined |
| `EnrollmentCreatedEvent` | Enrollment.create() | Enrollment started |
| `EnrollmentActivatedEvent` | Enrollment.activate() | Studies begin |
| `EnrollmentCompletedEvent` | Enrollment.complete() | Graduation |
| `EnrollmentWithdrawnEvent` | Enrollment.withdraw() | Student left |

---

## 11. Notification Context

### Purpose and Responsibility

The Notification Context manages multi-channel notifications (email, SMS, push, in-app) including templating, delivery tracking, and retry logic.

### Key Aggregates

#### Notification (Aggregate Root)

```typescript
class Notification extends AggregateRoot<NotificationId> {
  - userId: string
  - recipient: NotificationRecipient
  - channel: NotificationChannel (email | sms | push | in_app)
  - status: NotificationStatus
  - priority: NotificationPriority
  - templateId: TemplateId
  - variables: TemplateVariables
  - scheduledFor?: Date
  - attemptCount: number
  - lastError?: string
  - providerMessageId?: string
  - sentAt?: Date
  - deliveredAt?: Date
  - isRead: boolean

  // Commands
  - markQueued(): Add to send queue
  - markSent(providerMessageId?): Sent to provider
  - markDelivered(): Confirmed delivery
  - markFailed(reason): Record failure
  - scheduleRetry(): Plan retry with backoff
  - cancel(cancelledBy, reason?): Cancel delivery
  - markAsRead(): User read notification
}
```

### Value Objects

| Value Object | Description |
|--------------|-------------|
| `NotificationId` | Unique notification identifier |
| `NotificationChannel` | Delivery channel type |
| `NotificationStatus` | State machine for delivery |
| `NotificationPriority` | Priority with retry config |
| `TemplateId` | Notification template reference |
| `TemplateVariables` | Dynamic template data |
| `NotificationRecipient` | Recipient address/token |

### Domain Events Published

| Event | Trigger | Description |
|-------|---------|-------------|
| `NotificationCreatedEvent` | Notification.create() | Notification queued |
| `NotificationSentEvent` | Notification.markSent() | Sent to provider |
| `NotificationDeliveredEvent` | Notification.markDelivered() | Delivery confirmed |
| `NotificationFailedEvent` | Notification.markFailed() | Delivery failed |
| `NotificationRetryScheduledEvent` | Notification.scheduleRetry() | Retry planned |
| `NotificationCancelledEvent` | Notification.cancel() | Cancelled |
| `NotificationReadEvent` | Notification.markAsRead() | User read it |

---

## 12. Audit Context

### Purpose and Responsibility

The Audit Context provides immutable audit logging for compliance, security monitoring, and debugging. Logs are append-only and cannot be modified after creation.

### Key Aggregates

#### AuditLog (Aggregate Root - Immutable)

```typescript
class AuditLog extends AggregateRoot<AuditLogId> {
  // All properties are readonly - aggregate is immutable
  readonly action: AuditAction
  readonly severity: AuditSeverity
  readonly actor: ActorInfo
  readonly resourceType: ResourceType
  readonly resourceId: string
  readonly change: ResourceChange
  readonly metadata: Record<string, unknown>
  readonly occurredAt: Date
  readonly expiresAt: Date | null  // Retention based on severity

  // NO mutation methods - immutable by design
  // Only queries
  - getDisplaySummary(): Human-readable summary
  - matchesFilter(filter): Filter matching
}
```

### Value Objects

| Value Object | Description |
|--------------|-------------|
| `AuditLogId` | Unique audit entry identifier |
| `AuditAction` | Action performed (user.login, document.verified, etc.) |
| `AuditSeverity` | Log level (debug, info, warning, error, critical) |
| `ResourceType` | Type of resource affected |
| `ActorInfo` | Who performed action (user, system, impersonator) |
| `ResourceChange` | Before/after state diff |

### Domain Events Published

| Event | Trigger | Description |
|-------|---------|-------------|
| `AuditLogCreatedEvent` | AuditLog.create() | Log entry created |
| `CriticalAuditEventDetectedEvent` | Critical severity | Security alert |

### Domain Services

```typescript
class EventToAuditTranslator {
  // Automatically translates domain events to audit logs
  translateEvent(event: DomainEvent): AuditLogProps
}
```

---

## 13. Fraud Context

### Purpose and Responsibility

The Fraud Context provides cross-domain fraud detection by aggregating fraud signals from various sources (verification, payments, identity) and calculating overall risk scores.

### Key Aggregates

#### FraudDetection (Aggregate Root)

```typescript
class FraudDetection extends AggregateRoot<EntityId> {
  - context: FraudContext (verification | payment | identity | document | sponsorship | application)
  - resourceId: string
  - userId: string
  - signals: FraudSignal[]
  - fraudScore: FraudScore
  - riskLevel: RiskLevel
  - requiresReview: boolean
  - reviewedAt?: Date
  - reviewedBy?: string
  - reviewDecision?: 'cleared' | 'blocked'

  // Commands
  - addSignal(signal): Add fraud indicator
  - aggregateSignals(signals): Bulk add signals
  - markReviewed(reviewedBy, decision): Complete review
}
```

### Entities

#### FraudSignal (Entity)

```typescript
class FraudSignal {
  - signalType: FraudSignalType
  - severity: RiskLevel
  - description: string
  - confidence: number
  - source: string
  - metadata: Record<string, unknown>
}
```

### Value Objects

| Value Object | Description |
|--------------|-------------|
| `FraudScore` | Calculated fraud risk score |
| `FraudSignalType` | Type of fraud indicator |
| `RiskLevel` | Risk classification |

---

## 14. Shared Kernel

### Purpose and Responsibility

The Shared Kernel contains common building blocks used across all bounded contexts. It provides base classes, shared value objects, and cross-cutting utilities.

### Base Classes

```typescript
// Entity base class
abstract class Entity<TId> {
  protected readonly _id: TId
  get id(): TId
  equals(other: Entity<TId>): boolean
}

// Aggregate Root base class
abstract class AggregateRoot<TId> extends Entity<TId> {
  protected _version: number
  private _domainEvents: DomainEvent[]

  addDomainEvent(event: DomainEvent): void
  clearDomainEvents(): void
  get domainEvents(): readonly DomainEvent[]
  abstract get aggregateType(): string
}

// Domain Event base
interface DomainEvent {
  readonly eventId: string
  readonly eventType: string
  readonly aggregateId: string
  readonly aggregateType: string
  readonly version: number
  readonly occurredAt: Date
  readonly metadata?: Record<string, unknown>
}
```

### Shared Value Objects

| Value Object | Description | Used By |
|--------------|-------------|---------|
| `UserId` | User identifier | All contexts |
| `Email` | Validated email | User, Auth, Notification |
| `PhoneNumber` | Validated phone | User, Identity, Notification |
| `Money` | Amount + Currency | Payment, Sponsorship |
| `RiskLevel` | Risk classification | Verification, Fraud, Identity |
| `VerificationTier` | Verification level | Verification, Identity, Payment |
| `BVN` | Bank Verification Number | Identity, Banking |
| `NIN` | National ID Number | Identity |

### Result Pattern

```typescript
// Type-safe error handling
type Result<T, E extends DomainError> = OkResult<T> | ErrResult<E>

const Result = {
  ok<T>(value: T): OkResult<T>
  fail<E extends DomainError>(error: E): ErrResult<E>
  isOk(result): result is OkResult
  isErr(result): result is ErrResult
  map(result, fn): Result
  flatMap(result, fn): Result
  all(results): Result
  tryCatch(fn, onError): Result
  tryCatchAsync(fn, onError): Promise<Result>
}
```

### Specification Pattern

```typescript
interface ISpecification<T> {
  isSatisfiedBy(candidate: T): boolean
  and(other: ISpecification<T>): ISpecification<T>
  or(other: ISpecification<T>): ISpecification<T>
  not(): ISpecification<T>
}

abstract class CompositeSpecification<T> implements ISpecification<T> {
  abstract isSatisfiedBy(candidate: T): boolean
  and(other): ISpecification<T>
  or(other): ISpecification<T>
  not(): ISpecification<T>
}
```

---

## Context Relationships Summary

```mermaid
graph TB
    subgraph Core["Core Contexts"]
        User[User Context]
        Auth[Auth Context]
    end

    subgraph Verification["Verification Contexts"]
        Document[Document Context]
        Verification[Verification Context]
        Identity[Identity Context]
        Fraud[Fraud Context]
    end

    subgraph Financial["Financial Contexts"]
        Payment[Payment Context]
        Banking[Banking Context]
        Sponsorship[Sponsorship Context]
    end

    subgraph Education["Education Contexts"]
        Student[Student Context]
        University[University Context]
    end

    subgraph Supporting["Supporting Contexts"]
        Notification[Notification Context]
        Audit[Audit Context]
    end

    User --> Auth
    User --> Student
    User --> Payment

    Document --> Verification
    Verification --> Identity
    Verification --> Fraud

    Student --> Document
    Student --> Sponsorship
    Student --> University

    Payment --> Banking
    Sponsorship --> Payment

    Notification --> User
    Audit --> All
```

---

## File Structure

```
src/domain/
  user/
    aggregates/user.ts
    value-objects/
    events/user-events.ts
    repositories/user-repository.ts
    specifications/
    errors/
    index.ts

  document/
    aggregates/document.ts
    value-objects/
    events/document-events.ts
    repositories/document-repository.ts
    specifications/
    errors/
    index.ts

  verification/
    aggregates/verification.ts
    value-objects/
    events/verification-events.ts
    repositories/verification-repository.ts
    specifications/
    errors/
    index.ts

  ... (similar structure for all contexts)

  shared/
    entities/
    value-objects/
    types/
    errors/
    specifications/
    index.ts
```
