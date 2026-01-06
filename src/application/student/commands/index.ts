/**
 * Student Commands
 *
 * All command handlers for the Student bounded context.
 * Commands represent intentions to change state and are processed by their handlers.
 */

// Create Student
export {
  CreateStudentCommand,
  CreateStudentHandler,
  type AcademicLevelType,
  type StudyModeType,
} from './create-student'

// Complete Profile
export { CompleteProfileCommand, CompleteProfileHandler } from './complete-profile'

// Update Academic Info
export {
  UpdateAcademicInfoCommand,
  UpdateAcademicInfoHandler,
  type AcademicInfoUpdates,
} from './update-academic-info'

// Add Document
export {
  AddDocumentCommand,
  AddDocumentHandler,
  type StudentDocumentType,
} from './add-document'

// Remove Document
export { RemoveDocumentCommand, RemoveDocumentHandler } from './remove-document'

// Add Sponsor
export { AddSponsorCommand, AddSponsorHandler } from './add-sponsor'

// Submit For Verification
export {
  SubmitForVerificationCommand,
  SubmitForVerificationHandler,
} from './submit-for-verification'
