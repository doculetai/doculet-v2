/**
 * Sponsorship Repository Errors
 *
 * Domain-specific error types for sponsorship repository operations.
 * Includes errors for: Sponsorship, Invitation, Attestation
 */

import { DomainError } from '@/domain/shared/types/result'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'

/**
 * Error codes for sponsorship repository operations
 */
export const SponsorshipErrorCodes = {
  // Sponsorship errors
  SPONSORSHIP_NOT_FOUND: 'SPONSORSHIP_NOT_FOUND',
  SPONSORSHIP_PERSISTENCE_ERROR: 'SPONSORSHIP_PERSISTENCE_ERROR',
  SPONSORSHIP_VALIDATION_ERROR: 'SPONSORSHIP_VALIDATION_ERROR',
  SPONSORSHIP_ALREADY_EXISTS: 'SPONSORSHIP_ALREADY_EXISTS',
  SPONSORSHIP_REVOKED: 'SPONSORSHIP_REVOKED',
  SPONSORSHIP_INVALID_STATE: 'SPONSORSHIP_INVALID_STATE',

  // Invitation errors
  INVITATION_NOT_FOUND: 'INVITATION_NOT_FOUND',
  INVITATION_PERSISTENCE_ERROR: 'INVITATION_PERSISTENCE_ERROR',
  INVITATION_VALIDATION_ERROR: 'INVITATION_VALIDATION_ERROR',
  INVITATION_EXPIRED: 'INVITATION_EXPIRED',
  INVITATION_ALREADY_ACCEPTED: 'INVITATION_ALREADY_ACCEPTED',
  INVITATION_ALREADY_DECLINED: 'INVITATION_ALREADY_DECLINED',

  // Attestation errors
  ATTESTATION_NOT_FOUND: 'ATTESTATION_NOT_FOUND',
  ATTESTATION_PERSISTENCE_ERROR: 'ATTESTATION_PERSISTENCE_ERROR',
  ATTESTATION_VALIDATION_ERROR: 'ATTESTATION_VALIDATION_ERROR',
  ATTESTATION_ALREADY_SIGNED: 'ATTESTATION_ALREADY_SIGNED',
  ATTESTATION_EXPIRED: 'ATTESTATION_EXPIRED',
  ATTESTATION_FLAGGED: 'ATTESTATION_FLAGGED',
} as const

export type SponsorshipErrorCode = (typeof SponsorshipErrorCodes)[keyof typeof SponsorshipErrorCodes]

// ============================================================================
// Sponsorship Errors
// ============================================================================

/**
 * Sponsorship Not Found Error
 * Extends NotFoundError for backward compatibility.
 */
export class SponsorshipNotFoundError extends NotFoundError {
  readonly sponsorshipId?: string
  readonly studentId?: string
  readonly sponsorId?: string

  constructor(id: string) {
    super('Sponsorship', id)
    this.sponsorshipId = id
  }

  static byStudentAndSponsor(studentId: string, sponsorId: string): SponsorshipNotFoundError {
    const error = new SponsorshipNotFoundError(`student:${studentId}-sponsor:${sponsorId}`)
    ;(error as { studentId: string; sponsorId: string }).studentId = studentId
    ;(error as { studentId: string; sponsorId: string }).sponsorId = sponsorId
    return error
  }
}

/**
 * Sponsorship Persistence Error
 * Extends DatabaseError for backward compatibility.
 */
export class SponsorshipPersistenceError extends DatabaseError {
  readonly operation: 'save' | 'update' | 'delete' | 'query'
  readonly sponsorshipId?: string

  constructor(
    message: string,
    cause?: unknown,
    options?: { operation?: 'save' | 'update' | 'delete' | 'query'; sponsorshipId?: string }
  ) {
    super(message, cause)
    this.operation = options?.operation ?? 'query'
    this.sponsorshipId = options?.sponsorshipId
  }
}

/**
 * Sponsorship Validation Error
 */
