/**
 * IdentityVerification Aggregate Root
 *
 * Manages identity verification workflow for Nigerian users.
 * Coordinates BVN/NIN verification via Dojah API and face matching.
 */

import { AggregateRoot } from '@/domain/shared/entities'
import { Result } from '@/domain/shared/types'
import { BVN, NIN } from '@/domain/shared/value-objects'
import { ValidationError, GenericDomainError, ErrorCodes } from '@/domain/shared/errors'
import {
  IdentityVerificationId,
  IdentityVerificationStatus,
  IdentityVerificationType,
  NameMatchResult,
} from '../value-objects'
import type { IdentityVerificationStatusType } from '../value-objects/verification-status'
import type { IdentityVerificationTypeValue } from '../value-objects/verification-type'
import {
  IdentityVerificationRequestedEvent,
  IdentityVerificationStartedEvent,
  BVNVerifiedEvent,
  NINVerifiedEvent,
  FaceVerifiedEvent,
  IdentityVerificationCompletedEvent,
  IdentityVerificationFailedEvent,
  IdentityVerificationExpiredEvent,
  IdentityVerificationRetriedEvent,
} from '../events'

/**
 * BVN verification result data
 */
export interface BVNVerificationResult {
  verified: boolean
  nameMatch: NameMatchResult
  verifiedName: string
  dateOfBirth?: string
  phoneNumber?: string
  photoUrl?: string
  apiResponseId?: string
}

/**
 * NIN verification result data
 */
export interface NINVerificationResult {
  verified: boolean
  nameMatch: NameMatchResult
  verifiedName: string
  dateOfBirth?: string
  gender?: string
  photoUrl?: string
  apiResponseId?: string
}

/**
 * Face verification result data
 */
export interface FaceVerificationResult {
  verified: boolean
  livenessScore: number
  faceMatchScore?: number
  matchedAgainst?: 'bvn' | 'nin'
  apiResponseId?: string
}

/**
 * Failure details
 */
export interface FailureDetails {
  reason: string
  code?: string
  failedStep?: 'bvn' | 'nin' | 'face' | 'api_error'
  timestamp: Date
  canRetry: boolean
}

/**
 * State for persistence
 */
export interface IdentityVerificationState {
  id: string
  version: number
  createdAt: Date
  updatedAt: Date
  userId: string
  verificationType: IdentityVerificationTypeValue
  status: IdentityVerificationStatusType
  providedName: string
  bvn?: string
  nin?: string
  bvnResult?: BVNVerificationResult
  ninResult?: NINVerificationResult
  faceResult?: FaceVerificationResult
  overallScore?: number
  failureDetails?: FailureDetails
  attemptCount: number
  expiresAt?: Date
  completedAt?: Date
}

/**
 * Props for creating a new verification
 */
interface CreateVerificationProps {
  id?: IdentityVerificationId
  userId: string
  verificationType: IdentityVerificationType
  providedName: string
  bvn?: BVN
  nin?: NIN
  expiresInMinutes?: number
}

/**
 * Session expiry time (30 minutes default)
 */
const DEFAULT_EXPIRY_MINUTES = 30

/**
 * IdentityVerification Aggregate Root
 */
export class IdentityVerification extends AggregateRoot<IdentityVerificationId> {
  private _userId: string
  private _verificationType: IdentityVerificationType
  private _status: IdentityVerificationStatus
  private _providedName: string
  private _bvn?: BVN
  private _nin?: NIN
  private _bvnResult?: BVNVerificationResult
  private _ninResult?: NINVerificationResult
  private _faceResult?: FaceVerificationResult
  private _overallScore?: number
  private _failureDetails?: FailureDetails
  private _attemptCount: number
  private _expiresAt?: Date
  private _completedAt?: Date
  private _createdAt: Date
  private _updatedAt: Date

  private constructor(
    id: IdentityVerificationId,
    userId: string,
    verificationType: IdentityVerificationType,
    status: IdentityVerificationStatus,
    providedName: string,
    attemptCount: number,
    version: number,
    createdAt: Date,
    updatedAt: Date,
    options?: {
      bvn?: BVN
      nin?: NIN
      bvnResult?: BVNVerificationResult
      ninResult?: NINVerificationResult
      faceResult?: FaceVerificationResult
      overallScore?: number
      failureDetails?: FailureDetails
      expiresAt?: Date
      completedAt?: Date
    }
  ) {
    super(id, version)
    this._userId = userId
    this._verificationType = verificationType
    this._status = status
    this._providedName = providedName
    this._attemptCount = attemptCount
    this._createdAt = createdAt
    this._updatedAt = updatedAt
    this._bvn = options?.bvn
    this._nin = options?.nin
    this._bvnResult = options?.bvnResult
    this._ninResult = options?.ninResult
    this._faceResult = options?.faceResult
    this._overallScore = options?.overallScore
    this._failureDetails = options?.failureDetails
    this._expiresAt = options?.expiresAt
    this._completedAt = options?.completedAt
  }

