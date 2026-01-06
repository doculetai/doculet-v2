/**
 * University Components
 *
 * Components specific to the university dashboard.
 */

export { ApplicationCard } from './ApplicationCard'
export { ProgramCard } from './ProgramCard'
export { VerificationQueueItem } from './VerificationQueueItem'
export { EnrollmentCard } from './EnrollmentCard'
export { StudentCard } from './StudentCard'

// Type exports
export type {
  EnrollmentCardProps,
  Enrollment as EnrollmentCardData,
  EnrollmentStatus,
  FundingVerification,
} from './EnrollmentCard'

export type {
  StudentCardProps,
  Student as StudentCardData,
  StudentStatus,
  VerifiedDocument,
} from './StudentCard'

export type {
  VerificationQueueItemProps,
  QueueDocument,
  VerificationStatus,
  DocumentPriority,
} from './VerificationQueueItem'