export class SponsorshipValidationError extends DomainError {
  readonly code = SponsorshipErrorCodes.SPONSORSHIP_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Sponsorship Already Exists Error
 */
export class SponsorshipAlreadyExistsError extends DomainError {
  readonly code = SponsorshipErrorCodes.SPONSORSHIP_ALREADY_EXISTS
  readonly studentId: string
  readonly sponsorId: string

  constructor(studentId: string, sponsorId: string) {
    super(`Sponsorship already exists between student ${studentId} and sponsor ${sponsorId}`)
    this.studentId = studentId
    this.sponsorId = sponsorId
  }
}

/**
 * Sponsorship Revoked Error
 */
export class SponsorshipRevokedError extends DomainError {
  readonly code = SponsorshipErrorCodes.SPONSORSHIP_REVOKED
  readonly sponsorshipId: string
  readonly revokedAt?: Date
  readonly reason?: string

  constructor(sponsorshipId: string, options?: { revokedAt?: Date; reason?: string }) {
    super(`Sponsorship ${sponsorshipId} has been revoked${options?.reason ? `: ${options.reason}` : ''}`)
    this.sponsorshipId = sponsorshipId
    this.revokedAt = options?.revokedAt
    this.reason = options?.reason
  }
}

/**
 * Sponsorship Invalid State Error
 */
export class SponsorshipInvalidStateError extends DomainError {
  readonly code = SponsorshipErrorCodes.SPONSORSHIP_INVALID_STATE
  readonly sponsorshipId: string
  readonly currentState: string
  readonly requiredState?: string

  constructor(sponsorshipId: string, currentState: string, requiredState?: string) {
    super(
      `Sponsorship ${sponsorshipId} is in invalid state: ${currentState}${requiredState ? `, required: ${requiredState}` : ''}`
    )
    this.sponsorshipId = sponsorshipId
    this.currentState = currentState
    this.requiredState = requiredState
  }
}

// ============================================================================
// Invitation Errors
// ============================================================================

/**
 * Invitation Not Found Error
 */
export class InvitationNotFoundError extends DomainError {
  readonly code = SponsorshipErrorCodes.INVITATION_NOT_FOUND
  readonly invitationId?: string
  readonly token?: string
  readonly resourceType = 'SponsorInvitation'
  readonly resourceId?: string

  constructor(idOrToken: string) {
    super(`SponsorInvitation not found: ${idOrToken}`)
    this.resourceId = idOrToken
    // Determine if it's a token or ID
    if (idOrToken.length > 40) {
      this.token = idOrToken
    } else {
      this.invitationId = idOrToken
    }
  }
}

/**
 * Invitation Persistence Error
 */
export class InvitationPersistenceError extends DomainError {
  readonly code = SponsorshipErrorCodes.INVITATION_PERSISTENCE_ERROR
  readonly operation: 'save' | 'update' | 'delete' | 'query'
  readonly invitationId?: string
  readonly cause?: unknown

  constructor(
    message: string,
    cause?: unknown,
    options?: { operation?: 'save' | 'update' | 'delete' | 'query'; invitationId?: string }
  ) {
    super(message)
    this.operation = options?.operation ?? 'query'
    this.invitationId = options?.invitationId
    this.cause = cause
  }
}

/**
 * Invitation Validation Error
 */
export class InvitationValidationError extends DomainError {
  readonly code = SponsorshipErrorCodes.INVITATION_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Invitation Expired Error
 */
export class InvitationExpiredError extends DomainError {
  readonly code = SponsorshipErrorCodes.INVITATION_EXPIRED
  readonly invitationId: string
  readonly expiredAt: Date

  constructor(invitationId: string, expiredAt: Date) {
    super(`Invitation ${invitationId} expired at ${expiredAt.toISOString()}`)
    this.invitationId = invitationId
    this.expiredAt = expiredAt
  }
}

/**
 * Invitation Already Accepted Error
 */
export class InvitationAlreadyAcceptedError extends DomainError {
  readonly code = SponsorshipErrorCodes.INVITATION_ALREADY_ACCEPTED
  readonly invitationId: string
  readonly acceptedAt?: Date

