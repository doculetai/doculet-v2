# Remaining Phases - DDD & Clean Architecture Implementation Plan

> **Architecture**: Clean Architecture (CA) with Domain-Driven Design (DDD)  
> **Pattern**: Full CQRS with Mediator  
> **Date**: January 2026

---

## Architecture Principles

### Clean Architecture Layers

```
┌─────────────────────────────────────┐
│   Interface Layer (Presentation)    │  ← API Routes, Pages, Components
├─────────────────────────────────────┤
│   Application Layer (Use Cases)     │  ← Commands, Queries, DTOs
├─────────────────────────────────────┤
│   Domain Layer (Business Logic)     │  ← Aggregates, VOs, Events, Interfaces
├─────────────────────────────────────┤
│   Infrastructure Layer (External)   │  ← Repositories, Services, Clients
└─────────────────────────────────────┘
```

### Dependency Rule
- **Domain** ← No dependencies (pure business logic)
- **Application** ← Depends on Domain only
- **Infrastructure** ← Depends on Domain + Application
- **Interface** ← Depends on Application + Infrastructure

### DDD Tactical Patterns

1. **Aggregates**: Transaction boundaries, enforce invariants
2. **Value Objects**: Immutable, self-validating
3. **Domain Events**: Side effects, eventual consistency
4. **Repositories**: Persistence abstraction (interface in Domain)
5. **Domain Services**: Operations that don't belong to a single aggregate

---

## Phase 1: Payment & Credit Foundation (Remaining)

### Current Status
- ✅ Payment aggregate complete
- ✅ Payment API routes complete
- ✅ Payment frontend complete
- ⏳ Subscription aggregate (needs enhancement)
- ⏳ Credit domain (not started)

### Domain Layer

#### 1.1 Subscription Aggregate Enhancement

**File**: `src/domain/payment/aggregates/subscription.ts`

```typescript
// Current: Basic subscription exists
// Enhancement: Add subscription lifecycle management

export class Subscription extends AggregateRoot<SubscriptionId> {
  // State machine
  private status: SubscriptionStatus // pending | active | paused | cancelled | expired
  
  // Business rules
  - Can only activate if payment is successful
  - Can only pause if active
  - Auto-renewal based on billing cycle
  - Free verifications based on plan tier
  
  // Domain methods
  activate(paymentReference: PaymentReference): Result<void>
  renew(): Result<void>
  pause(reason: string): Result<void>
  resume(): Result<void>
  cancel(reason: string): Result<void>
  upgrade(newPlan: SubscriptionPlanType): Result<void>
  downgrade(newPlan: SubscriptionPlanType): Result<void>
  
  // Domain events
  - SubscriptionActivatedEvent
  - SubscriptionRenewedEvent
  - SubscriptionPausedEvent
  - SubscriptionCancelledEvent
  - SubscriptionUpgradedEvent
}
```

**Value Objects**:
- `SubscriptionId` (already exists)
- `SubscriptionPlanType` (already exists)
- `BillingCycleType` (already exists)
- `SubscriptionStatus` (enum: pending | active | paused | cancelled | expired)

**Repository Interface**: `src/domain/payment/repositories/subscription-repository.ts`
```typescript
export interface ISubscriptionRepository {
  findById(id: SubscriptionId): Promise<Result<Subscription | null, ApplicationError>>
  findByUserId(userId: UserId): Promise<Result<Subscription | null, ApplicationError>>
  save(subscription: Subscription): Promise<Result<void, ApplicationError>>
  update(subscription: Subscription): Promise<Result<void, ApplicationError>>
  findByStatus(status: SubscriptionStatus): Promise<Result<Subscription[], ApplicationError>>
}
```

#### 1.2 Credit Domain

**Aggregate**: `src/domain/payment/aggregates/credit.ts`

```typescript
export class Credit extends AggregateRoot<CreditId> {
  private userId: UserId
  private amount: CreditAmount
  private source: CreditSource // purchase | subscription | referral | bonus
  private status: CreditStatus // pending | active | expired | used
  private expiresAt?: Date
  
  // Business rules
  - Credits expire after 1 year if not used
  - Credits from subscription have different expiration
  - Cannot use expired credits
  - Credits are consumed in FIFO order
  
  // Domain methods
  consume(amount: CreditAmount, purpose: string): Result<CreditTransaction>
  expire(): Result<void>
  extend(additionalDays: number): Result<void>
  
  // Domain events
  - CreditPurchasedEvent
  - CreditConsumedEvent
  - CreditExpiredEvent
}
```

**Value Objects**:
- `CreditId` - `src/domain/payment/value-objects/credit-id.ts`
- `CreditAmount` (already exists)
- `CreditSource` - enum: purchase | subscription | referral | bonus
- `CreditStatus` - enum: pending | active | expired | used

**Aggregate**: `src/domain/payment/aggregates/credit-package.ts`

```typescript
export class CreditPackage extends AggregateRoot<CreditPackageId> {
  private name: string
  private planType: SubscriptionPlanType
  private credits: CreditAmount
  private price: Money
  private billingCycle: BillingCycleType
  private features: string[]
  private freeVerifications: number
  private isActive: boolean
  
  // Business rules
  - Package must have positive credits
  - Price must be positive
  - Free verifications cannot exceed credits
  
  // Domain methods
  activate(): Result<void>
  deactivate(): Result<void>
  updatePrice(newPrice: Money): Result<void>
}
```