  // ============ Aggregate Type ============

  protected get aggregateType(): string {
    return 'IdentityVerification'
  }

  // ============ Getters ============

  get userId(): string {
    return this._userId
  }

  get verificationType(): IdentityVerificationType {
    return this._verificationType
  }

  get status(): IdentityVerificationStatus {
    return this._status
  }

  get providedName(): string {
    return this._providedName
  }

  get bvn(): BVN | undefined {
    return this._bvn
  }

  get nin(): NIN | undefined {
    return this._nin
  }

  get bvnResult(): BVNVerificationResult | undefined {
    return this._bvnResult ? { ...this._bvnResult } : undefined
  }

  get ninResult(): NINVerificationResult | undefined {
    return this._ninResult ? { ...this._ninResult } : undefined
  }

  get faceResult(): FaceVerificationResult | undefined {
    return this._faceResult ? { ...this._faceResult } : undefined
  }

  get overallScore(): number | undefined {
    return this._overallScore
  }

  get failureDetails(): FailureDetails | undefined {
    return this._failureDetails ? { ...this._failureDetails } : undefined
  }

  get attemptCount(): number {
    return this._attemptCount
  }

  get expiresAt(): Date | undefined {
    return this._expiresAt
  }

  get completedAt(): Date | undefined {
    return this._completedAt
  }

  get createdAt(): Date {
    return this._createdAt
  }

  get updatedAt(): Date {
    return this._updatedAt
  }

  get isExpired(): boolean {
    if (!this._expiresAt) return false
    return new Date() > this._expiresAt
  }

  get isComplete(): boolean {
    return this._status.isCompleted()
  }

  get isFailed(): boolean {
    return this._status.isFailed()
  }

  get verifiedName(): string | undefined {
    return this._bvnResult?.verifiedName ?? this._ninResult?.verifiedName
  }

  // ============ Factory Methods ============

  /**
   * Create a new identity verification request
   */
  static create(props: CreateVerificationProps): Result<IdentityVerification, ValidationError> {
    const id = props.id ?? IdentityVerificationId.generate()
    const now = new Date()

    // Validate required fields based on verification type
    if (props.verificationType.requiresBVN && !props.bvn) {
      return Result.fail(
        new ValidationError('BVN is required for this verification type', 'bvn')
      )
    }

    if (props.verificationType.requiresNIN && !props.nin) {
      return Result.fail(
        new ValidationError('NIN is required for this verification type', 'nin')
      )
    }

    if (!props.providedName || !props.providedName.trim()) {
      return Result.fail(new ValidationError('Name is required', 'providedName'))
    }

    // Calculate expiry
    const expiryMinutes = props.expiresInMinutes ?? DEFAULT_EXPIRY_MINUTES
    const expiresAt = new Date(now.getTime() + expiryMinutes * 60 * 1000)

    const verification = new IdentityVerification(
      id,
      props.userId,
      props.verificationType,
      IdentityVerificationStatus.pending(),
      props.providedName.trim(),
      1,
      1,
      now,
      now,
      {
        bvn: props.bvn,
        nin: props.nin,
        expiresAt,
      }
    )

    // Raise event
    verification.addDomainEvent(
      new IdentityVerificationRequestedEvent({
        aggregateId: id.value,
        aggregateType: 'IdentityVerification',
        version: verification.version,
        userId: props.userId,
        verificationType: props.verificationType.value,
        hasBVN: !!props.bvn,
        hasNIN: !!props.nin,
      })
    )

    return Result.ok(verification)
  }

  /**
   * Reconstitute from persistence
   */
  static fromState(state: IdentityVerificationState): Result<IdentityVerification, ValidationError> {
    const typeResult = IdentityVerificationType.create(state.verificationType)
    if (!Result.isOk(typeResult)) {
      return Result.fail(typeResult.error)
    }

    const statusResult = IdentityVerificationStatus.create(state.status)
    if (!Result.isOk(statusResult)) {
      return Result.fail(statusResult.error)
    }

    // Parse optional BVN and NIN
    const bvn = state.bvn ? BVN.fromTrusted(state.bvn) : undefined
    const nin = state.nin ? NIN.fromTrusted(state.nin) : undefined

    const verification = new IdentityVerification(
      IdentityVerificationId.fromTrusted(state.id),
      state.userId,
      typeResult.value,
      statusResult.value,
      state.providedName,
      state.attemptCount,
      state.version,
      state.createdAt,
      state.updatedAt,
      {
        bvn,
        nin,
        bvnResult: state.bvnResult,
        ninResult: state.ninResult,
        faceResult: state.faceResult,
        overallScore: state.overallScore,
        failureDetails: state.failureDetails,
        expiresAt: state.expiresAt,
        completedAt: state.completedAt,
      }
    )

    return Result.ok(verification)
  }

