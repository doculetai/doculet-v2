# DDD Patterns Implementation

This document describes the Domain-Driven Design patterns implemented in the Doculet architecture, with concrete examples from the codebase.

---

## Table of Contents

1. [Specification Pattern](#1-specification-pattern)
2. [Policy Objects](#2-policy-objects)
3. [Saga Pattern](#3-saga-pattern)
4. [Event Publishing](#4-event-publishing)
5. [Repository Pattern](#5-repository-pattern)
6. [Anti-Corruption Layer](#6-anti-corruption-layer)
7. [Value Objects](#7-value-objects)
8. [Aggregate Root](#8-aggregate-root)
9. [Domain Services](#9-domain-services)
10. [Result Pattern](#10-result-pattern)

---

## 1. Specification Pattern

### Purpose

The Specification pattern encapsulates business rules into reusable, composable, and testable units. It keeps complex query logic in the domain layer rather than scattered across repositories and services.

### Implementation

Location: `src/domain/shared/specifications/specification.ts`

```typescript
/**
 * Base interface for all specifications
 */
export interface ISpecification<T> {
  isSatisfiedBy(candidate: T): boolean
  and(other: ISpecification<T>): ISpecification<T>
  or(other: ISpecification<T>): ISpecification<T>
  not(): ISpecification<T>
}

/**
 * Abstract base class with composition support
 */
export abstract class CompositeSpecification<T> implements ISpecification<T> {
  abstract isSatisfiedBy(candidate: T): boolean

  and(other: ISpecification<T>): ISpecification<T> {
    return new AndSpecification(this, other)
  }

  or(other: ISpecification<T>): ISpecification<T> {
    return new OrSpecification(this, other)
  }

  not(): ISpecification<T> {
    return new NotSpecification(this)
  }
}

// Combinators
class AndSpecification<T> extends CompositeSpecification<T> {
  constructor(
    private readonly left: ISpecification<T>,
    private readonly right: ISpecification<T>
  ) {
    super()
  }

  isSatisfiedBy(candidate: T): boolean {
    return this.left.isSatisfiedBy(candidate) && this.right.isSatisfiedBy(candidate)
  }
}

class OrSpecification<T> extends CompositeSpecification<T> {
  constructor(
    private readonly left: ISpecification<T>,
    private readonly right: ISpecification<T>
  ) {
    super()
  }

  isSatisfiedBy(candidate: T): boolean {
    return this.left.isSatisfiedBy(candidate) || this.right.isSatisfiedBy(candidate)
  }
}

class NotSpecification<T> extends CompositeSpecification<T> {
  constructor(private readonly spec: ISpecification<T>) {
    super()
  }

  isSatisfiedBy(candidate: T): boolean {
    return !this.spec.isSatisfiedBy(candidate)
  }
}
```

### Examples

#### User Eligible for Premium

Location: `src/domain/user/specifications/user-eligible-for-premium.spec.ts`

```typescript
interface PremiumEligibilityConfig {
  requireIdentityVerification: boolean
  requireEmailVerification: boolean
  requireCompleteProfile: boolean
  requirePhoneVerification: boolean
  minAccountAgeDays: number
  allowedRoles?: ('student' | 'sponsor' | 'university' | 'admin')[]
}

export class UserEligibleForPremiumSpec extends CompositeSpecification<User> {
  private readonly config: PremiumEligibilityConfig

  constructor(config: Partial<PremiumEligibilityConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  isSatisfiedBy(candidate: User): boolean {
    // Must be active
    if (!candidate.isActive) {
      return false
    }

    // Check role restrictions
    if (this.config.allowedRoles?.length > 0) {
      if (!this.config.allowedRoles.includes(candidate.role.value)) {
        return false
      }
    }

    // Check email verification
    if (this.config.requireEmailVerification && !candidate.onboarding.emailVerified) {
      return false
    }

    // Check identity verification
    if (this.config.requireIdentityVerification && !candidate.onboarding.identityVerified) {
      return false
    }

    // Check profile completion
    if (this.config.requireCompleteProfile && !candidate.onboarding.profileCompleted) {
      return false
    }

    // Check account age
    if (this.config.minAccountAgeDays > 0) {
      const accountAgeMs = Date.now() - candidate.createdAt.getTime()
      const accountAgeDays = accountAgeMs / (1000 * 60 * 60 * 24)
      if (accountAgeDays < this.config.minAccountAgeDays) {
        return false
      }
    }

    return true
  }
}
```

#### Verification High Risk

Location: `src/domain/verification/specifications/verification-high-risk.spec.ts`

```typescript
export class VerificationHighRiskSpec extends CompositeSpecification<Verification> {
  isSatisfiedBy(candidate: Verification): boolean {
    return (
      candidate.riskLevel.isHigh() ||
      candidate.riskLevel.isCritical() ||
      candidate.fraudSignals.length >= 3 ||
      (candidate.trustScore && candidate.trustScore.value < 40)
    )
  }
}
```

#### Document Expiring Soon

Location: `src/domain/document/specifications/document-expiring-soon.spec.ts`

```typescript
export class DocumentExpiringSoonSpec extends CompositeSpecification<Document> {
  constructor(private readonly daysThreshold: number = 30) {
    super()
  }

  isSatisfiedBy(candidate: Document): boolean {
    if (!candidate.expiresAt) {
      return false
    }

    const now = new Date()
    const daysUntilExpiry = (candidate.expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    return daysUntilExpiry > 0 && daysUntilExpiry <= this.daysThreshold
  }
}
```

### Composing Specifications

```typescript
// Find users who need attention
const needsAttention = new UserRequiresIdentityVerificationSpec()
  .and(new UserActiveWithinDaysSpec(30))
  .and(new UserEligibleForPremiumSpec().not())

// Filter users
const usersNeedingAttention = users.filter(user => needsAttention.isSatisfiedBy(user))

// Find high-risk verifications pending review
const highRiskPending = new VerificationHighRiskSpec()
  .and(new VerificationPendingSpec())

// Count matching items
const countHighRisk = verifications.filter(v => highRiskPending.isSatisfiedBy(v)).length
```

### Helper Functions

```typescript
// Filter collection by spec
export function filterBySpec<T>(items: T[], spec: ISpecification<T>): T[] {
  return items.filter((item) => spec.isSatisfiedBy(item))
}

// Find first matching item
export function findBySpec<T>(items: T[], spec: ISpecification<T>): T | undefined {
  return items.find((item) => spec.isSatisfiedBy(item))
}

// Check if any item matches
export function someBySpec<T>(items: T[], spec: ISpecification<T>): boolean {
  return items.some((item) => spec.isSatisfiedBy(item))
}

// Count matching items
export function countBySpec<T>(items: T[], spec: ISpecification<T>): number {
  return items.filter((item) => spec.isSatisfiedBy(item)).length
}
```

---

## 2. Policy Objects

### Purpose

Policy Objects encapsulate complex business rules that determine outcomes based on multiple factors. They are particularly useful for pricing, eligibility, and limit calculations.

### Example: Pricing Policy

Location: `src/domain/payment/policies/pricing-policy.ts`

```typescript
interface PricingContext {
  userSubscriptionTier: SubscriptionTier
  creditQuantity: number
  verificationTier?: VerificationTierType
  lifetimePurchasedCredits: number
  promoCode?: string
  isFirstPurchase: boolean
  currentDate?: Date
  organizationType?: 'individual' | 'startup' | 'sme' | 'enterprise'
  isAnnualCommitment: boolean
  referralCode?: string
}

interface PricingResult {
  basePricePerCreditKobo: number
  finalPricePerCreditKobo: number
  totalPriceKobo: number
  savingsKobo: number
  discountPercent: number
  appliedDiscounts: PricingDiscount[]
  reason: string
  upsellSuggestion?: UpsellSuggestion
  breakdown: PriceBreakdown
  isCustomPricing: boolean
}

export class PricingPolicy {
  /**
   * Evaluate pricing for given context
   */
  static evaluate(context: PricingContext): Result<PricingResult, ValidationError> {
    const appliedDiscounts: PricingDiscount[] = []
    const basePricePerCreditKobo = CREDIT_BASE_PRICE_KOBO
    let subtotalKobo = basePricePerCreditKobo * context.creditQuantity

    // Apply volume discount
    const volumeDiscount = this.calculateVolumeDiscount(context.creditQuantity, subtotalKobo)
    if (volumeDiscount) {
      appliedDiscounts.push(volumeDiscount)
    }

    // Apply subscription discount
    const subscriptionDiscount = this.calculateSubscriptionDiscount(
      context.userSubscriptionTier,
      subtotalKobo
    )
    if (subscriptionDiscount) {
      appliedDiscounts.push(subscriptionDiscount)
    }

    // Apply loyalty discount
    const loyaltyDiscount = this.calculateLoyaltyDiscount(
      context.lifetimePurchasedCredits,
      subtotalKobo
    )
    if (loyaltyDiscount) {
      appliedDiscounts.push(loyaltyDiscount)
    }

    // Apply first purchase discount
    if (context.isFirstPurchase) {
      appliedDiscounts.push(this.calculateFirstPurchaseDiscount(subtotalKobo))
    }

    // Apply promo code
    if (context.promoCode) {
      const promoDiscount = this.calculatePromoDiscount(context.promoCode, subtotalKobo)
      if (promoDiscount) {
        appliedDiscounts.push(promoDiscount)
      }
    }

    // Apply annual commitment discount
    if (context.isAnnualCommitment) {
      appliedDiscounts.push(this.calculateAnnualDiscount(subtotalKobo))
    }

    // Cap total discount at 40%
    const totalDiscountPercent = Math.min(
      0.40,
      appliedDiscounts.reduce((sum, d) => sum + d.percent, 0)
    )
    const totalDiscountKobo = Math.floor(subtotalKobo * totalDiscountPercent)

    const totalPriceKobo = subtotalKobo - totalDiscountKobo
    const finalPricePerCreditKobo = Math.floor(totalPriceKobo / context.creditQuantity)

    // Calculate bonus credits
    const bonusCredits = this.calculateBonusCredits(context)

    // Generate upsell suggestion
    const upsellSuggestion = this.generateUpsellSuggestion(context, totalPriceKobo)

    return Result.ok({
      basePricePerCreditKobo,
      finalPricePerCreditKobo,
      totalPriceKobo,
      savingsKobo: totalDiscountKobo,
      discountPercent: Math.round(totalDiscountPercent * 100),
      appliedDiscounts,
      reason: this.generateReason(appliedDiscounts, totalDiscountPercent, bonusCredits),
      upsellSuggestion,
      breakdown: { ... },
      isCustomPricing: context.userSubscriptionTier === 'enterprise',
    })
  }

  // Volume discount tiers
  private static calculateVolumeDiscount(
    quantity: number,
    subtotalKobo: number
  ): PricingDiscount | null {
    const tiers = [
      { minCredits: 100, discount: 0.20, name: 'Bulk 100+' },
      { minCredits: 50, discount: 0.15, name: 'Volume 50+' },
      { minCredits: 25, discount: 0.10, name: 'Volume 25+' },
      { minCredits: 10, discount: 0.05, name: 'Volume 10+' },
    ]

    for (const tier of tiers) {
      if (quantity >= tier.minCredits) {
        return {
          type: 'volume',
          name: tier.name,
          percent: tier.discount,
          amountKobo: Math.floor(subtotalKobo * tier.discount),
          description: `${Math.round(tier.discount * 100)}% off for ${tier.minCredits}+ credits`,
        }
      }
    }
    return null
  }
}
```

### Usage

```typescript
// Calculate price for credit purchase
const pricingResult = PricingPolicy.evaluate({
  userSubscriptionTier: 'pro',
  creditQuantity: 50,
  lifetimePurchasedCredits: 100,
  promoCode: 'WELCOME20',
  isFirstPurchase: false,
  isAnnualCommitment: true,
})

if (Result.isOk(pricingResult)) {
  console.log(`Total: ${pricingResult.value.totalPriceKobo / 100} NGN`)
  console.log(`Savings: ${pricingResult.value.savingsKobo / 100} NGN`)
  console.log(`Discounts applied: ${pricingResult.value.appliedDiscounts.map(d => d.name).join(', ')}`)
}
```

---

## 3. Saga Pattern

### Purpose

The Saga pattern coordinates long-running transactions across multiple bounded contexts with compensation logic for handling failures. It ensures eventual consistency without distributed transactions.

### Implementation

Location: `src/application/sagas/`

#### Saga Base Class

```typescript
// src/application/sagas/saga-base.ts

export type SagaStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'compensating'
  | 'compensated'
  | 'compensation_failed'

export interface SagaExecutionResult<TState> {
  readonly status: SagaStatus
  readonly finalState: TState
  readonly executedSteps: string[]
  readonly failedStep?: string
  readonly compensatedSteps: string[]
  readonly error?: SagaError
  readonly startedAt: Date
  readonly completedAt: Date
  readonly durationMs: number
}

export interface SagaOptions {
  timeoutMs?: number           // Default: 5 minutes
  stepTimeoutMs?: number       // Default: 1 minute
  maxRetries?: number          // Default: 0
  retryDelayMs?: number        // Default: 1000
  continueCompensationOnError?: boolean  // Default: true
}

export abstract class Saga<TState> {
  abstract readonly name: string
  protected state: TState
  protected status: SagaStatus = 'pending'

  constructor(initialState: TState, options?: SagaOptions) {
    this.state = initialState
    this.options = { ...DEFAULT_OPTIONS, ...options }
    this.sagaId = crypto.randomUUID()
    this.correlationId = crypto.randomUUID()
  }

  // Define saga steps
  protected abstract buildSteps(): SagaStep<TState>[]

  // Execute the saga
  async execute(): Promise<Result<SagaExecutionResult<TState>, DomainError>> {
    if (this.status !== 'pending') {
      return Result.fail(new SagaError('Saga already running'))
    }

    this.status = 'running'
    const startedAt = new Date()

    try {
      await this.executeSteps()
      this.status = 'completed'
    } catch (error) {
      // Attempt compensation
      this.status = 'compensating'
      const compensationResult = await this.compensate()

      if (Result.isOk(compensationResult)) {
        this.status = 'compensated'
      } else {
        this.status = 'compensation_failed'
      }
    }

    return Result.ok({
      status: this.status,
      finalState: this.state,
      executedSteps: [...this.executedSteps],
      // ... other fields
    })
  }

  // Compensate in reverse order
  async compensate(): Promise<Result<string[], DomainError>> {
    const compensatedSteps: string[] = []
    const stepsToCompensate = [...this.executedSteps].reverse()

    for (const stepName of stepsToCompensate) {
      const step = this.steps.find(s => s.name === stepName)
      if (!step) continue

      if (step.shouldSkipCompensation?.(this.state)) {
        continue
      }

      try {
        const result = await step.compensate(this.state, context)
        if (Result.isOk(result)) {
          this.state = result.value
          compensatedSteps.push(stepName)
        }
      } catch (error) {
        if (!this.options.continueCompensationOnError) {
          break
        }
      }
    }

    return Result.ok(compensatedSteps)
  }
}
```

#### Saga Step Definition

```typescript
// src/application/sagas/saga-step.ts

export interface SagaStep<TState> {
  name: string
  description?: string
  execute: (state: TState, context: SagaExecutionContext) => Promise<Result<TState, DomainError>>
  compensate: (state: TState, context: SagaExecutionContext) => Promise<Result<TState, DomainError>>
  shouldSkip?: (state: TState) => boolean
  shouldSkipCompensation?: (state: TState) => boolean
}

// Helper to create steps
export function sagaStep<TState>(props: SagaStep<TState>): SagaStep<TState> {
  return props
}

// No-op compensation for steps that don't need it
export function noOpCompensation<TState>(state: TState): Promise<Result<TState, DomainError>> {
  return Promise.resolve(Result.ok(state))
}
```

### Example: Document Verification Saga

Location: `src/application/sagas/document-verification-saga.ts`

```typescript
interface VerificationSagaState {
  // Input
  readonly userId: string
  readonly documentId: string
  readonly documentType: string
  readonly requestedTier: VerificationTierType

  // Step outputs
  verificationCreated: boolean
  verificationId?: string
  documentAnalyzed: boolean
  analysisResult?: { isAuthentic: boolean; extractedData: Record<string, unknown>; fraudSignals: FraudSignal[] }
  trustScoreCalculated: boolean
  trustScore?: number
  riskLevel?: RiskLevelType
  documentUpdated: boolean
  certificateId?: string
  userNotified: boolean
  auditLogCreated: boolean
}

export class DocumentVerificationSaga extends Saga<VerificationSagaState> {
  readonly name = 'DocumentVerificationSaga'

  constructor(
    input: VerificationSagaInput,
    private readonly deps: VerificationSagaDependencies
  ) {
    super({
      userId: input.userId,
      documentId: input.documentId,
      documentType: input.documentType,
      requestedTier: input.requestedTier,
      verificationCreated: false,
      documentAnalyzed: false,
      trustScoreCalculated: false,
      documentUpdated: false,
      userNotified: false,
      auditLogCreated: false,
    })
  }

  protected buildSteps() {
    return [
      this.createVerificationStep(),     // Has compensation
      this.analyzeDocumentStep(),        // Has compensation
      this.calculateTrustScoreStep(),    // No compensation needed
      this.updateDocumentStatusStep(),   // Has compensation
      this.notifyUserStep(),             // No compensation (fire-and-forget)
      this.createAuditLogStep(),         // No compensation (immutable)
    ]
  }

  private createVerificationStep() {
    return sagaStep<VerificationSagaState>({
      name: 'CreateVerification',
      description: 'Create a new verification record',

      execute: async (state, _context) => {
        const verification = Verification.create({
          documentId: { value: state.documentId },
          userId: UserId.fromTrusted(state.userId),
          tier: VerificationTier.create(state.requestedTier).value,
        })

        await this.deps.verificationRepository.save(verification)

        return Result.ok({
          ...state,
          verificationCreated: true,
          verificationId: verification.id.value,
        })
      },

      compensate: async (state, _context) => {
        if (!state.verificationId) {
          return Result.ok(state)
        }

        // Cancel the verification
        const verification = await this.deps.verificationRepository.findById(
          VerificationId.create(state.verificationId).value
        )
        if (verification) {
          verification.reject('Saga compensation - rollback')
          await this.deps.verificationRepository.save(verification)
        }

        return Result.ok({
          ...state,
          verificationCreated: false,
          verificationId: undefined,
        })
      },

      shouldSkipCompensation: (state) => !state.verificationCreated,
    })
  }

  private calculateTrustScoreStep() {
    return sagaStep<VerificationSagaState>({
      name: 'CalculateTrustScore',
      description: 'Calculate trust score based on analysis',

      execute: async (state, _context) => {
        if (!state.analysisResult) {
          return Result.fail(new SagaError('No analysis result available'))
        }

        // Calculate score
        const baseScore = state.analysisResult.isAuthentic ? 85 : 20
        const fraudPenalty = state.analysisResult.fraudSignals.length * 10
        const score = Math.max(0, Math.min(100, baseScore - fraudPenalty))

        let riskLevel: RiskLevelType = 'low'
        if (score < 40) riskLevel = 'critical'
        else if (score < 60) riskLevel = 'high'
        else if (score < 80) riskLevel = 'medium'

        return Result.ok({
          ...state,
          trustScoreCalculated: true,
          trustScore: score,
          riskLevel,
          finalTier: state.requestedTier,
        })
      },

      // Score calculation doesn't need compensation
      compensate: noOpCompensation,
      shouldSkipCompensation: () => true,
    })
  }

  private notifyUserStep() {
    return sagaStep<VerificationSagaState>({
      name: 'NotifyUser',
      description: 'Send verification result notification to user',

      execute: async (state, _context) => {
        // Notification is non-critical - don't fail the saga
        try {
          const status = (state.trustScore ?? 0) >= 60 ? 'verified' : 'rejected'
          await this.deps.notificationService.sendVerificationComplete(
            state.userId,
            state.documentId,
            status,
            state.trustScore
          )
          return Result.ok({ ...state, userNotified: true })
        } catch {
          // Log but don't fail
          return Result.ok({ ...state, userNotified: false })
        }
      },

      // Notifications don't need compensation
      compensate: noOpCompensation,
      shouldSkipCompensation: () => true,
    })
  }
}
```

### Usage

```typescript
// Create and execute saga
const saga = new DocumentVerificationSaga(
  {
    userId: 'user-123',
    documentId: 'doc-456',
    documentType: 'passport',
    requestedTier: 'full',
  },
  {
    verificationRepository,
    documentRepository,
    userRepository,
    notificationRepository,
    auditLogRepository,
    analysisService,
    trustScoreService,
  }
)

const result = await saga.execute()

if (Result.isOk(result)) {
  console.log(`Saga completed: ${result.value.status}`)
  console.log(`Final trust score: ${result.value.finalState.trustScore}`)
} else {
  console.error(`Saga failed: ${result.error.message}`)
  console.log(`Compensated steps: ${result.error.compensatedSteps?.join(', ')}`)
}
```

---

## 4. Event Publishing

### Purpose

Domain events enable loose coupling between bounded contexts by publishing notifications of state changes that other contexts can react to.

### Implementation

Location: `src/infrastructure/events/event-bus.ts`

```typescript
export type EventHandler<T extends DomainEvent = DomainEvent> = (event: T) => Promise<void>

export interface EventSubscription {
  eventType: string | '*'
  handler: EventHandler
  priority: number
}

class EventBusImpl {
  private subscriptions: Map<string, EventSubscription[]> = new Map()
  private wildcardSubscriptions: EventSubscription[] = []

  /**
   * Subscribe to events
   */
  subscribe<T extends DomainEvent>(
    eventType: string,
    handler: EventHandler<T>,
    priority: number = 0
  ): () => void {
    const subscription: EventSubscription = {
      eventType,
      handler: handler as EventHandler,
      priority,
    }

    if (eventType === '*') {
      this.wildcardSubscriptions.push(subscription)
      this.wildcardSubscriptions.sort((a, b) => b.priority - a.priority)
    } else {
      const existing = this.subscriptions.get(eventType) ?? []
      existing.push(subscription)
      existing.sort((a, b) => b.priority - a.priority)
      this.subscriptions.set(eventType, existing)
    }

    // Return unsubscribe function
    return () => {
      if (eventType === '*') {
        const index = this.wildcardSubscriptions.indexOf(subscription)
        if (index > -1) this.wildcardSubscriptions.splice(index, 1)
      } else {
        const subs = this.subscriptions.get(eventType)
        if (subs) {
          const index = subs.indexOf(subscription)
          if (index > -1) subs.splice(index, 1)
        }
      }
    }
  }

  /**
   * Publish event to all subscribers
   */
  async publish<T extends DomainEvent>(event: T): Promise<void> {
    const handlers = this.getHandlersForEvent(event.eventType)

    for (const { handler } of handlers) {
      try {
        await this.executeWithTimeout(
          handler(event),
          this.options.handlerTimeout,
          `Handler timeout for: ${event.eventType}`
        )
      } catch (error) {
        console.error(`[EventBus] Handler error for ${event.eventType}:`, error)
        if (!this.options.continueOnError) {
          throw error
        }
      }
    }
  }

  /**
   * Publish multiple events
   */
  async publishAll<T extends DomainEvent>(events: T[]): Promise<void> {
    for (const event of events) {
      await this.publish(event)
    }
  }
}

export const eventBus = new EventBusImpl()
```

### Domain Event Base

```typescript
// src/domain/shared/entities/aggregate-root.ts

export interface DomainEvent {
  readonly eventId: string
  readonly eventType: string
  readonly aggregateId: string
  readonly aggregateType: string
  readonly version: number
  readonly occurredAt: Date
  readonly metadata?: Record<string, unknown>
}

export abstract class BaseDomainEvent implements DomainEvent {
  readonly eventId: string
  readonly occurredAt: Date

  constructor(
    public readonly eventType: string,
    public readonly aggregateId: string,
    public readonly aggregateType: string,
    public readonly version: number,
    public readonly metadata?: Record<string, unknown>
  ) {
    this.eventId = crypto.randomUUID()
    this.occurredAt = new Date()
  }
}
```

### Example Events

```typescript
// src/domain/verification/events/verification-events.ts

export class VerificationCompletedEvent extends BaseDomainEvent {
  readonly documentId: string
  readonly userId: string
  readonly trustScore: number
  readonly riskLevel: RiskLevelType
  readonly tier: VerificationTierType
  readonly certificateId?: string

  constructor(props: {
    aggregateId: string
    aggregateType: string
    version: number
    documentId: string
    userId: string
    trustScore: number
    riskLevel: RiskLevelType
    tier: VerificationTierType
    certificateId?: string
  }) {
    super('verification.completed', props.aggregateId, props.aggregateType, props.version)
    this.documentId = props.documentId
    this.userId = props.userId
    this.trustScore = props.trustScore
    this.riskLevel = props.riskLevel
    this.tier = props.tier
    this.certificateId = props.certificateId
  }
}

export class FraudDetectedEvent extends BaseDomainEvent {
  readonly documentId: string
  readonly userId: string
  readonly signals: FraudSignal[]
  readonly overallRiskLevel: RiskLevelType
  readonly requiresManualReview: boolean

  constructor(props: { ... }) {
    super('verification.fraud_detected', ...)
    // ...
  }
}
```

### Publishing Events from Aggregates

```typescript
// In aggregate root
class Verification extends AggregateRoot<VerificationId> {
  complete(certificateId?: string): Result<void, DomainError> {
    // Business logic...

    // Add event for publishing
    this.addDomainEvent(
      new VerificationCompletedEvent({
        aggregateId: this.id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        trustScore: this._trustScore!.value,
        riskLevel: this._riskLevel.value,
        tier: this._tier.value,
        certificateId,
      })
    )

    return Result.ok(undefined)
  }
}

// In application service
async function completeVerification(verificationId: string): Promise<void> {
  const verification = await repo.findById(verificationId)
  verification.complete(certificateId)

  await repo.save(verification)

  // Publish collected events
  await eventBus.publishAll(verification.domainEvents)
  verification.clearDomainEvents()
}
```

---

## 5. Repository Pattern

### Purpose

Repositories abstract persistence concerns from the domain layer. They provide collection-like interfaces for accessing aggregates while hiding database implementation details.

### Interface Definition

```typescript
// src/domain/verification/repositories/verification-repository.ts

export interface VerificationFilters {
  status?: VerificationStatus
  tier?: string
  riskLevel?: string
  userId?: UserId
  documentId?: DocumentId
  dateFrom?: Date
  dateTo?: Date
  requiresManualReview?: boolean
}

export interface VerificationSortOptions {
  field: 'createdAt' | 'updatedAt' | 'trustScore' | 'riskLevel'
  direction: 'asc' | 'desc'
}

export interface IVerificationRepository {
  findById(id: VerificationId): Promise<Verification | null>
  findByDocumentId(documentId: DocumentId): Promise<Verification[]>
  findByUserId(userId: UserId, pagination?: PaginationParams): Promise<PaginatedResult<Verification>>
  findAll(filters?, pagination?, sort?): Promise<PaginatedResult<Verification>>
  findPendingReview(pagination?): Promise<PaginatedResult<Verification>>
  findExpired(limit?: number): Promise<Verification[]>
  save(verification: Verification): Promise<void>
  delete(id: VerificationId): Promise<void>
  exists(id: VerificationId): Promise<boolean>
  count(filters?): Promise<number>
  getStatistics(filters?): Promise<VerificationStatistics>
}
```

### Repository with Domain Errors

```typescript
// src/domain/user/repositories/user-repository.ts

export interface IUserRepository {
  findById(id: UserId): Promise<Result<User, RepositoryError>>
  findByEmail(email: Email): Promise<Result<User | null, RepositoryError>>
  findAll(filters?, pagination?, sort?): Promise<PaginatedResult<User>>
  save(user: User): Promise<Result<void, RepositoryError>>
  update(user: User): Promise<Result<void, RepositoryError>>
  delete(id: UserId): Promise<Result<void, RepositoryError>>
  exists(id: UserId): Promise<boolean>
  existsByEmail(email: Email): Promise<boolean>
  count(filters?): Promise<number>
}
```

### Implementation Example

```typescript
// src/infrastructure/repositories/supabase-user-repository.ts

export class SupabaseUserRepository implements IUserRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async findById(id: UserId): Promise<Result<User, RepositoryError>> {
    try {
      const { data, error } = await this.supabase
        .from('users')
        .select('*')
        .eq('id', id.value)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return Result.fail(new UserNotFoundError(id.value))
        }
        return Result.fail(new RepositoryError('Database error', error.message))
      }

      const userResult = this.mapToAggregate(data)
      return userResult
    } catch (error) {
      return Result.fail(new RepositoryError('Unexpected error', String(error)))
    }
  }

  async save(user: User): Promise<Result<void, RepositoryError>> {
    try {
      const data = this.mapToRecord(user)

      const { error } = await this.supabase
        .from('users')
        .upsert(data, { onConflict: 'id' })

      if (error) {
        if (error.code === '23505') {
          return Result.fail(new DuplicateEmailError(user.email.value))
        }
        return Result.fail(new RepositoryError('Save failed', error.message))
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(new RepositoryError('Unexpected error', String(error)))
    }
  }

  private mapToAggregate(row: DatabaseUser): Result<User, RepositoryError> {
    // Reconstruct aggregate from database record
    return User.fromState({
      id: row.id,
      email: row.email,
      role: row.role,
      status: row.status,
      profile: JSON.parse(row.profile),
      onboarding: JSON.parse(row.onboarding),
      version: row.version,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    })
  }

  private mapToRecord(user: User): DatabaseUser {
    // Map aggregate to database record
    const state = user.toState()
    return {
      id: state.id,
      email: state.email,
      role: state.role,
      status: state.status,
      profile: JSON.stringify(state.profile),
      onboarding: JSON.stringify(state.onboarding),
      version: state.version,
      created_at: state.createdAt.toISOString(),
      updated_at: state.updatedAt.toISOString(),
    }
  }
}
```

---

## 6. Anti-Corruption Layer

### Purpose

The Anti-Corruption Layer (ACL) protects the domain model from external system complexity. It translates between external data formats and domain models, providing a clean boundary.

### Structure

```
src/infrastructure/acl/
  dojah/
    external-types.ts     # Raw API response types
    dojah-translator.ts   # Translation logic
    index.ts
  mono/
    external-types.ts
    mono-translator.ts
    index.ts
  paystack/
    external-types.ts
    paystack-translator.ts
    index.ts
```

### Example: Dojah Translator

```typescript
// src/infrastructure/acl/dojah/dojah-translator.ts

export class DojahTranslator {
  /**
   * Normalize raw BVN response to intermediate format
   */
  static normalizeBVNResponse(raw: DojahBVNRawResponse): DojahNormalizedBVNResult {
    const person = this.extractPerson({
      firstName: raw.first_name,
      middleName: raw.middle_name,
      lastName: raw.last_name,
      dateOfBirth: raw.date_of_birth,
      gender: raw.gender,
      phone: raw.phone_number1 || raw.phone_number2,
      email: raw.email,
      photoBase64: raw.image,
      address: {
        line1: raw.residential_address,
        stateOfResidence: raw.state_of_residence,
        lgaOfResidence: raw.lga_of_residence,
        stateOfOrigin: raw.state_of_origin,
        lgaOfOrigin: raw.lga_of_origin,
        nationality: raw.nationality,
      },
    })

    return {
      verified: true,
      bvn: raw.bvn,
      person,
      enrollmentBank: raw.enrollment_bank ?? null,
      watchListed: raw.watch_listed ?? false,
      registrationDate: this.parseDate(raw.registration_date),
    }
  }

  /**
   * Translate to domain BVNVerificationResult
   */
  static translateBVNToDomain(
    normalized: DojahNormalizedBVNResult,
    providedName: string
  ): BVNVerificationResult {
    const nameMatch = this.calculateNameMatch(providedName, normalized.person.fullName, {
      firstName: normalized.person.firstName,
      lastName: normalized.person.lastName,
    })

    return {
      verified: normalized.verified,
      nameMatch,
      verifiedName: normalized.person.fullName,
      dateOfBirth: normalized.person.dateOfBirth?.toISOString().split('T')[0],
      phoneNumber: normalized.person.phone ?? undefined,
      photoUrl: normalized.person.photoBase64 ?? undefined,
    }
  }

  /**
   * Normalize name string
   */
  private static normalizeName(name: string | undefined | null): string {
    if (!name) return ''
    return name
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  }

  /**
   * Parse date in various formats
   */
  private static parseDate(dateStr: string | undefined | null): Date | null {
    if (!dateStr) return null

    // Try ISO format first
    const isoMatch = /^\d{4}-\d{2}-\d{2}/.test(dateStr)
    if (isoMatch) {
      const parsed = new Date(dateStr)
      if (!isNaN(parsed.getTime())) return parsed
    }

    // Try DD-MM-YYYY or DD/MM/YYYY
    const ddmmyyyy = dateStr.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/)
    if (ddmmyyyy) {
      const [, day, month, year] = ddmmyyyy
      const parsed = new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
      if (!isNaN(parsed.getTime())) return parsed
    }

    return null
  }

  /**
   * Translate error code
   */
  static translateErrorCode(message: string): DojahErrorCode {
    const lowerMessage = message.toLowerCase()

    if (lowerMessage.includes('invalid bvn')) return DojahErrorCodes.INVALID_BVN
    if (lowerMessage.includes('invalid nin')) return DojahErrorCodes.INVALID_NIN
    if (lowerMessage.includes('not found')) return DojahErrorCodes.NOT_FOUND
    if (lowerMessage.includes('rate') || lowerMessage.includes('limit')) return DojahErrorCodes.RATE_LIMITED
    if (lowerMessage.includes('network')) return DojahErrorCodes.NETWORK_ERROR

    return DojahErrorCodes.UNKNOWN
  }

  /**
   * Check if error is retryable
   */
  static isRetryableError(code: DojahErrorCode): boolean {
    return [
      DojahErrorCodes.RATE_LIMITED,
      DojahErrorCodes.SERVICE_UNAVAILABLE,
      DojahErrorCodes.NETWORK_ERROR,
    ].includes(code)
  }
}
```

---

## 7. Value Objects

### Purpose

Value Objects are immutable domain objects defined by their attributes rather than identity. They encapsulate validation and domain-specific behavior.

### Implementation Pattern

```typescript
// Base value object with equality
export abstract class ValueObject<T> {
  protected readonly _value: T

  protected constructor(value: T) {
    this._value = value
  }

  get value(): T {
    return this._value
  }

  equals(other: ValueObject<T>): boolean {
    return JSON.stringify(this._value) === JSON.stringify(other._value)
  }
}
```

### Example: Email Value Object

```typescript
// src/domain/shared/value-objects/email.ts

export class Email extends ValueObject<string> {
  private static readonly EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  private constructor(value: string) {
    super(value.toLowerCase().trim())
  }

  static create(value: string): Result<Email, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Email is required', 'email'))
    }

    const trimmed = value.trim().toLowerCase()

    if (!this.EMAIL_REGEX.test(trimmed)) {
      return Result.fail(new ValidationError('Invalid email format', 'email'))
    }

    if (trimmed.length > 255) {
      return Result.fail(new ValidationError('Email too long', 'email'))
    }

    return Result.ok(new Email(trimmed))
  }

  static fromTrusted(value: string): Email {
    return new Email(value.toLowerCase().trim())
  }

  get domain(): string {
    return this._value.split('@')[1]!
  }

  get localPart(): string {
    return this._value.split('@')[0]!
  }
}
```

### Example: BVN Value Object

```typescript
// src/domain/shared/value-objects/bvn.ts

export class BVN extends ValueObject<string> {
  private static readonly BVN_REGEX = /^\d{11}$/

  private constructor(value: string) {
    super(value)
  }

  static create(value: string): Result<BVN, ValidationError> {
    if (!value) {
      return Result.fail(new ValidationError('BVN is required', 'bvn'))
    }

    const cleaned = value.replace(/\D/g, '')

    if (!this.BVN_REGEX.test(cleaned)) {
      return Result.fail(new ValidationError('BVN must be 11 digits', 'bvn'))
    }

    return Result.ok(new BVN(cleaned))
  }

  get masked(): string {
    return `***${this._value.slice(-4)}`
  }
}
```

### Example: Risk Level Value Object

```typescript
// src/domain/shared/value-objects/risk-level.ts

export type RiskLevelType = 'low' | 'medium' | 'high' | 'critical'

export class RiskLevel extends ValueObject<RiskLevelType> {
  static readonly LOW = new RiskLevel('low')
  static readonly MEDIUM = new RiskLevel('medium')
  static readonly HIGH = new RiskLevel('high')
  static readonly CRITICAL = new RiskLevel('critical')

  private constructor(value: RiskLevelType) {
    super(value)
  }

  static create(value: string): Result<RiskLevel, ValidationError> {
    const valid: RiskLevelType[] = ['low', 'medium', 'high', 'critical']
    if (!valid.includes(value as RiskLevelType)) {
      return Result.fail(new ValidationError(`Invalid risk level: ${value}`, 'riskLevel'))
    }
    return Result.ok(new RiskLevel(value as RiskLevelType))
  }

  isLow(): boolean { return this._value === 'low' }
  isMedium(): boolean { return this._value === 'medium' }
  isHigh(): boolean { return this._value === 'high' }
  isCritical(): boolean { return this._value === 'critical' }

  requiresManualReview(): boolean {
    return this.isHigh() || this.isCritical()
  }

  numericValue(): number {
    const scores: Record<RiskLevelType, number> = {
      low: 1,
      medium: 2,
      high: 3,
      critical: 4,
    }
    return scores[this._value]
  }
}
```

---

## 8. Aggregate Root

### Purpose

Aggregate Roots are the entry points to aggregate clusters. They maintain consistency boundaries and publish domain events.

### Base Implementation

```typescript
// src/domain/shared/entities/aggregate-root.ts

export abstract class AggregateRoot<TId> extends Entity<TId> {
  protected _version: number
  private _domainEvents: DomainEvent[] = []

  protected constructor(id: TId, version: number = 0) {
    super(id)
    this._version = version
  }

  get version(): number {
    return this._version
  }

  get domainEvents(): readonly DomainEvent[] {
    return [...this._domainEvents]
  }

  protected abstract get aggregateType(): string

  protected addDomainEvent(event: DomainEvent): void {
    this._domainEvents.push(event)
  }

  clearDomainEvents(): void {
    this._domainEvents = []
  }

  protected incrementVersion(): void {
    this._version++
  }
}
```

### Example: Notification Aggregate

```typescript
// src/domain/notification/aggregates/notification.ts

export class Notification extends AggregateRoot<NotificationId> {
  private _userId: string
  private _recipient: NotificationRecipient
  private _channel: NotificationChannel
  private _status: NotificationStatus
  private _priority: NotificationPriority
  private _templateId: TemplateId
  private _attemptCount: number
  // ... more properties

  protected get aggregateType(): string {
    return 'Notification'
  }

  // Factory method
  static create(props: CreateNotificationProps): Result<Notification, ValidationError> {
    if (!props.userId) {
      return Result.fail(new ValidationError('User ID is required', 'userId'))
    }

    const id = NotificationId.generate()
    const notification = new Notification(id, { ... })

    notification.addDomainEvent(
      new NotificationCreatedEvent({
        aggregateId: id.value,
        aggregateType: 'Notification',
        version: 0,
        userId: props.userId,
        channel: props.channel.value,
        priority: props.priority.value,
        templateId: props.templateId.value,
      })
    )

    return Result.ok(notification)
  }

  // State transition with event
  markDelivered(): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(NotificationStatus.delivered())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._deliveredAt = new Date()

    this.addDomainEvent(
      new NotificationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new NotificationDeliveredEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        channel: this._channel.value,
        deliveredAt: this._deliveredAt.toISOString(),
      })
    )

    return Result.ok(undefined)
  }
}
```

---

## 9. Domain Services

### Purpose

Domain Services encapsulate domain logic that doesn't naturally fit within a single aggregate. They are stateless and operate on domain objects.

### Example: Auth Domain Service

```typescript
// src/domain/auth/services/auth-domain-service.ts

export interface IAuthDomainService {
  validatePassword(password: Password, hash: string): Promise<boolean>
  hashPassword(password: Password): Promise<string>
  generateMagicLink(email: Email): Promise<MagicLinkToken>
  validateMagicLink(token: MagicLinkToken): Promise<Result<Email, AuthError>>
  generateTOTPSecret(): TOTPSecret
  validateTOTPCode(secret: TOTPSecret, code: string): boolean
  detectSuspiciousLogin(attempt: LoginAttempt, history: LoginAttempt[]): SuspiciousLoginResult
}

export class AuthDomainService implements IAuthDomainService {
  async validatePassword(password: Password, hash: string): Promise<boolean> {
    return await bcrypt.compare(password.value, hash)
  }

  async hashPassword(password: Password): Promise<string> {
    const salt = await bcrypt.genSalt(12)
    return await bcrypt.hash(password.value, salt)
  }

  detectSuspiciousLogin(
    attempt: LoginAttempt,
    history: LoginAttempt[]
  ): SuspiciousLoginResult {
    const signals: SuspiciousSignal[] = []

    // Check for new device
    const knownDevices = history.map(h => h.deviceFingerprint.value)
    if (!knownDevices.includes(attempt.deviceFingerprint.value)) {
      signals.push({ type: 'new_device', severity: 'medium' })
    }

    // Check for unusual location
    const knownIPs = history.map(h => h.ipAddress)
    if (!knownIPs.includes(attempt.ipAddress)) {
      signals.push({ type: 'new_location', severity: 'low' })
    }

    // Check for rapid attempts
    const recentAttempts = history.filter(
      h => Date.now() - h.attemptedAt.getTime() < 5 * 60 * 1000
    )
    if (recentAttempts.length > 5) {
      signals.push({ type: 'rapid_attempts', severity: 'high' })
    }

    return {
      isSuspicious: signals.some(s => s.severity === 'high'),
      signals,
      requiresMFA: signals.length > 0,
    }
  }
}
```

---

## 10. Result Pattern

### Purpose

The Result pattern provides type-safe error handling without exceptions. It forces explicit handling of both success and failure cases.

### Implementation

```typescript
// src/domain/shared/types/result.ts

export abstract class DomainError extends Error {
  abstract readonly code: string

  constructor(message: string) {
    super(message)
    this.name = this.constructor.name
    Object.setPrototypeOf(this, new.target.prototype)
  }

  toJSON(): { code: string; message: string; name: string } {
    return {
      code: this.code,
      message: this.message,
      name: this.name,
    }
  }
}

interface OkResult<T> {
  readonly _tag: 'Ok'
  readonly value: T
}

interface ErrResult<E extends DomainError> {
  readonly _tag: 'Err'
  readonly error: E
}

export type Result<T, E extends DomainError = DomainError> = OkResult<T> | ErrResult<E>

export const Result = {
  ok<T>(value: T): OkResult<T> {
    return { _tag: 'Ok', value }
  },

  fail<E extends DomainError>(error: E): ErrResult<E> {
    return { _tag: 'Err', error }
  },

  isOk<T, E extends DomainError>(result: Result<T, E>): result is OkResult<T> {
    return result._tag === 'Ok'
  },

  isErr<T, E extends DomainError>(result: Result<T, E>): result is ErrResult<E> {
    return result._tag === 'Err'
  },

  map<T, U, E extends DomainError>(
    result: Result<T, E>,
    fn: (value: T) => U
  ): Result<U, E> {
    if (Result.isOk(result)) {
      return Result.ok(fn(result.value))
    }
    return result
  },

  flatMap<T, U, E extends DomainError>(
    result: Result<T, E>,
    fn: (value: T) => Result<U, E>
  ): Result<U, E> {
    if (Result.isOk(result)) {
      return fn(result.value)
    }
    return result
  },

  unwrapOr<T, E extends DomainError>(result: Result<T, E>, defaultValue: T): T {
    if (Result.isOk(result)) {
      return result.value
    }
    return defaultValue
  },

  all<T extends readonly Result<unknown, DomainError>[]>(
    results: T
  ): Result<...> {
    const values: unknown[] = []
    for (const result of results) {
      if (Result.isErr(result)) {
        return result
      }
      values.push(result.value)
    }
    return Result.ok(values)
  },

  tryCatch<T, E extends DomainError>(
    fn: () => T,
    onError: (error: unknown) => E
  ): Result<T, E> {
    try {
      return Result.ok(fn())
    } catch (error) {
      return Result.fail(onError(error))
    }
  },

  async tryCatchAsync<T, E extends DomainError>(
    fn: () => Promise<T>,
    onError: (error: unknown) => E
  ): Promise<Result<T, E>> {
    try {
      const value = await fn()
      return Result.ok(value)
    } catch (error) {
      return Result.fail(onError(error))
    }
  },
}
```

### Usage Examples

```typescript
// Creating value objects
const emailResult = Email.create('user@example.com')
if (Result.isOk(emailResult)) {
  console.log(emailResult.value.domain) // 'example.com'
} else {
  console.error(emailResult.error.message)
}

// Chaining operations
const userResult = await userRepo.findById(userId)
const profileResult = Result.flatMap(userResult, user =>
  user.profile ? Result.ok(user.profile) : Result.fail(new ProfileNotFoundError())
)

// Combining multiple results
const results = Result.all([
  Email.create(emailStr),
  UserId.create(userIdStr),
  UserRole.create(roleStr),
])

if (Result.isOk(results)) {
  const [email, userId, role] = results.value
  // Use validated values
}

// Try-catch wrapper
const parseResult = Result.tryCatch(
  () => JSON.parse(jsonString),
  (error) => new ParseError(String(error))
)
```

---

## Summary

These DDD patterns work together to create a maintainable, flexible architecture:

| Pattern | Purpose | Key Benefit |
|---------|---------|-------------|
| Specification | Encapsulate business rules | Reusable, composable, testable rules |
| Policy Objects | Complex decision logic | Centralized business calculations |
| Saga | Distributed transactions | Eventual consistency with compensation |
| Event Publishing | Loose coupling | Contexts can evolve independently |
| Repository | Persistence abstraction | Domain ignorant of database details |
| Anti-Corruption Layer | External integration | Protected domain from external changes |
| Value Objects | Domain primitives | Immutable, self-validating |
| Aggregate Root | Consistency boundary | Controlled state changes with events |
| Domain Services | Cross-aggregate logic | Stateless domain operations |
| Result Pattern | Error handling | Type-safe, explicit error handling |