**Repository Interface**: `src/domain/payment/repositories/credit-repository.ts`
```typescript
export interface ICreditRepository {
  findById(id: CreditId): Promise<Result<Credit | null, ApplicationError>>
  findByUserId(userId: UserId): Promise<Result<Credit[], ApplicationError>>
  findActiveByUserId(userId: UserId): Promise<Result<Credit[], ApplicationError>>
  save(credit: Credit): Promise<Result<void, ApplicationError>>
  update(credit: Credit): Promise<Result<void, ApplicationError>>
}
```

### Application Layer

**Commands**:
- `CreateSubscriptionCommand` - Initialize subscription
- `ActivateSubscriptionCommand` - Activate after payment
- `RenewSubscriptionCommand` - Auto-renewal
- `PauseSubscriptionCommand` - Pause subscription
- `CancelSubscriptionCommand` - Cancel subscription
- `UpgradeSubscriptionCommand` - Upgrade plan
- `PurchaseCreditsCommand` - Buy credit package
- `ConsumeCreditsCommand` - Use credits for verification

**Queries**:
- `GetSubscriptionQuery` - Get user's subscription
- `GetAvailablePlansQuery` - List credit packages (already exists)
- `GetUserCreditsQuery` - Get user's credit balance
- `GetCreditHistoryQuery` - Get credit transactions

**DTOs**: `src/application/payment/dto/`
- `SubscriptionDTO.ts`
- `CreditDTO.ts`
- `CreditPackageDTO.ts`
- `CreditTransactionDTO.ts`

### Infrastructure Layer

**Persistence**:
- `src/infrastructure/persistence/supabase/subscription-repository.ts`
- `src/infrastructure/persistence/supabase/credit-repository.ts`
- `src/infrastructure/persistence/mappers/subscription-mapper.ts`
- `src/infrastructure/persistence/mappers/credit-mapper.ts`

**External Services**:
- PayStack subscription API integration (already exists, needs enhancement)

### Interface Layer

**API Routes**:
- `POST /api/v2/subscriptions` - Create subscription
- `GET /api/v2/subscriptions` - Get user subscription
- `POST /api/v2/subscriptions/[id]/activate` - Activate
- `POST /api/v2/subscriptions/[id]/pause` - Pause
- `POST /api/v2/subscriptions/[id]/cancel` - Cancel
- `POST /api/v2/subscriptions/[id]/upgrade` - Upgrade
- `POST /api/v2/credits/purchase` - Purchase credits
- `GET /api/v2/credits/balance` - Get balance
- `GET /api/v2/credits/history` - Get history

**Frontend**:
- `/student/subscriptions` - Subscription management
- `/student/credits` - Credit purchase (already exists, needs enhancement)

---

## Phase 2: Banking Integration (Mono)

### Domain Layer

#### 2.1 BankAccount Aggregate

**File**: `src/domain/banking/aggregates/bank-account.ts`

```typescript
export class BankAccount extends AggregateRoot<BankAccountId> {
  private userId: UserId
  private accountNumber: AccountNumber
  private bankCode: BankCode
  private accountName: string
  private accountType: AccountType // savings | current | credit
  private connectionStatus: ConnectionStatus
  private monoAccountId: string // External reference
  private lastSyncedAt?: Date
  private balance?: Money
  private currency: Currency
  
  // Business rules
  - Account must be linked before use
  - Account can only be linked by owner
  - Account sync expires after 30 days
  - Cannot link duplicate accounts
  
  // Domain methods
  link(monoAccountId: string, accountData: BankAccountData): Result<void>
  unlink(reason: string): Result<void>
  sync(balance: Money, transactions: Transaction[]): Result<void>
  expireConnection(): Result<void>
  refreshConnection(): Result<void>
  
  // Domain events
  - BankAccountLinkedEvent
  - BankAccountUnlinkedEvent
  - BankAccountSyncedEvent
  - BankAccountExpiredEvent
}
```

**Value Objects**:
- `BankAccountId` - `src/domain/banking/value-objects/bank-account-id.ts`
- `AccountNumber` - `src/domain/banking/value-objects/account-number.ts`
  - Validation: 10 digits, no special characters
- `BankCode` - `src/domain/banking/value-objects/bank-code.ts`
  - Enum: Nigerian bank codes (Access, GTB, UBA, etc.)
- `AccountType` - enum: savings | current | credit
- `ConnectionStatus` - enum: pending | linked | expired | unlinked

**Repository Interface**: `src/domain/banking/repositories/bank-account-repository.ts`
```typescript
export interface IBankAccountRepository {
  findById(id: BankAccountId): Promise<Result<BankAccount | null, ApplicationError>>
  findByUserId(userId: UserId): Promise<Result<BankAccount[], ApplicationError>>
  findByMonoAccountId(monoAccountId: string): Promise<Result<BankAccount | null, ApplicationError>>
  save(account: BankAccount): Promise<Result<void, ApplicationError>>
  update(account: BankAccount): Promise<Result<void, ApplicationError>>
}
```

#### 2.2 BankTransaction Entity

**File**: `src/domain/banking/entities/bank-transaction.ts`

