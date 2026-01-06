/**
 * Credit Package Aggregate Root
 *
 * Represents a credit package that users can purchase.
 * Packages are dynamic (stored in database, admin-managed).
 *
 * Invariants:
 * - Package must have positive credits
 * - Price must be positive
 * - Free verifications cannot exceed credits
 * - Only active packages can be purchased
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { CreditPackageId } from '../value-objects/credit-package-id'
import { Money } from '@/domain/shared/value-objects/money'
import {
  CreditPackageCreatedEvent,
  CreditPackageUpdatedEvent,
} from '../events/credit-events'

// ============================================================================
// Types
// ============================================================================

interface CreateCreditPackageProps {
  name: string
  credits: number
  priceKobo: number
  features: string[]
  bulkDiscountPercentage?: number
  promotionalPriceKobo?: number
  promotionalExpiresAt?: Date
}

interface ReconstitutedCreditPackageProps {
  id: CreditPackageId
  name: string
  credits: number
  priceKobo: number
  features: string[]
  isActive: boolean
  bulkDiscountPercentage: number
  promotionalPriceKobo?: number
  promotionalExpiresAt?: Date
  auditInfo: AuditInfo
  version: number
}

// ============================================================================
// Credit Package Aggregate
// ============================================================================

export class CreditPackage extends AggregateRoot<CreditPackageId> {
  private constructor(
    id: CreditPackageId,
    private _name: string,
    private _credits: number,
    private _priceKobo: number,
    private _features: string[],
    private _isActive: boolean,
    private _bulkDiscountPercentage: number,
    private _promotionalPriceKobo: number | undefined,
    private _promotionalExpiresAt: Date | undefined,
    private _auditInfo: AuditInfo,
    version: number
  ) {
    super(id, version)
  }

  protected get aggregateType(): string {
    return 'CreditPackage'
  }

  // ============================================================================
  // Getters
  // ============================================================================

  get name(): string {
    return this._name
  }

  get credits(): number {
    return this._credits
  }

  get priceKobo(): number {
    return this._priceKobo
  }

  get features(): string[] {
    return [...this._features]
  }

  get isActive(): boolean {
    return this._isActive
  }

  get bulkDiscountPercentage(): number {
    return this._bulkDiscountPercentage
  }

  get promotionalPriceKobo(): number | undefined {
    return this._promotionalPriceKobo
  }

  get promotionalExpiresAt(): Date | undefined {
    return this._promotionalExpiresAt
  }

  get auditInfo(): AuditInfo {
    return this._auditInfo
  }

  /**
   * Get effective price (promotional if available and valid)
   */
  getEffectivePriceKobo(): number {
    if (this._promotionalPriceKobo && this._promotionalExpiresAt) {
      if (new Date() <= this._promotionalExpiresAt) {
        return this._promotionalPriceKobo
      }
    }
    return this._priceKobo
  }

  /**
   * Check if promotional price is active
   */
  hasActivePromotion(): boolean {
    if (!this._promotionalPriceKobo || !this._promotionalExpiresAt) {
      return false
    }
    return new Date() <= this._promotionalExpiresAt
  }

  /**
   * Get price with bulk discount applied
   */
  getPriceWithBulkDiscount(quantity: number): number {
    if (quantity <= 1 || this._bulkDiscountPercentage === 0) {
      return this.getEffectivePriceKobo()
    }

    const basePrice = this.getEffectivePriceKobo()
    const discount = (basePrice * this._bulkDiscountPercentage) / 100
    return Math.round(basePrice - discount)
  }

  // ============================================================================
  // Domain Methods
  // ============================================================================

  /**
   * Activate package (make available for purchase)
   */
  activate(): Result<void, ValidationError> {
    if (this._isActive) {
      return Result.fail(
        new ValidationError('CreditPackage', 'Package is already active')
      )
    }

    this._isActive = true
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      CreditPackageUpdatedEvent.create(
        this.id,
        this.version,
        { isActive: true },
        this._auditInfo.updatedBy
      )
    )

    return Result.ok(undefined)
  }

  /**
   * Deactivate package (hide from purchase)
   */
  deactivate(): Result<void, ValidationError> {
    if (!this._isActive) {
      return Result.fail(
        new ValidationError('CreditPackage', 'Package is already inactive')
      )
    }

    this._isActive = false
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      CreditPackageUpdatedEvent.create(
        this.id,
        this.version,
        { isActive: false },
        this._auditInfo.updatedBy
      )
    )

    return Result.ok(undefined)
  }

  /**
   * Update price
   */
  updatePrice(newPrice: Money): Result<void, ValidationError> {
    const newPriceKobo = newPrice.amountInSmallestUnit

    if (newPriceKobo <= 0) {
      return Result.fail(
        new ValidationError('CreditPackage', 'Price must be positive')
      )
    }

    if (newPriceKobo === this._priceKobo) {
      return Result.ok(undefined) // No change
    }

    this._priceKobo = newPriceKobo
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      CreditPackageUpdatedEvent.create(
        this.id,
        this.version,
        { priceKobo: newPriceKobo },
        this._auditInfo.updatedBy
      )
    )

    return Result.ok(undefined)
  }

  /**
   * Update credit amount
   */
  updateCredits(newCredits: number): Result<void, ValidationError> {
    if (newCredits <= 0) {
      return Result.fail(
        new ValidationError('CreditPackage', 'Credits must be positive')
      )
    }

    if (newCredits === this._credits) {
      return Result.ok(undefined) // No change
    }

    this._credits = newCredits
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      CreditPackageUpdatedEvent.create(
        this.id,
        this.version,
        { credits: newCredits },
        this._auditInfo.updatedBy
      )
    )

    return Result.ok(undefined)
  }

  /**
   * Update features
   */
  updateFeatures(newFeatures: string[]): Result<void> {
    this._features = [...newFeatures]
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      CreditPackageUpdatedEvent.create(
        this.id,
        this.version,
        {},
        this._auditInfo.updatedBy
      )
    )

    return Result.ok(undefined)
  }

  /**
   * Set promotional pricing
   */
  setPromotionalPrice(priceKobo: number, expiresAt: Date): Result<void, ValidationError> {
    if (priceKobo <= 0) {
      return Result.fail(
        new ValidationError('CreditPackage', 'Promotional price must be positive')
      )
    }

    if (expiresAt <= new Date()) {
      return Result.fail(
        new ValidationError('CreditPackage', 'Promotional expiration must be in the future')
      )
    }

    this._promotionalPriceKobo = priceKobo
    this._promotionalExpiresAt = expiresAt
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      CreditPackageUpdatedEvent.create(
        this.id,
        this.version,
        { promotionalPriceKobo: priceKobo },
        this._auditInfo.updatedBy
      )
    )

    return Result.ok(undefined)
  }

  /**
   * Remove promotional pricing
   */
  removePromotionalPrice(): Result<void> {
    if (!this._promotionalPriceKobo) {
      return Result.ok(undefined) // Already removed
    }

    this._promotionalPriceKobo = undefined
    this._promotionalExpiresAt = undefined
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      CreditPackageUpdatedEvent.create(
        this.id,
        this.version,
        {},
        this._auditInfo.updatedBy
      )
    )

    return Result.ok(undefined)
  }

  // ============================================================================
  // Factory Methods
  // ============================================================================

  /**
   * Create a new credit package
   */
  static create(props: CreateCreditPackageProps): Result<CreditPackage, ValidationError> {
    // Validate credits
    if (props.credits <= 0) {
      return Result.fail(
        new ValidationError('CreditPackage', 'Credits must be positive')
      )
    }

    // Validate price
    if (props.priceKobo <= 0) {
      return Result.fail(
        new ValidationError('CreditPackage', 'Price must be positive')
      )
    }

    // Validate bulk discount
    const bulkDiscount = props.bulkDiscountPercentage ?? 0
    if (bulkDiscount < 0 || bulkDiscount > 100) {
      return Result.fail(
        new ValidationError('CreditPackage', 'Bulk discount must be between 0 and 100')
      )
    }

    // Validate promotional price
    if (props.promotionalPriceKobo !== undefined) {
      if (props.promotionalPriceKobo <= 0) {
        return Result.fail(
          new ValidationError('CreditPackage', 'Promotional price must be positive')
        )
      }

      if (!props.promotionalExpiresAt || props.promotionalExpiresAt <= new Date()) {
        return Result.fail(
          new ValidationError('CreditPackage', 'Promotional expiration must be in the future')
        )
      }
    }

    const id = CreditPackageId.generate()
    const auditInfo = createAuditInfo()

    const creditPackage = new CreditPackage(
      id,
      props.name,
      props.credits,
      props.priceKobo,
      [...props.features],
      true, // isActive (default to active)
      bulkDiscount,
      props.promotionalPriceKobo,
      props.promotionalExpiresAt,
      auditInfo,
      0 // version
    )

    // Emit CreditPackageCreatedEvent
    creditPackage.addDomainEvent(
      CreditPackageCreatedEvent.create(
        id,
        0,
        props.name,
        props.credits,
        props.priceKobo,
        auditInfo.createdBy
      )
    )

    return Result.ok(creditPackage)
  }

  /**
   * Reconstitute from persistence
   */
  static reconstitute(props: ReconstitutedCreditPackageProps): CreditPackage {
    return new CreditPackage(
      props.id,
      props.name,
      props.credits,
      props.priceKobo,
      [...props.features],
      props.isActive,
      props.bulkDiscountPercentage,
      props.promotionalPriceKobo,
      props.promotionalExpiresAt,
      props.auditInfo,
      props.version
    )
  }
}

