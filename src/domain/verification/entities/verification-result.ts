/**
 * VerificationResult Entity
 *
 * Represents the result of a single verification step.
 * Each tier produces one or more results.
 */

import { Entity, EntityId } from '@/domain/shared/entities/entity'
import { TrustScore } from '@/domain/shared/value-objects/trust-score'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export type VerificationStepType =
  | 'ai_analysis'
  | 'bank_statement_fetch'
  | 'bank_balance_check'
  | 'bank_transaction_analysis'
  | 'bvn_verification'
  | 'nin_verification'
  | 'identity_matching'
  | 'fraud_check'

interface VerificationResultProps {
  id: EntityId
  stepType: VerificationStepType
  success: boolean
  confidence: TrustScore
  rawData?: Record<string, unknown>
  errorMessage?: string
  executedAt: Date
  durationMs: number
}

export class VerificationResult extends Entity<EntityId> {
  private readonly _stepType: VerificationStepType
  private readonly _success: boolean
  private readonly _confidence: TrustScore
  private readonly _rawData?: Record<string, unknown>
  private readonly _errorMessage?: string
  private readonly _executedAt: Date
  private readonly _durationMs: number

  private constructor(props: VerificationResultProps) {
    super(props.id)
    this._stepType = props.stepType
    this._success = props.success
    this._confidence = props.confidence
    this._rawData = props.rawData
    this._errorMessage = props.errorMessage
    this._executedAt = props.executedAt
    this._durationMs = props.durationMs
  }

  // Getters
  get stepType(): VerificationStepType {
    return this._stepType
  }

  get success(): boolean {
    return this._success
  }

  get confidence(): TrustScore {
    return this._confidence
  }

  get rawData(): Record<string, unknown> | undefined {
    return this._rawData ? { ...this._rawData } : undefined
  }

  get errorMessage(): string | undefined {
    return this._errorMessage
  }

  get executedAt(): Date {
    return this._executedAt
  }

  get durationMs(): number {
    return this._durationMs
  }

  /**
   * Check if this result is from AI analysis
   */
  isAIResult(): boolean {
    return this._stepType === 'ai_analysis'
  }

  /**
   * Check if this result is from bank verification
   */
  isBankResult(): boolean {
    return this._stepType.startsWith('bank_')
  }

  /**
   * Check if this result is from identity verification
   */
  isIdentityResult(): boolean {
    return (
      this._stepType === 'bvn_verification' ||
      this._stepType === 'nin_verification' ||
      this._stepType === 'identity_matching'
    )
  }

  /**
   * Create with validation (returns Result)
   */
  static create(props: {
    stepType: VerificationStepType
    success: boolean
    confidence: TrustScore
    rawData?: Record<string, unknown>
    errorMessage?: string
    durationMs?: number
  }): Result<VerificationResult, ValidationError> {
    if (!props.stepType) {
      return Result.fail(new ValidationError('Step type is required', 'stepType'))
    }

    return Result.ok(
      new VerificationResult({
        id: EntityId.generate(),
        stepType: props.stepType,
        success: props.success,
        confidence: props.confidence,
        rawData: props.rawData,
        errorMessage: props.errorMessage,
        executedAt: new Date(),
        durationMs: props.durationMs ?? 0,
      })
    )
  }

  /**
   * Create a successful result
   */
  static success(
    stepType: VerificationStepType,
    confidence: TrustScore,
    rawData?: Record<string, unknown>,
    durationMs = 0
  ): VerificationResult {
    return new VerificationResult({
      id: EntityId.generate(),
      stepType,
      success: true,
      confidence,
      rawData,
      executedAt: new Date(),
      durationMs,
    })
  }

  /**
   * Create a failed result
   */
  static failure(
    stepType: VerificationStepType,
    errorMessage: string,
    durationMs = 0
  ): VerificationResult {
    return new VerificationResult({
      id: EntityId.generate(),
      stepType,
      success: false,
      confidence: TrustScore.zero(),
      errorMessage,
      executedAt: new Date(),
      durationMs,
    })
  }

  /**
   * Reconstitute from persistence
   */
  static reconstitute(props: VerificationResultProps): VerificationResult {
    return new VerificationResult(props)
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      stepType: this._stepType,
      success: this._success,
      confidence: this._confidence.value,
      errorMessage: this._errorMessage,
      executedAt: this._executedAt.toISOString(),
      durationMs: this._durationMs,
    }
  }
}