```typescript
export class BankTransaction extends Entity<BankTransactionId> {
  private bankAccountId: BankAccountId
  private amount: Money
  private type: TransactionType // debit | credit
  private description: string
  private category?: TransactionCategory
  private date: Date
  private balance: Money
  private reference: string
  
  // Business rules
  - Transaction must belong to an account
  - Amount must be positive
  - Date cannot be in future
}
```

**Value Objects**:
- `BankTransactionId`
- `TransactionCategory` - enum: transfer | salary | payment | withdrawal | deposit

### Application Layer

**Commands**:
- `LinkBankAccountCommand` - Exchange Mono auth code
- `UnlinkBankAccountCommand` - Remove account
- `SyncBankAccountCommand` - Refresh account data
- `GenerateBankStatementCommand` - Create statement PDF

**Queries**:
- `GetBankAccountsQuery` - List user's accounts
- `GetBankAccountQuery` - Get single account
- `GetBankTransactionsQuery` - List transactions
- `GetBankStatementQuery` - Get statement

**DTOs**: `src/application/banking/dto/`
- `BankAccountDTO.ts`
- `BankTransactionDTO.ts`
- `BankStatementDTO.ts`

### Infrastructure Layer

**External Service**: `src/infrastructure/services/mono/mono-client.ts`

```typescript
export class MonoClient {
  // Mono Connect
  getAuthUrl(redirectUrl: string): string
  exchangeCode(code: string): Promise<Result<MonoToken, MonoError>>
  
  // Accounts
  getAccounts(token: string): Promise<Result<MonoAccount[], MonoError>>
  getAccount(token: string, accountId: string): Promise<Result<MonoAccount, MonoError>>
  
  // Transactions
  getTransactions(token: string, accountId: string): Promise<Result<MonoTransaction[], MonoError>>
  
  // Webhooks
  verifyWebhook(payload: string, signature: string): Result<MonoWebhookEvent, MonoError>
}
```

**Adapter**: `src/infrastructure/services/mono/mono-adapter.ts`
- Adapts Mono API responses to domain value objects
- Handles errors and retries

**Persistence**:
- `src/infrastructure/persistence/supabase/bank-account-repository.ts`
- `src/infrastructure/persistence/mappers/bank-account-mapper.ts`

### Interface Layer

**API Routes**:
- `POST /api/v2/banking/link` - Link account (exchange code)
- `GET /api/v2/banking/accounts` - List accounts
- `GET /api/v2/banking/accounts/[id]` - Get account
- `DELETE /api/v2/banking/accounts/[id]` - Unlink account
- `POST /api/v2/banking/accounts/[id]/sync` - Sync account
- `GET /api/v2/banking/accounts/[id]/transactions` - Get transactions
- `POST /api/v2/banking/accounts/[id]/statement` - Generate statement
- `POST /api/webhooks/mono` - Mono webhook handler

**Frontend**:
- `/student/bank-accounts` - Account management (already exists)
- `/sponsor/bank-accounts` - Account management (already exists)

---

## Phase 3: Identity Verification (Dojah)

### Domain Layer

#### 3.1 IdentityVerification Aggregate

**File**: `src/domain/identity/aggregates/identity-verification.ts`

```typescript
// Note: IdentityVerification already exists, needs enhancement

export class IdentityVerification extends AggregateRoot<VerificationId> {
  private userId: UserId
  private type: VerificationType // bvn | nin | liveness | face_match
  private status: VerificationStatus
  private provider: IdentityProvider // dojah | manual
  private providerReference?: string
  private verificationData: VerificationData
  private result?: VerificationResult
  private failureReason?: string
  
  // Business rules
  - BVN and NIN can only be verified once per user
  - Liveness check required before face match
  - Verification expires after 90 days
  - Cannot verify if user is already verified
  
  // Domain methods
  initiate(type: VerificationType, data: VerificationData): Result<void>
  complete(result: VerificationResult, providerRef: string): Result<void>
  fail(reason: string): Result<void>
  expire(): Result<void>
  
  // Domain events
  - IdentityVerificationInitiatedEvent
  - IdentityVerificationCompletedEvent
  - IdentityVerificationFailedEvent
  - IdentityVerificationExpiredEvent
}
```

**Value Objects**:
- `VerificationId` (already exists)
- `VerificationType` (already exists) - enum: bvn | nin | liveness | face_match
- `VerificationStatus` (already exists)
- `IdentityProvider` - enum: dojah | manual
- `VerificationData` - `src/domain/identity/value-objects/verification-data.ts`
  - BVN: { bvn: string }
  - NIN: { nin: string }
  - Liveness: { videoUrl: string, timestamp: Date }
  - Face Match: { selfieUrl: string, documentUrl: string }
- `VerificationResult` - `src/domain/identity/value-objects/verification-result.ts`
  - { verified: boolean, confidence: number, details: Record<string, unknown> }

**Repository Interface**: `src/domain/identity/repositories/identity-verification-repository.ts`
```typescript
export interface IIdentityVerificationRepository {
  findById(id: VerificationId): Promise<Result<IdentityVerification | null, ApplicationError>>
  findByUserId(userId: UserId): Promise<Result<IdentityVerification[], ApplicationError>>
  findByTypeAndUserId(type: VerificationType, userId: UserId): Promise<Result<IdentityVerification | null, ApplicationError>>
  save(verification: IdentityVerification): Promise<Result<void, ApplicationError>>
  update(verification: IdentityVerification): Promise<Result<void, ApplicationError>>
}
```

