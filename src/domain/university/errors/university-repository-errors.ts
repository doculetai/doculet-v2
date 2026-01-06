/**
 * University Repository Errors
 *
 * Domain-specific error types for university repository operations.
 * Includes errors for: Application, Program, Enrollment
 */

import { DomainError } from '@/domain/shared/types/result'

/**
 * Error codes for university repository operations
 */
export const UniversityErrorCodes = {
  // Application errors
  APPLICATION_NOT_FOUND: 'APPLICATION_NOT_FOUND',
  APPLICATION_PERSISTENCE_ERROR: 'APPLICATION_PERSISTENCE_ERROR',
  APPLICATION_VALIDATION_ERROR: 'APPLICATION_VALIDATION_ERROR',
  APPLICATION_ALREADY_EXISTS: 'APPLICATION_ALREADY_EXISTS',
  APPLICATION_ALREADY_SUBMITTED: 'APPLICATION_ALREADY_SUBMITTED',
  APPLICATION_CLOSED: 'APPLICATION_CLOSED',

  // Program errors
  PROGRAM_NOT_FOUND: 'PROGRAM_NOT_FOUND',
  PROGRAM_PERSISTENCE_ERROR: 'PROGRAM_PERSISTENCE_ERROR',
  PROGRAM_VALIDATION_ERROR: 'PROGRAM_VALIDATION_ERROR',
  PROGRAM_INACTIVE: 'PROGRAM_INACTIVE',
  PROGRAM_CAPACITY_FULL: 'PROGRAM_CAPACITY_FULL',

  // Enrollment errors
  ENROLLMENT_NOT_FOUND: 'ENROLLMENT_NOT_FOUND',
  ENROLLMENT_PERSISTENCE_ERROR: 'ENROLLMENT_PERSISTENCE_ERROR',
  ENROLLMENT_VALIDATION_ERROR: 'ENROLLMENT_VALIDATION_ERROR',
  ENROLLMENT_ALREADY_EXISTS: 'ENROLLMENT_ALREADY_EXISTS',
  ENROLLMENT_INVALID_STATE: 'ENROLLMENT_INVALID_STATE',
} as const

export type UniversityErrorCode = (typeof UniversityErrorCodes)[keyof typeof UniversityErrorCodes]

// ============================================================================
// Application Errors
// ============================================================================

/**
 * Application Not Found Error
 */
export class ApplicationNotFoundError extends DomainError {
  readonly code = UniversityErrorCodes.APPLICATION_NOT_FOUND
  readonly applicationId: string
  readonly resourceType = 'Application'
  readonly resourceId: string

  constructor(id: string) {
    super(`Application not found: ${id}`)
    this.applicationId = id
    this.resourceId = id
  }
}

/**
 * Application Persistence Error
 */
export class ApplicationPersistenceError extends DomainError {
  readonly code = UniversityErrorCodes.APPLICATION_PERSISTENCE_ERROR
  readonly operation: 'save' | 'update' | 'delete' | 'query' | 'bulkUpdate'
  readonly applicationId?: string
  readonly cause?: unknown

  constructor(
    message: string,
    cause?: unknown,
    options?: { operation?: 'save' | 'update' | 'delete' | 'query' | 'bulkUpdate'; applicationId?: string }
  ) {
    super(message)
    this.operation = options?.operation ?? 'query'
    this.applicationId = options?.applicationId
    this.cause = cause
  }
}

/**
 * Application Validation Error
 */
export class ApplicationValidationError extends DomainError {
  readonly code = UniversityErrorCodes.APPLICATION_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Application Already Exists Error
 */
export class ApplicationAlreadyExistsError extends DomainError {
  readonly code = UniversityErrorCodes.APPLICATION_ALREADY_EXISTS
  readonly studentId: string
  readonly programId: string
  readonly intake?: string

  constructor(studentId: string, programId: string, intake?: string) {
    super(
      `Application already exists for student ${studentId} to program ${programId}${intake ? ` for ${intake} intake` : ''}`
    )
    this.studentId = studentId
    this.programId = programId
    this.intake = intake
  }
}

/**
 * Application Already Submitted Error
 */
export class ApplicationAlreadySubmittedError extends DomainError {
  readonly code = UniversityErrorCodes.APPLICATION_ALREADY_SUBMITTED
  readonly applicationId: string
  readonly submittedAt?: Date

  constructor(applicationId: string, submittedAt?: Date) {
    super(`Application ${applicationId} has already been submitted`)
    this.applicationId = applicationId
    this.submittedAt = submittedAt
  }
}

/**
 * Application Closed Error
 */
export class ApplicationClosedError extends DomainError {
  readonly code = UniversityErrorCodes.APPLICATION_CLOSED
  readonly programId: string
  readonly intake: string
  readonly closedAt?: Date

  constructor(programId: string, intake: string, closedAt?: Date) {
    super(`Applications for program ${programId} (${intake}) are closed`)
    this.programId = programId
    this.intake = intake
    this.closedAt = closedAt
  }
}

// ============================================================================
// Program Errors
// ============================================================================

/**
 * Program Not Found Error
 */
export class ProgramNotFoundError extends DomainError {
  readonly code = UniversityErrorCodes.PROGRAM_NOT_FOUND
  readonly programId?: string
  readonly code_?: string
  readonly universityId?: string
  readonly resourceType = 'Program'
  readonly resourceId?: string