  constructor(invitationId: string, acceptedAt?: Date) {
    super(`Invitation ${invitationId} has already been accepted`)
    this.invitationId = invitationId
    this.acceptedAt = acceptedAt
  }
}

/**
 * Invitation Already Declined Error
 */
export class InvitationAlreadyDeclinedError extends DomainError {
  readonly code = SponsorshipErrorCodes.INVITATION_ALREADY_DECLINED
  readonly invitationId: string
  readonly declinedAt?: Date

  constructor(invitationId: string, declinedAt?: Date) {
    super(`Invitation ${invitationId} has already been declined`)
    this.invitationId = invitationId
    this.declinedAt = declinedAt
  }
}

// ============================================================================
// Attestation Errors
// ============================================================================

/**
 * Attestation Not Found Error
 */
export class AttestationNotFoundError extends DomainError {
  readonly code = SponsorshipErrorCodes.ATTESTATION_NOT_FOUND
  readonly attestationId?: string
  readonly sponsorshipId?: string
  readonly documentId?: string
  readonly resourceType = 'Attestation'
  readonly resourceId?: string

  constructor(id: string) {
    super(`Attestation not found: ${id}`)
    this.attestationId = id
    this.resourceId = id
  }

  static bySponsorshipAndDocument(sponsorshipId: string, documentId: string): AttestationNotFoundError {
    const error = new AttestationNotFoundError(`sponsorship:${sponsorshipId}-doc:${documentId}`)
    ;(error as { sponsorshipId: string; documentId: string }).sponsorshipId = sponsorshipId
    ;(error as { sponsorshipId: string; documentId: string }).documentId = documentId
    return error
  }
}

/**
 * Attestation Persistence Error
 */
export class AttestationPersistenceError extends DomainError {
  readonly code = SponsorshipErrorCodes.ATTESTATION_PERSISTENCE_ERROR
  readonly operation: 'save' | 'update' | 'delete' | 'query'
  readonly attestationId?: string
  readonly cause?: unknown

  constructor(
    message: string,
    cause?: unknown,
    options?: { operation?: 'save' | 'update' | 'delete' | 'query'; attestationId?: string }
  ) {
    super(message)
    this.operation = options?.operation ?? 'query'
    this.attestationId = options?.attestationId
    this.cause = cause
  }
}

/**
 * Attestation Validation Error
 */
export class AttestationValidationError extends DomainError {
  readonly code = SponsorshipErrorCodes.ATTESTATION_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Attestation Already Signed Error
 */
export class AttestationAlreadySignedError extends DomainError {
  readonly code = SponsorshipErrorCodes.ATTESTATION_ALREADY_SIGNED
  readonly attestationId: string
  readonly signedAt?: Date

  constructor(attestationId: string, signedAt?: Date) {
    super(`Attestation ${attestationId} has already been signed`)
    this.attestationId = attestationId
    this.signedAt = signedAt
  }
}

/**
 * Attestation Expired Error
 */
export class AttestationExpiredError extends DomainError {
  readonly code = SponsorshipErrorCodes.ATTESTATION_EXPIRED
  readonly attestationId: string
  readonly expiredAt: Date

  constructor(attestationId: string, expiredAt: Date) {
    super(`Attestation ${attestationId} expired at ${expiredAt.toISOString()}`)
    this.attestationId = attestationId
    this.expiredAt = expiredAt
  }
}

/**
 * Attestation Flagged Error
 */
export class AttestationFlaggedError extends DomainError {
  readonly code = SponsorshipErrorCodes.ATTESTATION_FLAGGED
  readonly attestationId: string
  readonly fraudStatus: string
  readonly reason?: string

  constructor(attestationId: string, fraudStatus: string, reason?: string) {
    super(`Attestation ${attestationId} is flagged (${fraudStatus})${reason ? `: ${reason}` : ''}`)
    this.attestationId = attestationId
    this.fraudStatus = fraudStatus
    this.reason = reason
  }
}