### Application Layer

**Commands**:
- `VerifyBVNCommand` - Verify BVN via Dojah
- `VerifyNINCommand` - Verify NIN via Dojah
- `PerformLivenessCheckCommand` - Liveness verification
- `PerformFaceMatchCommand` - Face matching
- `ExpireVerificationCommand` - Expire old verifications

**Queries**:
- `GetIdentityVerificationQuery` - Get verification by ID
- `GetUserVerificationsQuery` - Get user's verifications
- `GetVerificationStatusQuery` - Get verification status

**DTOs**: `src/application/identity/dto/`
- `IdentityVerificationDTO.ts`
- `BVNVerificationDTO.ts`
- `NINVerificationDTO.ts`
- `LivenessCheckDTO.ts`
- `FaceMatchDTO.ts`

### Infrastructure Layer

**External Service**: `src/infrastructure/services/dojah/dojah-client.ts`

```typescript
export class DojahClient {
  // BVN Verification
  verifyBVN(bvn: string, firstName?: string, lastName?: string): Promise<Result<BVNResult, DojahError>>
  
  // NIN Verification
  verifyNIN(nin: string): Promise<Result<NINResult, DojahError>>
  
  // Liveness Check
  performLivenessCheck(videoUrl: string): Promise<Result<LivenessResult, DojahError>>
  
  // Face Match
  matchFaces(selfieUrl: string, documentUrl: string): Promise<Result<FaceMatchResult, DojahError>>
}
```

**Adapter**: `src/infrastructure/services/dojah/dojah-adapter.ts`
- Adapts Dojah responses to domain value objects
- Handles rate limiting and retries

**Persistence**:
- `src/infrastructure/persistence/supabase/identity-verification-repository.ts` (likely exists)
- `src/infrastructure/persistence/mappers/identity-verification-mapper.ts`

### Interface Layer

**API Routes**:
- `POST /api/v2/identity/verify-bvn` - Verify BVN
- `POST /api/v2/identity/verify-nin` - Verify NIN
- `POST /api/v2/identity/liveness` - Liveness check
- `POST /api/v2/identity/face-match` - Face matching
- `GET /api/v2/identity/verifications` - Get user verifications
- `GET /api/v2/identity/verifications/[id]` - Get verification

**Frontend**:
- `/student/kyc` - KYC wizard (already exists)
- `/sponsor/kyc` - Sponsor KYC (already exists)
- Components:
  - `SelfieCapture` - Camera component for liveness
  - `DocumentUpload` - Document upload with preview

---

## Phase 4: Auth Enhancements

### Domain Layer

#### 4.1 BackupCode Value Object

**File**: `src/domain/auth/value-objects/backup-code.ts`

```typescript
export class BackupCode extends ValueObject<string> {
  private static readonly CODE_LENGTH = 8
  private static readonly CODE_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  
  static generate(): BackupCode {
    // Generate 8-character alphanumeric code
  }
  
  static create(code: string): Result<BackupCode, ValidationError> {
    // Validate format
  }
  
  equals(other: BackupCode): boolean {
    return this.value === other.value
  }
}
```

#### 4.2 TrustedDevice Entity

**File**: `src/domain/auth/entities/trusted-device.ts`

```typescript
export class TrustedDevice extends Entity<DeviceId> {
  private userId: UserId
  private deviceName: string
  private deviceType: DeviceType // desktop | mobile | tablet
  private fingerprint: DeviceFingerprint
  private trustedAt: Date
  private lastUsedAt: Date
  private ipAddress?: string
  private location?: string
  
  // Business rules
  - Device must be verified before trust
  - Trust expires after 90 days of inactivity
  - Maximum 10 trusted devices per user
  
  // Domain methods
  trust(): Result<void>
  revoke(reason: string): Result<void>
  updateLastUsed(): Result<void>
  isExpired(): boolean
}
```

**Value Objects**:
- `DeviceId` - `src/domain/auth/value-objects/device-id.ts`
- `DeviceType` - enum: desktop | mobile | tablet
- `DeviceFingerprint` - `src/domain/auth/value-objects/device-fingerprint.ts`
  - Hash of device characteristics (browser, OS, screen, etc.)

#### 4.3 AuthSession Aggregate Enhancement

**File**: `src/domain/auth/aggregates/auth-session.ts` (enhance existing)

```typescript
// Add 2FA support
export class AuthSession extends AggregateRoot<SessionId> {
  // ... existing properties
  
  private twoFactorEnabled: boolean
  private twoFactorVerified: boolean
  private backupCodes: BackupCode[]
  private trustedDeviceId?: DeviceId
  
  // Domain methods
  enable2FA(secret: TOTPSecret): Result<void>
  verify2FA(code: string): Result<void>
  verifyBackupCode(code: BackupCode): Result<void>
  generateBackupCodes(): Result<BackupCode[]>
  trustDevice(device: TrustedDevice): Result<void>
  
  // Domain events
  - TwoFactorEnabledEvent
  - TwoFactorVerifiedEvent
  - BackupCodeUsedEvent
  - DeviceTrustedEvent
}
```