  // ============ Commands ============

  /**
   * Start verification processing
   */
  startVerification(apiProvider: string = 'dojah'): Result<void, GenericDomainError> {
    if (this.isExpired) {
      this.markExpired()
      return Result.fail(
        new GenericDomainError('IdentityVerification', 'Session expired', ErrorCodes.DOCUMENT_EXPIRED)
      )
    }

    const transitionResult = this._status.transitionTo(IdentityVerificationStatus.inProgress())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(
        new GenericDomainError(
          'IdentityVerification',
          transitionResult.error.message,
          ErrorCodes.INVALID_STATE_TRANSITION
        )
      )
    }

    this._status = transitionResult.value
    this.touch()

    this.addDomainEvent(
      new IdentityVerificationStartedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        userId: this._userId,
        verificationType: this._verificationType.value,
        apiProvider,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Record BVN verification result
   */
  recordBVNResult(result: BVNVerificationResult): Result<void, GenericDomainError> {
    if (this.isExpired) {
      this.markExpired()
      return Result.fail(
        new GenericDomainError('IdentityVerification', 'Session expired', ErrorCodes.DOCUMENT_EXPIRED)
      )
    }

    if (!this._status.isInProgress() && !this._status.isNinVerified()) {
      return Result.fail(
        new GenericDomainError(
          'IdentityVerification',
          'Cannot record BVN result in current status',
          ErrorCodes.INVALID_STATE_TRANSITION
        )
      )
    }

    this._bvnResult = result

    if (result.verified) {
      this._status = IdentityVerificationStatus.bvnVerified()

      this.addDomainEvent(
        new BVNVerifiedEvent({
          aggregateId: this._id.value,
          aggregateType: this.aggregateType,
          version: this.version,
          userId: this._userId,
          maskedBVN: this._bvn?.masked ?? '***',
          nameMatchScore: result.nameMatch.similarityScore,
          nameMatchLevel: result.nameMatch.matchLevel,
          verifiedName: result.verifiedName,
          dateOfBirth: result.dateOfBirth,
          phoneNumber: result.phoneNumber,
        })
      )

      this.checkCompletion()
    } else {
      this.fail({
        reason: 'BVN verification failed',
        failedStep: 'bvn',
        canRetry: true,
      })
    }

    this.touch()
    return Result.ok(undefined)
  }

  /**
   * Record NIN verification result
   */
  recordNINResult(result: NINVerificationResult): Result<void, GenericDomainError> {
    if (this.isExpired) {
      this.markExpired()
      return Result.fail(
        new GenericDomainError('IdentityVerification', 'Session expired', ErrorCodes.DOCUMENT_EXPIRED)
      )
    }

    if (!this._status.isInProgress() && !this._status.isBvnVerified()) {
      return Result.fail(
        new GenericDomainError(
          'IdentityVerification',
          'Cannot record NIN result in current status',
          ErrorCodes.INVALID_STATE_TRANSITION
        )
      )
    }

    this._ninResult = result

    if (result.verified) {
      this._status = IdentityVerificationStatus.ninVerified()

      this.addDomainEvent(
        new NINVerifiedEvent({
          aggregateId: this._id.value,
          aggregateType: this.aggregateType,
          version: this.version,
          userId: this._userId,
          maskedNIN: this._nin?.masked ?? '***',
          nameMatchScore: result.nameMatch.similarityScore,
          nameMatchLevel: result.nameMatch.matchLevel,
          verifiedName: result.verifiedName,
          dateOfBirth: result.dateOfBirth,
          gender: result.gender,
          photoUrl: result.photoUrl,
        })
      )

      this.checkCompletion()
    } else {
      this.fail({
        reason: 'NIN verification failed',
        failedStep: 'nin',
        canRetry: true,
      })
    }

    this.touch()
    return Result.ok(undefined)
  }

  /**
   * Record face verification result
   */
  recordFaceResult(result: FaceVerificationResult): Result<void, GenericDomainError> {
    if (this.isExpired) {
      this.markExpired()
      return Result.fail(
        new GenericDomainError('IdentityVerification', 'Session expired', ErrorCodes.DOCUMENT_EXPIRED)
      )
    }

    if (!this._status.isBvnVerified() && !this._status.isNinVerified()) {
      return Result.fail(
        new GenericDomainError(
          'IdentityVerification',
          'ID verification required before face verification',
          ErrorCodes.INVALID_STATE_TRANSITION
        )
      )
    }

    this._faceResult = result

    if (result.verified) {
      this._status = IdentityVerificationStatus.faceVerified()

      this.addDomainEvent(
        new FaceVerifiedEvent({
          aggregateId: this._id.value,
          aggregateType: this.aggregateType,
          version: this.version,
          userId: this._userId,
          livenessScore: result.livenessScore,
          faceMatchScore: result.faceMatchScore,
          matchedAgainst: result.matchedAgainst,
        })
      )

      this.checkCompletion()
    } else {
      this.fail({
        reason: 'Face verification failed',
        failedStep: 'face',
        canRetry: true,
      })
    }

    this.touch()
    return Result.ok(undefined)
  }

  /**
   * Mark verification as failed
   */
  fail(details: Omit<FailureDetails, 'timestamp'>): void {
    this._status = IdentityVerificationStatus.failed()
    this._failureDetails = {
      ...details,
      timestamp: new Date(),
    }

    this.addDomainEvent(
      new IdentityVerificationFailedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        userId: this._userId,
        verificationType: this._verificationType.value,
        failureReason: details.reason,
        failureCode: details.code,
        failedStep: details.failedStep,
        canRetry: details.canRetry,
      })
    )

