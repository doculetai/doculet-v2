/**
 * CombinedVerification Aggregate Root
 *
 * Manages the lifecycle of combined financial verification that aggregates
 * student and sponsor documents with Mono-linked bank balances.
 *
 * Invariants:
 * - All parties must have verified documents before certificate generation
 * - Status transitions must follow the state machine
 * - IPEDS comparison only allowed in requirement_based mode
 */

import {
  AggregateRoot,
  type AuditInfo,
  createAuditInfo,
  updateAuditInfo,
} from '@/domain/shared/entities/aggregate-root'
import { Result } from '@/domain/shared/types'
import { InvalidStateTransitionError, ValidationError } from '@/domain/shared/errors'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { CombinedVerificationId } from '../value-objects/combined-verification-id'
import { VerificationMode } from '../value-objects/verification-mode'
import { CombinedVerificationStatus } from '../value-objects/combined-verification-status'
import {
  CombinedVerificationCreatedEvent,
  MonoBalanceIncludedEvent,
  MonoBalanceExcludedEvent,
  IPEDSComparisonPerformedEvent,
  CombinedCertificateGeneratedEvent,
  CombinedVerificationStatusChangedEvent,
} from '../events/combined-verification-events'

// ============================================================================
// Types
// ============================================================================

interface CreateCombinedVerificationProps {
  studentId: UserId
  verificationMode: VerificationMode
  universityIpedsId?: string
  universityName?: string
}

interface ReconstituteCombinedVerificationProps {
  id: CombinedVerificationId
  studentId: UserId
  verificationMode: VerificationMode
  status: CombinedVerificationStatus
  universityIpedsId?: string
  universityName?: string
  ipedsRequiredCOACents?: number
  studentDocumentsCents: number
  studentMonoBalanceCents: number
  studentMonoIncluded: boolean
  sponsorDocumentsCents: number
  sponsorMonoBalanceCents: number
  totalVerifiedCents: number
  studentTier: 'document' | 'bank_confirmed' | 'mixed'
  sponsorTiers: Array<{ sponsorId: string; tier: 'document' | 'bank_confirmed' | 'mixed' }>
  ipedsComparison?: {
    requiredCOACents: number
    sufficiency: 'sufficient' | 'insufficient'
    gapCents: number
    coveragePercent: number
  }
  certificateId?: string
  certificateUrl?: string
  certificateGeneratedAt?: Date
  partiesIncluded: Array<{ type: 'student' | 'sponsor'; id: string; name: string }>
  documentsIncluded: string[]
  monoAccountsIncluded: string[]
  audit: AuditInfo
  version: number
}

// ============================================================================
// Aggregate
// ============================================================================

export class CombinedVerification extends AggregateRoot<CombinedVerificationId> {
  private _studentId: UserId
  private _verificationMode: VerificationMode
  private _status: CombinedVerificationStatus
  private _universityIpedsId?: string
  private _universityName?: string
  private _ipedsRequiredCOACents?: number
  private _studentDocumentsCents: number
  private _studentMonoBalanceCents: number
  private _studentMonoIncluded: boolean
  private _sponsorDocumentsCents: number
  private _sponsorMonoBalanceCents: number
  private _totalVerifiedCents: number
  private _studentTier: 'document' | 'bank_confirmed' | 'mixed'
  private _sponsorTiers: Array<{ sponsorId: string; tier: 'document' | 'bank_confirmed' | 'mixed' }>
  private _ipedsComparison?: {
    requiredCOACents: number
    sufficiency: 'sufficient' | 'insufficient'
    gapCents: number
    coveragePercent: number
  }
  private _certificateId?: string
  private _certificateUrl?: string
  private _certificateGeneratedAt?: Date
  private _partiesIncluded: Array<{ type: 'student' | 'sponsor'; id: string; name: string }>
  private _documentsIncluded: string[]
  private _monoAccountsIncluded: string[]
  private _audit: AuditInfo

  private constructor(props: ReconstituteCombinedVerificationProps) {
    super(props.id, props.version)
    this._studentId = props.studentId
    this._verificationMode = props.verificationMode
    this._status = props.status
    this._universityIpedsId = props.universityIpedsId
    this._universityName = props.universityName
    this._ipedsRequiredCOACents = props.ipedsRequiredCOACents
    this._studentDocumentsCents = props.studentDocumentsCents
    this._studentMonoBalanceCents = props.studentMonoBalanceCents
    this._studentMonoIncluded = props.studentMonoIncluded
    this._sponsorDocumentsCents = props.sponsorDocumentsCents
    this._sponsorMonoBalanceCents = props.sponsorMonoBalanceCents
    this._totalVerifiedCents = props.totalVerifiedCents
    this._studentTier = props.studentTier
    this._sponsorTiers = props.sponsorTiers
    this._ipedsComparison = props.ipedsComparison
    this._certificateId = props.certificateId
    this._certificateUrl = props.certificateUrl
    this._certificateGeneratedAt = props.certificateGeneratedAt
    this._partiesIncluded = props.partiesIncluded
    this._documentsIncluded = props.documentsIncluded
    this._monoAccountsIncluded = props.monoAccountsIncluded
    this._audit = props.audit
  }