**Repository Interface**: `src/domain/auth/repositories/trusted-device-repository.ts`
```typescript
export interface ITrustedDeviceRepository {
  findById(id: DeviceId): Promise<Result<TrustedDevice | null, ApplicationError>>
  findByUserId(userId: UserId): Promise<Result<TrustedDevice[], ApplicationError>>
  findByFingerprint(fingerprint: DeviceFingerprint): Promise<Result<TrustedDevice | null, ApplicationError>>
  save(device: TrustedDevice): Promise<Result<void, ApplicationError>>
  delete(id: DeviceId): Promise<Result<void, ApplicationError>>
}
```

### Application Layer

**Commands**:
- `Setup2FACommand` - Enable 2FA
- `Verify2FACodeCommand` - Verify TOTP code
- `Disable2FACommand` - Disable 2FA
- `GenerateBackupCodesCommand` - Generate new backup codes
- `VerifyBackupCodeCommand` - Use backup code
- `TrustDeviceCommand` - Trust current device
- `RevokeDeviceCommand` - Remove trusted device

**Queries**:
- `Get2FAStatusQuery` - Get 2FA setup status
- `GetBackupCodesQuery` - Get backup codes (masked)
- `GetTrustedDevicesQuery` - List trusted devices
- `GetActiveSessionsQuery` - List active sessions

**DTOs**: `src/application/auth/dto/`
- `TwoFactorStatusDTO.ts`
- `BackupCodeDTO.ts`
- `TrustedDeviceDTO.ts`
- `SessionDTO.ts`

### Infrastructure Layer

**Services**:
- `src/infrastructure/services/auth/totp-service.ts` (enhance existing)
  - Add backup code generation
- `src/infrastructure/services/auth/device-fingerprint-service.ts`
  - Generate device fingerprint from request headers

**Persistence**:
- `src/infrastructure/persistence/supabase/trusted-device-repository.ts`
- `src/infrastructure/persistence/mappers/trusted-device-mapper.ts`

### Interface Layer

**API Routes**:
- `POST /api/v2/auth/2fa/setup` - Setup 2FA
- `POST /api/v2/auth/2fa/verify` - Verify TOTP code
- `POST /api/v2/auth/2fa/disable` - Disable 2FA
- `GET /api/v2/auth/2fa/backup-codes` - Get backup codes
- `POST /api/v2/auth/2fa/backup-codes/generate` - Generate new codes
- `POST /api/v2/auth/2fa/backup-codes/verify` - Verify backup code
- `GET /api/v2/auth/sessions` - List sessions
- `DELETE /api/v2/auth/sessions/[id]` - Revoke session
- `GET /api/v2/auth/devices` - List trusted devices
- `POST /api/v2/auth/devices/trust` - Trust device
- `DELETE /api/v2/auth/devices/[id]` - Revoke device

**Frontend**:
- `/student/settings/security` - 2FA setup (enhance existing)
- Components:
  - `TwoFactorSetup` - QR code display, code verification
  - `BackupCodesDisplay` - Show and regenerate codes
  - `TrustedDevicesList` - Manage devices
  - `ActiveSessionsList` - Manage sessions

---

## Phase 5: Fraud Detection

### Domain Layer

#### 5.1 FraudSignal Aggregate

**File**: `src/domain/fraud/aggregates/fraud-signal.ts`

```typescript
export class FraudSignal extends AggregateRoot<FraudSignalId> {
  private userId: UserId
  private signalType: FraudSignalType
  private severity: FraudSeverity // low | medium | high | critical
  private score: FraudScore
  private riskLevel: RiskLevel
  private description: string
  private metadata: Record<string, unknown>
  private status: FraudSignalStatus // pending | reviewed | dismissed | confirmed
  private reviewedBy?: UserId
  private reviewedAt?: Date
  private reviewNotes?: string
  
  // Business rules
  - Signal must have valid score (0-100)
  - Cannot review own signals
  - Critical signals require immediate review
  - Signals expire after 30 days if not reviewed
  
  // Domain methods
  review(reviewerId: UserId, notes: string, action: ReviewAction): Result<void>
  dismiss(reviewerId: UserId, reason: string): Result<void>
  confirm(reviewerId: UserId, action: string): Result<void>
  escalate(): Result<void>
  expire(): Result<void>
  
  // Domain events
  - FraudSignalCreatedEvent
  - FraudSignalReviewedEvent
  - FraudSignalDismissedEvent
  - FraudSignalConfirmedEvent
  - FraudSignalEscalatedEvent
}
```

**Value Objects**:
- `FraudSignalId` - `src/domain/fraud/value-objects/fraud-signal-id.ts`
- `FraudSignalType` - enum: document_mismatch | velocity | behavioral | network | ai_detection
- `FraudSeverity` - enum: low | medium | high | critical
- `FraudScore` - `src/domain/fraud/value-objects/fraud-score.ts`
  - Value: 0-100
  - Validation: Must be between 0 and 100
- `RiskLevel` - enum: low | medium | high | critical
- `FraudSignalStatus` - enum: pending | reviewed | dismissed | confirmed
- `ReviewAction` - enum: approve | reject | suspend | ban