    this.touch()
  }

  /**
   * Retry verification
   */
  retry(): Result<void, GenericDomainError> {
    if (!this._status.canRetry) {
      return Result.fail(
        new GenericDomainError(
          'IdentityVerification',
          'Cannot retry in current status',
          ErrorCodes.INVALID_STATE_TRANSITION
        )
      )
    }

    const previousReason = this._failureDetails?.reason

    this._status = IdentityVerificationStatus.pending()
    this._failureDetails = undefined
    this._attemptCount++

    // Extend expiry
    this._expiresAt = new Date(Date.now() + DEFAULT_EXPIRY_MINUTES * 60 * 1000)

    this.addDomainEvent(
      new IdentityVerificationRetriedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        userId: this._userId,
        verificationType: this._verificationType.value,
        attemptNumber: this._attemptCount,
        previousFailureReason: previousReason,
      })
    )

    this.touch()
    return Result.ok(undefined)
  }

  // ============ Private Methods ============

  private touch(): void {
    this._updatedAt = new Date()
  }

  private markExpired(): void {
    const previousStatus = this._status.value
    this._status = IdentityVerificationStatus.expired()

    this.addDomainEvent(
      new IdentityVerificationExpiredEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        userId: this._userId,
        verificationType: this._verificationType.value,
        startedAt: this._createdAt,
        expiredAt: new Date(),
        lastStatus: previousStatus,
      })
    )

    this.touch()
  }

  private checkCompletion(): void {
    const requiresBVN = this._verificationType.requiresBVN
    const requiresNIN = this._verificationType.requiresNIN
    const requiresFace = this._verificationType.requiresFace

    const bvnOk = !requiresBVN || this._bvnResult?.verified
    const ninOk = !requiresNIN || this._ninResult?.verified
    const faceOk = !requiresFace || this._faceResult?.verified

    if (bvnOk && ninOk && faceOk) {
      this.complete()
    }
  }

  private complete(): void {
    this._status = IdentityVerificationStatus.completed()
    this._completedAt = new Date()
    this._overallScore = this.calculateOverallScore()

    this.addDomainEvent(
      new IdentityVerificationCompletedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        userId: this._userId,
        verificationType: this._verificationType.value,
        overallScore: this._overallScore,
        bvnVerified: this._bvnResult?.verified ?? false,
        ninVerified: this._ninResult?.verified ?? false,
        faceVerified: this._faceResult?.verified ?? false,
        verifiedName: this.verifiedName ?? this._providedName,
        completedAt: this._completedAt,
      })
    )
  }

  private calculateOverallScore(): number {
    const scores: number[] = []

    if (this._bvnResult?.verified) {
      scores.push(this._bvnResult.nameMatch.similarityScore)
    }
    if (this._ninResult?.verified) {
      scores.push(this._ninResult.nameMatch.similarityScore)
    }
    if (this._faceResult?.verified) {
      scores.push(this._faceResult.livenessScore)
      if (this._faceResult.faceMatchScore) {
        scores.push(this._faceResult.faceMatchScore)
      }
    }

    if (scores.length === 0) return 0
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
  }

  // ============ Serialization ============

  toState(): IdentityVerificationState {
    return {
      id: this._id.value,
      version: this.version,
      createdAt: this._createdAt,
      updatedAt: this._updatedAt,
      userId: this._userId,
      verificationType: this._verificationType.value,
      status: this._status.value,
      providedName: this._providedName,
      bvn: this._bvn?.value,
      nin: this._nin?.value,
      bvnResult: this._bvnResult,
      ninResult: this._ninResult,
      faceResult: this._faceResult,
      overallScore: this._overallScore,
      failureDetails: this._failureDetails,
      attemptCount: this._attemptCount,
      expiresAt: this._expiresAt,
      completedAt: this._completedAt,
    }
  }
}