  protected get aggregateType(): string {
    return 'CombinedVerification'
  }

  // ─────────────────────────────────────────────────────────────
  // Getters
  // ─────────────────────────────────────────────────────────────

  get studentId(): UserId {
    return this._studentId
  }

  get verificationMode(): VerificationMode {
    return this._verificationMode
  }

  get status(): CombinedVerificationStatus {
    return this._status
  }

  get universityIpedsId(): string | undefined {
    return this._universityIpedsId
  }

  get totalVerifiedCents(): number {
    return this._totalVerifiedCents
  }

  get certificateId(): string | undefined {
    return this._certificateId
  }

  get canGenerateCertificate(): boolean {
    // Invariant: All parties must have verified documents
    const hasStudentDocuments = this._studentDocumentsCents > 0 || this._studentMonoBalanceCents > 0
    const hasSponsorDocuments = this._sponsorDocumentsCents > 0 || this._sponsorMonoBalanceCents > 0
    return hasStudentDocuments && hasSponsorDocuments && !this._certificateId
  }

  // ─────────────────────────────────────────────────────────────
  // Factory Methods
  // ─────────────────────────────────────────────────────────────

  /**
   * Create a new combined verification
   */
  static create(props: CreateCombinedVerificationProps): CombinedVerification {
    const verification = new CombinedVerification({
      id: CombinedVerificationId.generate(),
      studentId: props.studentId,
      verificationMode: props.verificationMode,
      status: CombinedVerificationStatus.PENDING,
      universityIpedsId: props.universityIpedsId,
      universityName: props.universityName,
      studentDocumentsCents: 0,
      studentMonoBalanceCents: 0,
      studentMonoIncluded: true,
      sponsorDocumentsCents: 0,
      sponsorMonoBalanceCents: 0,
      totalVerifiedCents: 0,
      studentTier: 'document',
      sponsorTiers: [],
      partiesIncluded: [],
      documentsIncluded: [],
      monoAccountsIncluded: [],
      audit: createAuditInfo(props.studentId.value),
      version: 0,
    })

    verification.addDomainEvent(
      new CombinedVerificationCreatedEvent({
        aggregateId: verification.id.value,
        aggregateType: 'CombinedVerification',
        version: 0,
        studentId: props.studentId.value,
        verificationMode: props.verificationMode.value,
        universityIpedsId: props.universityIpedsId,
      })
    )

    return verification
  }

  /**
   * Reconstitute from persistence
   */
  static reconstitute(props: ReconstituteCombinedVerificationProps): CombinedVerification {
    return new CombinedVerification(props)
  }

  // ─────────────────────────────────────────────────────────────
  // Commands (State-changing operations)
  // ─────────────────────────────────────────────────────────────

  /**
   * Update aggregated amounts from documents and Mono balances
   */
  updateAmounts(data: {
    studentDocumentsCents: number
    studentMonoBalanceCents: number
    sponsorDocumentsCents: number
    sponsorMonoBalanceCents: number
    studentTier: 'document' | 'bank_confirmed' | 'mixed'
    sponsorTiers: Array<{ sponsorId: string; tier: 'document' | 'bank_confirmed' | 'mixed' }>
    partiesIncluded: Array<{ type: 'student' | 'sponsor'; id: string; name: string }>
    documentsIncluded: string[]
    monoAccountsIncluded: string[]
  }): void {
    this._studentDocumentsCents = data.studentDocumentsCents
    this._studentMonoBalanceCents = data.studentMonoBalanceCents
    this._sponsorDocumentsCents = data.sponsorDocumentsCents
    this._sponsorMonoBalanceCents = data.sponsorMonoBalanceCents
    this._studentTier = data.studentTier
    this._sponsorTiers = data.sponsorTiers
    this._partiesIncluded = data.partiesIncluded
    this._documentsIncluded = data.documentsIncluded
    this._monoAccountsIncluded = data.monoAccountsIncluded

    // Recalculate total
    const studentTotal =
      this._studentDocumentsCents +
      (this._studentMonoIncluded ? this._studentMonoBalanceCents : 0)
    const sponsorTotal = this._sponsorDocumentsCents + this._sponsorMonoBalanceCents
    this._totalVerifiedCents = studentTotal + sponsorTotal

    // Update status based on completeness
    this.updateStatusFromAmounts()
    this._audit = updateAuditInfo(this._audit)
  }

