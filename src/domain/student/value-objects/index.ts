/**
 * Student Domain Value Objects
 *
 * This module exports all value objects for the Student bounded context.
 */

// Identity
export { StudentId } from './student-id'

// Status and lifecycle
export {
  StudentStatus,
  STUDENT_STATUSES,
  type StudentStatusType,
} from './student-status'

// Academic information
export {
  AcademicLevel,
  ACADEMIC_LEVELS,
  type AcademicLevelType,
} from './academic-level'

export {
  StudyMode,
  STUDY_MODES,
  type StudyModeType,
} from './study-mode'

export {
  IntakeYear,
  SEMESTERS,
  type SemesterType,
} from './intake-year'

// Financial information
export {
  FinancialProfile,
  SUPPORTED_CURRENCIES,
  type ProofDocument,
  type SupportedCurrency,
} from './financial-profile'

// Verification
export {
  VerificationProgress,
  VERIFICATION_STEP_TYPES,
  STEP_STATUSES,
  type VerificationStepType,
  type StepStatus,
  type VerificationStep,
  type StepMetadata,
} from './verification-progress'

// Applications
export {
  ApplicationHistory,
  APPLICATION_STATUSES,
  type ApplicationStatusType,
  type ApplicationSummary,
} from './application-history'