**Repository Interface**: `src/domain/fraud/repositories/fraud-signal-repository.ts`
```typescript
export interface IFraudSignalRepository {
  findById(id: FraudSignalId): Promise<Result<FraudSignal | null, ApplicationError>>
  findByUserId(userId: UserId): Promise<Result<FraudSignal[], ApplicationError>>
  findByStatus(status: FraudSignalStatus): Promise<Result<FraudSignal[], ApplicationError>>
  findBySeverity(severity: FraudSeverity): Promise<Result<FraudSignal[], ApplicationError>>
  save(signal: FraudSignal): Promise<Result<void, ApplicationError>>
  update(signal: FraudSignal): Promise<Result<void, ApplicationError>>
  findPendingSignals(limit: number): Promise<Result<FraudSignal[], ApplicationError>>
}
```

#### 5.2 FraudDetectionService (Domain Service)

**File**: `src/domain/fraud/services/fraud-detection-service.ts`

```typescript
// Domain service - coordinates multiple aggregates
export interface IFraudDetectionService {
  analyzeDocument(document: Document, user: User): Promise<Result<FraudScore, ApplicationError>>
  analyzeBehavior(userId: UserId, action: UserAction): Promise<Result<FraudScore, ApplicationError>>
  analyzeNetwork(userId: UserId): Promise<Result<FraudScore, ApplicationError>>
  calculateCompositeScore(scores: FraudScore[]): FraudScore
}
```

### Application Layer

**Commands**:
- `CreateFraudSignalCommand` - Create signal (from detection)
- `ReviewFraudSignalCommand` - Review signal
- `DismissFraudSignalCommand` - Dismiss false positive
- `ConfirmFraudSignalCommand` - Confirm fraud
- `RunFraudDetectionCommand` - Trigger detection analysis

**Queries**:
- `GetFraudSignalQuery` - Get signal by ID
- `GetFraudQueueQuery` - Get pending signals
- `GetFraudStatisticsQuery` - Get fraud stats
- `GetUserFraudSignalsQuery` - Get user's signals

**DTOs**: `src/application/fraud/dto/`
- `FraudSignalDTO.ts`
- `FraudStatisticsDTO.ts`
- `FraudQueueDTO.ts`

### Infrastructure Layer

**AI Service**: `src/infrastructure/services/ai/fraud-detector.ts`

```typescript
export class FraudDetector {
  // Uses Claude AI to analyze documents
  analyzeDocument(document: DocumentData): Promise<Result<FraudScore, ApplicationError>>
  
  // Behavioral analysis
  analyzeBehavior(userActions: UserAction[]): Promise<Result<FraudScore, ApplicationError>>
  
  // Network analysis (cross-user patterns)
  analyzeNetwork(userId: string, relatedUsers: string[]): Promise<Result<FraudScore, ApplicationError>>
}
```

**Persistence**:
- `src/infrastructure/persistence/supabase/fraud-signal-repository.ts`
- `src/infrastructure/persistence/mappers/fraud-signal-mapper.ts`

### Interface Layer

**API Routes**:
- `GET /api/v2/admin/fraud/queue` - Get pending signals (already exists)
- `GET /api/v2/admin/fraud/signals/[id]` - Get signal
- `POST /api/v2/admin/fraud/signals/[id]/review` - Review signal
- `POST /api/v2/admin/fraud/signals/[id]/dismiss` - Dismiss signal
- `POST /api/v2/admin/fraud/signals/[id]/confirm` - Confirm fraud
- `GET /api/v2/admin/fraud/statistics` - Get statistics

**Frontend**:
- `/admin/fraud` - Fraud queue (already exists, needs enhancement)
- Components:
  - `FraudSignalCard` - Display signal details
  - `FraudReviewModal` - Review interface
  - `FraudAnalytics` - Statistics dashboard

---

## Phase 6: Email System

### Domain Layer

#### 6.1 EmailTemplate Entity

**File**: `src/domain/notification/entities/email-template.ts`

```typescript
export class EmailTemplate extends Entity<EmailTemplateId> {
  private name: string
  private category: EmailCategory
  private subject: string
  private body: string // React Email component path
  private variables: string[] // Available template variables
  private isActive: boolean
  private version: number
  
  // Business rules
  - Template must have valid subject
  - Body must be valid React component
  - Variables must be defined in template
  
  // Domain methods
  render(variables: Record<string, unknown>): Result<string, ApplicationError>
  updateVersion(): Result<void>
  activate(): Result<void>
  deactivate(): Result<void>
}
```

**Value Objects**:
- `EmailTemplateId` - `src/domain/notification/value-objects/email-template-id.ts`
- `EmailCategory` - enum: payment | sharing | security | admin | marketing

### Application Layer

**Commands**:
- `CreateEmailTemplateCommand` - Create template
- `UpdateEmailTemplateCommand` - Update template
- `PreviewEmailTemplateCommand` - Preview with sample data
- `SendTestEmailCommand` - Send test email
- `SendEmailCommand` - Send email using template

**Queries**:
- `GetEmailTemplatesQuery` - List templates
- `GetEmailTemplateQuery` - Get template
- `GetEmailAnalyticsQuery` - Get email statistics

**DTOs**: `src/application/notification/dto/`
- `EmailTemplateDTO.ts`
- `EmailAnalyticsDTO.ts`

### Infrastructure Layer

**Email Service**: `src/infrastructure/services/email/email-service.ts` (enhance existing)