  /**
   * Toggle Mono balance inclusion
   */
  toggleMonoInclusion(include: boolean): Result<void, ValidationError> {
    if (this._studentMonoIncluded === include) {
      return Result.ok(undefined) // No change
    }

    this._studentMonoIncluded = include

    // Recalculate total
    const studentTotal =
      this._studentDocumentsCents + (include ? this._studentMonoBalanceCents : 0)
    const sponsorTotal = this._sponsorDocumentsCents + this._sponsorMonoBalanceCents
    this._totalVerifiedCents = studentTotal + sponsorTotal

    // Emit event
    if (include) {
      this.addDomainEvent(
        new MonoBalanceIncludedEvent({
          aggregateId: this.id.value,
          aggregateType: 'CombinedVerification',
          version: this.version,
          studentId: this._studentId.value,
          totalMonoBalanceCents: this._studentMonoBalanceCents,
          accountCount: this._monoAccountsIncluded.length,
        })
      )
    } else {
      this.addDomainEvent(
        new MonoBalanceExcludedEvent({
          aggregateId: this.id.value,
          aggregateType: 'CombinedVerification',
          version: this.version,
          studentId: this._studentId.value,
        })
      )
    }

    this.updateStatusFromAmounts()
    this._audit = updateAuditInfo(this._audit)

    return Result.ok(undefined)
  }

  /**
   * Record IPEDS comparison result
   */
  recordIPEDSComparison(data: {
    requiredCOACents: number
    verifiedCents: number
    sufficiency: 'sufficient' | 'insufficient'
    gapCents: number
    coveragePercent: number
  }): Result<void, ValidationError> {
    // Invariant: IPEDS comparison only allowed in requirement_based mode
    if (!this._verificationMode.requiresIPEDS()) {
      return Result.fail(
        new ValidationError(
          'IPEDS comparison only allowed in requirement_based mode',
          'verificationMode'
        )
      )
    }

    this._ipedsRequiredCOACents = data.requiredCOACents
    this._ipedsComparison = {
      requiredCOACents: data.requiredCOACents,
      sufficiency: data.sufficiency,
      gapCents: data.gapCents,
      coveragePercent: data.coveragePercent,
    }

    this.addDomainEvent(
      new IPEDSComparisonPerformedEvent({
        aggregateId: this.id.value,
        aggregateType: 'CombinedVerification',
        version: this.version,
        studentId: this._studentId.value,
        universityIpedsId: this._universityIpedsId ?? '',
        requiredCOACents: data.requiredCOACents,
        verifiedCents: data.verifiedCents,
        sufficiency: data.sufficiency,
        gapCents: data.gapCents,
      })
    )

    this._audit = updateAuditInfo(this._audit)
    return Result.ok(undefined)
  }

  /**
   * Generate certificate
   */
  generateCertificate(
    certificateId: string,
    certificateUrl: string
  ): Result<void, ValidationError> {
    // Invariant: Cannot generate certificate if not all parties have verified documents
    if (!this.canGenerateCertificate) {
      return Result.fail(
        new ValidationError(
          'Cannot generate certificate: not all parties have verified documents',
          'certificate'
        )
      )
    }

    // Invariant: Cannot generate certificate if already generated
    if (this._certificateId) {
      return Result.fail(
        new ValidationError('Certificate already generated', 'certificate')
      )
    }

    // Store status before transition for event tracking
    const _previousStatus = this._status
    this._certificateId = certificateId
    this._certificateUrl = certificateUrl
    this._certificateGeneratedAt = new Date()

    // Transition to certificate_generated status
    this.transitionStatus(CombinedVerificationStatus.CERTIFICATE_GENERATED)

    this.addDomainEvent(
      new CombinedCertificateGeneratedEvent({
        aggregateId: this.id.value,
        aggregateType: 'CombinedVerification',
        version: this.version,
        studentId: this._studentId.value,
        certificateId,
        certificateUrl,
        totalVerifiedCents: this._totalVerifiedCents,
        verificationMode: this._verificationMode.value,
      })
    )

    this._audit = updateAuditInfo(this._audit)
    return Result.ok(undefined)
  }

  // ─────────────────────────────────────────────────────────────
  // Private Helpers
  // ─────────────────────────────────────────────────────────────

  /**
   * Update status based on aggregated amounts
   */
  private updateStatusFromAmounts(): void {
    const hasStudentDocuments = this._studentDocumentsCents > 0 || this._studentMonoBalanceCents > 0
    const hasSponsorDocuments = this._sponsorDocumentsCents > 0 || this._sponsorMonoBalanceCents > 0

    let newStatus: CombinedVerificationStatus

    if (!hasStudentDocuments && !hasSponsorDocuments) {
      newStatus = CombinedVerificationStatus.PENDING
    } else if (hasStudentDocuments && hasSponsorDocuments) {
      newStatus = CombinedVerificationStatus.COMPLETE
    } else {
      newStatus = CombinedVerificationStatus.PARTIAL
    }

    if (!this._status.equals(newStatus)) {
      this.transitionStatus(newStatus)
    }
  }

  /**
   * Transition to a new status
   */
  private transitionStatus(newStatus: CombinedVerificationStatus): void {
    if (!this._status.canTransitionTo(newStatus)) {
      throw new InvalidStateTransitionError(
        this._status.value,
        newStatus.value,
        'Invalid status transition'
      )
    }

    const previousStatus = this._status
    this._status = newStatus

    this.addDomainEvent(
      new CombinedVerificationStatusChangedEvent({
        aggregateId: this.id.value,
        aggregateType: 'CombinedVerification',
        version: this.version,
        studentId: this._studentId.value,
        previousStatus: previousStatus.value,
        newStatus: newStatus.value,
      })
    )
  }
}

