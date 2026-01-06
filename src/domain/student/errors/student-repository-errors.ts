/**
 * Student Repository Errors
 *
 * Domain-specific error types for student repository operations.
 */

import { DomainError } from '@/domain/shared/types/result'

/**
 * Error codes for student repository operations
 */
export const StudentErrorCodes = {
  STUDENT_NOT_FOUND: 'STUDENT_NOT_FOUND',
  STUDENT_PERSISTENCE_ERROR: 'STUDENT_PERSISTENCE_ERROR',
  STUDENT_VALIDATION_ERROR: 'STUDENT_VALIDATION_ERROR',
  STUDENT_ALREADY_EXISTS: 'STUDENT_ALREADY_EXISTS',
  STUDENT_NOT_VERIFIED: 'STUDENT_NOT_VERIFIED',
  STUDENT_SUSPENDED: 'STUDENT_SUSPENDED',
  STUDENT_GRADUATED: 'STUDENT_GRADUATED',
} as const

export type StudentErrorCode = (typeof StudentErrorCodes)[keyof typeof StudentErrorCodes]

/**
 * Student Not Found Error
 */
export class StudentNotFoundError extends DomainError {
  readonly code = StudentErrorCodes.STUDENT_NOT_FOUND
  readonly studentId?: string
  readonly userId?: string
  readonly sponsorshipId?: string
  readonly enrollmentId?: string
  readonly resourceType = 'Student'
  readonly resourceId?: string

  constructor(identifier: string) {
    super(`Student not found: ${identifier}`)
    this.studentId = identifier
    this.resourceId = identifier
  }

  static byUserId(userId: string): StudentNotFoundError {
    const error = new StudentNotFoundError(`user:${userId}`)
    ;(error as { userId: string }).userId = userId
    return error
  }

  static bySponsorshipId(sponsorshipId: string): StudentNotFoundError {
    const error = new StudentNotFoundError(`sponsorship:${sponsorshipId}`)
    ;(error as { sponsorshipId: string }).sponsorshipId = sponsorshipId
    return error
  }

  static byEnrollmentId(enrollmentId: string): StudentNotFoundError {
    const error = new StudentNotFoundError(`enrollment:${enrollmentId}`)
    ;(error as { enrollmentId: string }).enrollmentId = enrollmentId
    return error
  }
}

/**
 * Student Persistence Error
 */
export class StudentPersistenceError extends DomainError {
  readonly code = StudentErrorCodes.STUDENT_PERSISTENCE_ERROR
  readonly operation: 'save' | 'update' | 'delete' | 'query'
  readonly studentId?: string
  readonly cause?: unknown

  constructor(
    message: string,
    cause?: unknown,
    options?: { operation?: 'save' | 'update' | 'delete' | 'query'; studentId?: string }
  ) {
    super(message)
    this.operation = options?.operation ?? 'query'
    this.studentId = options?.studentId
    this.cause = cause
  }
}

/**
 * Student Validation Error
 */
export class StudentValidationError extends DomainError {
  readonly code = StudentErrorCodes.STUDENT_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Student Already Exists Error
 */
export class StudentAlreadyExistsError extends DomainError {
  readonly code = StudentErrorCodes.STUDENT_ALREADY_EXISTS
  readonly userId: string

  constructor(userId: string) {
    super(`Student profile already exists for user: ${userId}`)
    this.userId = userId
  }
}

/**
 * Student Not Verified Error
 */
export class StudentNotVerifiedError extends DomainError {
  readonly code = StudentErrorCodes.STUDENT_NOT_VERIFIED
  readonly studentId: string
  readonly missingVerifications?: string[]

  constructor(studentId: string, missingVerifications?: string[]) {
    const missing = missingVerifications?.length
      ? ` (missing: ${missingVerifications.join(', ')})`
      : ''
    super(`Student ${studentId} is not fully verified${missing}`)
    this.studentId = studentId
    this.missingVerifications = missingVerifications
  }
}

/**
 * Student Suspended Error
 */
export class StudentSuspendedError extends DomainError {
  readonly code = StudentErrorCodes.STUDENT_SUSPENDED
  readonly studentId: string
  readonly suspendedAt?: Date
  readonly reason?: string

  constructor(studentId: string, options?: { suspendedAt?: Date; reason?: string }) {
    super(`Student ${studentId} is suspended${options?.reason ? `: ${options.reason}` : ''}`)
    this.studentId = studentId
    this.suspendedAt = options?.suspendedAt
    this.reason = options?.reason
  }
}

/**
 * Student Graduated Error
 *
 * Thrown when attempting certain operations on a graduated student.
 */
export class StudentGraduatedError extends DomainError {
  readonly code = StudentErrorCodes.STUDENT_GRADUATED
  readonly studentId: string
  readonly graduatedAt?: Date

  constructor(studentId: string, graduatedAt?: Date) {
    super(`Student ${studentId} has already graduated`)
    this.studentId = studentId
    this.graduatedAt = graduatedAt
  }
}