```typescript
export class EmailService {
  // Render React Email template
  renderTemplate(template: EmailTemplate, variables: Record<string, unknown>): Promise<Result<string, ApplicationError>>
  
  // Send email via Resend
  sendEmail(to: string, subject: string, html: string): Promise<Result<void, ApplicationError>>
  
  // Track email events
  trackEmailSent(emailId: string, templateId: EmailTemplateId): Promise<Result<void, ApplicationError>>
  trackEmailOpened(emailId: string): Promise<Result<void, ApplicationError>>
  trackEmailClicked(emailId: string, url: string): Promise<Result<void, ApplicationError>>
}
```

**Template Renderer**: `src/infrastructure/services/email/template-renderer.ts`
- Uses React Email to render templates
- Handles variable substitution

**Persistence**:
- `src/infrastructure/persistence/supabase/email-template-repository.ts`
- `src/infrastructure/persistence/mappers/email-template-mapper.ts`

### Interface Layer

**API Routes**:
- `GET /api/v2/admin/emails/templates` - List templates
- `POST /api/v2/admin/emails/templates` - Create template
- `GET /api/v2/admin/emails/templates/[id]` - Get template
- `PUT /api/v2/admin/emails/templates/[id]` - Update template
- `POST /api/v2/admin/emails/templates/[id]/preview` - Preview
- `POST /api/v2/admin/emails/templates/[id]/test` - Send test
- `GET /api/v2/admin/emails/analytics` - Get analytics

**Frontend**:
- `/admin/emails` - Template management (already exists)
- Components:
  - `EmailTemplateEditor` - Template editor
  - `EmailPreview` - Preview component
  - `EmailAnalytics` - Analytics dashboard

---

## Database Migrations

### Phase 1: Subscriptions & Credits

```sql
-- Subscriptions table
CREATE TABLE IF NOT EXISTS doculet_v2.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  plan_type TEXT NOT NULL CHECK (plan_type IN ('basic', 'pro', 'enterprise')),
  billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('monthly', 'quarterly', 'yearly')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'paused', 'cancelled', 'expired')),
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,
  cancel_at_period_end BOOLEAN DEFAULT false,
  payment_reference TEXT REFERENCES doculet_v2.payment_transactions(reference),
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Credits table
CREATE TABLE IF NOT EXISTS doculet_v2.credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  source TEXT NOT NULL CHECK (source IN ('purchase', 'subscription', 'referral', 'bonus')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'active', 'expired', 'used')),
  expires_at TIMESTAMPTZ,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Credit transactions table
CREATE TABLE IF NOT EXISTS doculet_v2.credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_id UUID NOT NULL REFERENCES doculet_v2.credits(id) ON DELETE CASCADE,
  amount_kobo BIGINT NOT NULL,
  purpose TEXT NOT NULL,
  verification_id UUID REFERENCES doculet_v2.verifications(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Phase 2: Banking

```sql
-- Bank accounts table (likely exists, verify)
CREATE TABLE IF NOT EXISTS doculet_v2.bank_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  account_number TEXT NOT NULL,
  bank_code TEXT NOT NULL,
  account_name TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN ('savings', 'current', 'credit')),
  connection_status TEXT NOT NULL DEFAULT 'pending' CHECK (connection_status IN ('pending', 'linked', 'expired', 'unlinked')),
  mono_account_id TEXT UNIQUE,
  last_synced_at TIMESTAMPTZ,
  balance_kobo BIGINT,
  currency TEXT DEFAULT 'NGN',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Bank transactions table
CREATE TABLE IF NOT EXISTS doculet_v2.bank_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_account_id UUID NOT NULL REFERENCES doculet_v2.bank_accounts(id) ON DELETE CASCADE,
  amount_kobo BIGINT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('debit', 'credit')),
  description TEXT NOT NULL,
  category TEXT CHECK (category IN ('transfer', 'salary', 'payment', 'withdrawal', 'deposit')),
  transaction_date TIMESTAMPTZ NOT NULL,
  balance_kobo BIGINT NOT NULL,
  reference TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Phase 4: Auth Enhancements

```sql
-- Trusted devices table
CREATE TABLE IF NOT EXISTS doculet_v2.trusted_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  device_name TEXT NOT NULL,
  device_type TEXT NOT NULL CHECK (device_type IN ('desktop', 'mobile', 'tablet')),
  fingerprint TEXT NOT NULL UNIQUE,
  trusted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip_address TEXT,
  location TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Backup codes table
CREATE TABLE IF NOT EXISTS doculet_v2.backup_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL, -- Hashed backup code
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Update profiles table
ALTER TABLE doculet_v2.profiles
  ADD COLUMN IF NOT EXISTS two_factor_enabled BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS totp_secret TEXT,
  ADD COLUMN IF NOT EXISTS backup_codes_generated_at TIMESTAMPTZ;
```

### Phase 5: Fraud Detection

```sql
-- Fraud signals table
CREATE TABLE IF NOT EXISTS doculet_v2.fraud_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  signal_type TEXT NOT NULL CHECK (signal_type IN ('document_mismatch', 'velocity', 'behavioral', 'network', 'ai_detection')),
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
  risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  description TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'dismissed', 'confirmed')),
  reviewed_by UUID REFERENCES doculet_v2.profiles(id),
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Update verifications table
ALTER TABLE doculet_v2.verifications
  ADD COLUMN IF NOT EXISTS fraud_score INTEGER,
  ADD COLUMN IF NOT EXISTS risk_level TEXT CHECK (risk_level IN ('low', 'medium', 'high', 'critical'));
```