  constructor(id: string) {
    super(`Program not found: ${id}`)
    this.programId = id
    this.resourceId = id
  }

  static byCode(universityId: string, code: string): ProgramNotFoundError {
    const error = new ProgramNotFoundError(`${universityId}:${code}`)
    ;(error as { universityId: string; code_: string }).universityId = universityId
    ;(error as { universityId: string; code_: string }).code_ = code
    return error
  }
}

/**
 * Program Persistence Error
 */
export class ProgramPersistenceError extends DomainError {
  readonly code = UniversityErrorCodes.PROGRAM_PERSISTENCE_ERROR
  readonly operation: 'save' | 'update' | 'delete' | 'query'
  readonly programId?: string
  readonly cause?: unknown

  constructor(
    message: string,
    cause?: unknown,
    options?: { operation?: 'save' | 'update' | 'delete' | 'query'; programId?: string }
  ) {
    super(message)
    this.operation = options?.operation ?? 'query'
    this.programId = options?.programId
    this.cause = cause
  }
}

/**
 * Program Validation Error
 */
export class ProgramValidationError extends DomainError {
  readonly code = UniversityErrorCodes.PROGRAM_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Program Inactive Error
 */
export class ProgramInactiveError extends DomainError {
  readonly code = UniversityErrorCodes.PROGRAM_INACTIVE
  readonly programId: string

  constructor(programId: string) {
    super(`Program ${programId} is currently inactive`)
    this.programId = programId
  }
}

/**
 * Program Capacity Full Error
 */
export class ProgramCapacityFullError extends DomainError {
  readonly code = UniversityErrorCodes.PROGRAM_CAPACITY_FULL
  readonly programId: string
  readonly intake: string
  readonly capacity?: number

  constructor(programId: string, intake: string, capacity?: number) {
    super(`Program ${programId} has reached capacity for ${intake}${capacity ? ` (max: ${capacity})` : ''}`)
    this.programId = programId
    this.intake = intake
    this.capacity = capacity
  }
}

// ============================================================================
// Enrollment Errors
// ============================================================================

/**
 * Enrollment Not Found Error
 */
export class EnrollmentNotFoundError extends DomainError {
  readonly code = UniversityErrorCodes.ENROLLMENT_NOT_FOUND
  readonly enrollmentId?: string
  readonly applicationId?: string
  readonly resourceType = 'Enrollment'
  readonly resourceId?: string

  constructor(id: string) {
    super(`Enrollment not found: ${id}`)
    this.enrollmentId = id
    this.resourceId = id
  }

  static byApplicationId(applicationId: string): EnrollmentNotFoundError {
    const error = new EnrollmentNotFoundError(`app:${applicationId}`)
    ;(error as { applicationId: string }).applicationId = applicationId
    return error
  }
}

/**
 * Enrollment Persistence Error
 */
export class EnrollmentPersistenceError extends DomainError {
  readonly code = UniversityErrorCodes.ENROLLMENT_PERSISTENCE_ERROR
  readonly operation: 'save' | 'update' | 'delete' | 'query'
  readonly enrollmentId?: string
  readonly cause?: unknown

  constructor(
    message: string,
    cause?: unknown,
    options?: { operation?: 'save' | 'update' | 'delete' | 'query'; enrollmentId?: string }
  ) {
    super(message)
    this.operation = options?.operation ?? 'query'
    this.enrollmentId = options?.enrollmentId
    this.cause = cause
  }
}

/**
 * Enrollment Validation Error
 */
export class EnrollmentValidationError extends DomainError {
  readonly code = UniversityErrorCodes.ENROLLMENT_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Enrollment Already Exists Error
 */
export class EnrollmentAlreadyExistsError extends DomainError {
  readonly code = UniversityErrorCodes.ENROLLMENT_ALREADY_EXISTS
  readonly studentId: string
  readonly programId: string

  constructor(studentId: string, programId: string) {
    super(`Enrollment already exists for student ${studentId} in program ${programId}`)
    this.studentId = studentId
    this.programId = programId
  }
}

/**
 * Enrollment Invalid State Error
 */
export class EnrollmentInvalidStateError extends DomainError {
  readonly code = UniversityErrorCodes.ENROLLMENT_INVALID_STATE
  readonly enrollmentId: string
  readonly currentState: string
  readonly requiredState?: string
  readonly operation?: string

  constructor(
    enrollmentId: string,
    currentState: string,
    options?: { requiredState?: string; operation?: string }
  ) {
    const message = options?.operation
      ? `Cannot perform '${options.operation}' on enrollment ${enrollmentId}: current state is '${currentState}'${options.requiredState ? `, required: '${options.requiredState}'` : ''}`
      : `Enrollment ${enrollmentId} is in invalid state: ${currentState}`
    super(message)
    this.enrollmentId = enrollmentId
    this.currentState = currentState
    this.requiredState = options?.requiredState
    this.operation = options?.operation
  }
}
