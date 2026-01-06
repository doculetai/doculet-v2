/**
 * FinancialProfile Value Object
 *
 * Represents a student's financial information for funding purposes.
 * Tracks target amounts, verified funds, proof documents, and sponsorships.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

interface ProofDocument {
  readonly documentId: string
  readonly type: 'bank_statement' | 'proof_of_funds' | 'sponsorship_letter' | 'tax_return' | 'other'
  readonly verifiedAt: Date | null
  readonly amount: number | null
  readonly currency: string
}

interface FinancialProfileProps {
  targetAmount: number
  verifiedAmount: number
  currency: string
  proofDocuments: readonly ProofDocument[]
  sponsorshipIds: readonly string[]
}

const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP', 'NGN', 'CAD', 'AUD'] as const
type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number]

export class FinancialProfile {
  private readonly _targetAmount: number
  private readonly _verifiedAmount: number
  private readonly _currency: string
  private readonly _proofDocuments: readonly ProofDocument[]
  private readonly _sponsorshipIds: readonly string[]

  private constructor(props: FinancialProfileProps) {
    this._targetAmount = props.targetAmount
    this._verifiedAmount = props.verifiedAmount
    this._currency = props.currency
    this._proofDocuments = props.proofDocuments
    this._sponsorshipIds = props.sponsorshipIds
  }

  get targetAmount(): number {
    return this._targetAmount
  }

  get verifiedAmount(): number {
    return this._verifiedAmount
  }

  get currency(): string {
    return this._currency
  }

  get proofDocuments(): readonly ProofDocument[] {
    return this._proofDocuments
  }

  get sponsorshipIds(): readonly string[] {
    return this._sponsorshipIds
  }

  /**
   * Get the funding gap (target - verified)
   */
  get fundingGap(): number {
    return Math.max(0, this._targetAmount - this._verifiedAmount)
  }

  /**
   * Get funding progress as a percentage (0-100)
   */
  get fundingProgress(): number {
    if (this._targetAmount === 0) {
      return 100
    }
    return Math.min(100, Math.round((this._verifiedAmount / this._targetAmount) * 100))
  }

  /**
   * Check if funding is complete
   */
  get isFullyFunded(): boolean {
    return this._verifiedAmount >= this._targetAmount
  }

  /**
   * Get count of verified documents
   */
  get verifiedDocumentCount(): number {
    return this._proofDocuments.filter((doc) => doc.verifiedAt !== null).length
  }

  /**
   * Get count of pending documents
   */
  get pendingDocumentCount(): number {
    return this._proofDocuments.filter((doc) => doc.verifiedAt === null).length
  }

  /**
   * Create a new FinancialProfile
   */
  static create(props: {
    targetAmount: number
    verifiedAmount?: number
    currency: string
    proofDocuments?: readonly ProofDocument[]
    sponsorshipIds?: readonly string[]
  }): Result<FinancialProfile, ValidationError> {
    // Validate target amount
    if (props.targetAmount === undefined || props.targetAmount === null) {
      return Result.fail(new ValidationError('Target amount is required', 'targetAmount'))
    }

    if (typeof props.targetAmount !== 'number' || props.targetAmount < 0) {
      return Result.fail(
        new ValidationError('Target amount must be a non-negative number', 'targetAmount')
      )
    }

    // Validate verified amount
    const verifiedAmount = props.verifiedAmount ?? 0
    if (typeof verifiedAmount !== 'number' || verifiedAmount < 0) {
      return Result.fail(
        new ValidationError('Verified amount must be a non-negative number', 'verifiedAmount')
      )
    }

    // Validate currency
    if (!props.currency || typeof props.currency !== 'string') {
      return Result.fail(new ValidationError('Currency is required', 'currency'))
    }

    const normalizedCurrency = props.currency.toUpperCase().trim()
    if (!SUPPORTED_CURRENCIES.includes(normalizedCurrency as SupportedCurrency)) {
      return Result.fail(
        new ValidationError(
          `Invalid currency: ${props.currency}. Supported: ${SUPPORTED_CURRENCIES.join(', ')}`,
          'currency'
        )
      )
    }

    // Validate proof documents
    const proofDocuments = props.proofDocuments ?? []
    for (const doc of proofDocuments) {
      if (!doc.documentId || typeof doc.documentId !== 'string') {
        return Result.fail(
          new ValidationError('Each proof document must have a valid documentId', 'proofDocuments')
        )
      }
      if (doc.amount !== null && (typeof doc.amount !== 'number' || doc.amount < 0)) {
        return Result.fail(
          new ValidationError('Document amount must be a non-negative number', 'proofDocuments')
        )
      }
    }

    // Validate sponsorship IDs
    const sponsorshipIds = props.sponsorshipIds ?? []
    for (const id of sponsorshipIds) {
      if (!id || typeof id !== 'string') {
        return Result.fail(
          new ValidationError('Each sponsorship ID must be a valid string', 'sponsorshipIds')
        )
      }
    }

    return Result.ok(
      new FinancialProfile({
        targetAmount: props.targetAmount,
        verifiedAmount,
        currency: normalizedCurrency,
        proofDocuments,
        sponsorshipIds,
      })
    )
  }

  /**
   * Create from trusted source (database)
   */
  static fromTrusted(props: FinancialProfileProps): FinancialProfile {
    return new FinancialProfile(props)
  }

  /**
   * Create an empty financial profile
   */
  static empty(currency: string = 'USD'): FinancialProfile {
    return new FinancialProfile({
      targetAmount: 0,
      verifiedAmount: 0,
      currency,
      proofDocuments: [],
      sponsorshipIds: [],
    })
  }

  /**
   * Create a new profile with updated target amount
   */
  withTargetAmount(targetAmount: number): Result<FinancialProfile, ValidationError> {
    return FinancialProfile.create({
      targetAmount,
      verifiedAmount: this._verifiedAmount,
      currency: this._currency,
      proofDocuments: this._proofDocuments,
      sponsorshipIds: this._sponsorshipIds,
    })
  }

  /**
   * Create a new profile with updated verified amount
   */
  withVerifiedAmount(verifiedAmount: number): Result<FinancialProfile, ValidationError> {
    return FinancialProfile.create({
      targetAmount: this._targetAmount,
      verifiedAmount,
      currency: this._currency,
      proofDocuments: this._proofDocuments,
      sponsorshipIds: this._sponsorshipIds,
    })
  }

  /**
   * Create a new profile with an added proof document
   */
  withAddedDocument(document: ProofDocument): Result<FinancialProfile, ValidationError> {
    return FinancialProfile.create({
      targetAmount: this._targetAmount,
      verifiedAmount: this._verifiedAmount,
      currency: this._currency,
      proofDocuments: [...this._proofDocuments, document],
      sponsorshipIds: this._sponsorshipIds,
    })
  }

  /**
   * Create a new profile with a document removed
   */
  withRemovedDocument(documentId: string): FinancialProfile {
    return new FinancialProfile({
      targetAmount: this._targetAmount,
      verifiedAmount: this._verifiedAmount,
      currency: this._currency,
      proofDocuments: this._proofDocuments.filter((doc) => doc.documentId !== documentId),
      sponsorshipIds: this._sponsorshipIds,
    })
  }

  /**
   * Create a new profile with an added sponsorship
   */
  withAddedSponsorship(sponsorshipId: string): Result<FinancialProfile, ValidationError> {
    if (this._sponsorshipIds.includes(sponsorshipId)) {
      return Result.fail(
        new ValidationError('Sponsorship already exists in profile', 'sponsorshipId')
      )
    }

    return FinancialProfile.create({
      targetAmount: this._targetAmount,
      verifiedAmount: this._verifiedAmount,
      currency: this._currency,
      proofDocuments: this._proofDocuments,
      sponsorshipIds: [...this._sponsorshipIds, sponsorshipId],
    })
  }

  /**
   * Create a new profile with a sponsorship removed
   */
  withRemovedSponsorship(sponsorshipId: string): FinancialProfile {
    return new FinancialProfile({
      targetAmount: this._targetAmount,
      verifiedAmount: this._verifiedAmount,
      currency: this._currency,
      proofDocuments: this._proofDocuments,
      sponsorshipIds: this._sponsorshipIds.filter((id) => id !== sponsorshipId),
    })
  }

  /**
   * Check if profile has any sponsorships
   */
  hasSponsorships(): boolean {
    return this._sponsorshipIds.length > 0
  }

  /**
   * Check if profile has any proof documents
   */
  hasProofDocuments(): boolean {
    return this._proofDocuments.length > 0
  }

  /**
   * Check if all documents are verified
   */
  allDocumentsVerified(): boolean {
    if (this._proofDocuments.length === 0) {
      return false
    }
    return this._proofDocuments.every((doc) => doc.verifiedAt !== null)
  }

  /**
   * Get funding status label
   */
  getFundingStatus(): 'not_started' | 'in_progress' | 'nearly_complete' | 'complete' {
    const progress = this.fundingProgress
    if (progress === 0) return 'not_started'
    if (progress < 75) return 'in_progress'
    if (progress < 100) return 'nearly_complete'
    return 'complete'
  }

  equals(other: FinancialProfile): boolean {
    return (
      this._targetAmount === other._targetAmount &&
      this._verifiedAmount === other._verifiedAmount &&
      this._currency === other._currency &&
      this._proofDocuments.length === other._proofDocuments.length &&
      this._sponsorshipIds.length === other._sponsorshipIds.length &&
      this._proofDocuments.every((doc, i) => doc.documentId === other._proofDocuments[i]?.documentId) &&
      this._sponsorshipIds.every((id, i) => id === other._sponsorshipIds[i])
    )
  }

  toString(): string {
    return `${this._currency} ${this._verifiedAmount.toLocaleString()} / ${this._targetAmount.toLocaleString()} (${this.fundingProgress}%)`
  }

  toJSON(): {
    targetAmount: number
    verifiedAmount: number
    currency: string
    proofDocuments: readonly ProofDocument[]
    sponsorshipIds: readonly string[]
    fundingProgress: number
    fundingGap: number
    isFullyFunded: boolean
  } {
    return {
      targetAmount: this._targetAmount,
      verifiedAmount: this._verifiedAmount,
      currency: this._currency,
      proofDocuments: this._proofDocuments,
      sponsorshipIds: this._sponsorshipIds,
      fundingProgress: this.fundingProgress,
      fundingGap: this.fundingGap,
      isFullyFunded: this.isFullyFunded,
    }
  }
}

export type { ProofDocument, SupportedCurrency }
export { SUPPORTED_CURRENCIES }