### Phase 6: Email System

```sql
-- Email templates table
CREATE TABLE IF NOT EXISTS doculet_v2.email_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK (category IN ('payment', 'sharing', 'security', 'admin', 'marketing')),
  subject TEXT NOT NULL,
  body TEXT NOT NULL, -- React Email component path
  variables TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Email analytics table
CREATE TABLE IF NOT EXISTS doculet_v2.email_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email_id TEXT NOT NULL, -- Resend email ID
  template_id UUID REFERENCES doculet_v2.email_templates(id),
  recipient TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  opened_at TIMESTAMPTZ,
  clicked_at TIMESTAMPTZ,
  clicked_url TEXT,
  bounced BOOLEAN DEFAULT false,
  complaint BOOLEAN DEFAULT false
);
```

---

## Implementation Order & Dependencies

### Sprint 1: Complete Phase 1 (Subscriptions & Credits)
**Duration**: 1 week

1. **Domain Layer** (Days 1-2)
   - Enhance Subscription aggregate
   - Create Credit aggregate
   - Create CreditPackage aggregate
   - Define value objects
   - Define repository interfaces

2. **Application Layer** (Days 3-4)
   - Commands: Create, Activate, Renew, Pause, Cancel, Upgrade
   - Queries: Get subscription, Get credits, Get packages
   - DTOs

3. **Infrastructure Layer** (Day 5)
   - Repository implementations
   - Mappers
   - PayStack subscription API integration

4. **Interface Layer** (Days 6-7)
   - API routes
   - Frontend pages

### Sprint 2: Phase 2 (Banking Integration)
**Duration**: 1 week

1. **Domain Layer** (Days 1-2)
   - BankAccount aggregate
   - BankTransaction entity
   - Value objects

2. **Infrastructure Layer** (Days 3-4)
   - Mono client
   - Mono adapter
   - Repository implementations

3. **Application & Interface** (Days 5-7)
   - Commands/Queries
   - API routes
   - Frontend integration

### Sprint 3: Phase 3 (Identity Verification)
**Duration**: 1 week

1. **Domain Layer** (Days 1-2)
   - Enhance IdentityVerification aggregate
   - Value objects

2. **Infrastructure Layer** (Days 3-4)
   - Dojah client
   - Dojah adapter

3. **Application & Interface** (Days 5-7)
   - Commands/Queries
   - API routes
   - Frontend components

### Sprint 4: Phase 4 (Auth Enhancements)
**Duration**: 1 week

1. **Domain Layer** (Days 1-2)
   - BackupCode value object
   - TrustedDevice entity
   - Enhance AuthSession aggregate

2. **Infrastructure Layer** (Days 3-4)
   - TOTP service enhancement
   - Device fingerprint service
   - Repository implementations

3. **Application & Interface** (Days 5-7)
   - Commands/Queries
   - API routes
   - Frontend components

### Sprint 5: Phase 5 (Fraud Detection)
**Duration**: 1 week

1. **Domain Layer** (Days 1-2)
   - FraudSignal aggregate
   - FraudDetectionService (domain service)
   - Value objects

2. **Infrastructure Layer** (Days 3-4)
   - AI fraud detector
   - Repository implementations

3. **Application & Interface** (Days 5-7)
   - Commands/Queries
   - API routes
   - Frontend enhancements

### Sprint 6: Phase 6 (Email System)
**Duration**: 1 week

1. **Domain Layer** (Days 1-2)
   - EmailTemplate entity
   - Value objects

2. **Infrastructure Layer** (Days 3-4)
   - Email service enhancement
   - Template renderer
   - Repository implementations

3. **Application & Interface** (Days 5-7)
   - Commands/Queries
   - API routes
   - Frontend enhancements

---

## Success Criteria

### Domain Layer
- ✅ All aggregates enforce business rules
- ✅ All value objects are immutable and self-validating
- ✅ All domain events are properly defined
- ✅ Repository interfaces in domain layer only
- ✅ No infrastructure dependencies in domain

### Application Layer
- ✅ All commands/queries use Result pattern
- ✅ All handlers validate input
- ✅ DTOs properly map domain to interface
- ✅ CQRS pattern maintained

### Infrastructure Layer
- ✅ All repositories implement domain interfaces
- ✅ External services properly abstracted
- ✅ Error handling and retries implemented
- ✅ Mappers convert between domain and persistence

### Interface Layer
- ✅ API routes use application layer
- ✅ Frontend uses React Query hooks
- ✅ Proper error handling and loading states
- ✅ Type safety from database to UI

---

## Testing Strategy

### Domain Layer Tests
- Aggregate business rule tests
- Value object validation tests
- Domain event tests
- Repository interface contract tests

### Application Layer Tests
- Command handler tests
- Query handler tests
- DTO mapping tests
- Error handling tests

### Infrastructure Layer Tests
- Repository implementation tests
- External service adapter tests
- Mapper tests
- Integration tests

### Interface Layer Tests
- API route tests
- React Query hook tests
- Component tests
- E2E user journey tests

---

**Last Updated**: January 2026  
**Next Review**: After Sprint 1 completion

