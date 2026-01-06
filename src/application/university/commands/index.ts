/**
 * University Commands - Barrel Exports
 */

// Application Commands
export { CreateApplicationCommand, CreateApplicationHandler } from './create-application'
export { UpdateApplicationCommand, UpdateApplicationHandler } from './update-application'
export { SubmitApplicationCommand, SubmitApplicationHandler } from './submit-application'
export { ApproveApplicationCommand, ApproveApplicationHandler } from './approve-application'
export { RejectApplicationCommand, RejectApplicationHandler } from './reject-application'
export { WaitlistApplicationCommand, WaitlistApplicationHandler } from './waitlist-application'
export { RequestDocumentsCommand, RequestDocumentsHandler } from './request-documents'
export { WithdrawApplicationCommand, WithdrawApplicationHandler } from './withdraw-application'

// Program Commands
export { CreateProgramCommand, CreateProgramHandler } from './create-program'
export type { FundingInput, IntakeInput } from './create-program'
export { UpdateProgramCommand, UpdateProgramHandler } from './update-program'
export type { FundingUpdateInput, IntakeUpdateInput } from './update-program'
export { ArchiveProgramCommand, ArchiveProgramHandler } from './archive-program'

// Enrollment Commands
export { CreateEnrollmentCommand, CreateEnrollmentHandler } from './create-enrollment'
export { ConfirmEnrollmentCommand, ConfirmEnrollmentHandler } from './confirm-enrollment'
export { DeferEnrollmentCommand, DeferEnrollmentHandler } from './defer-enrollment'
export { CancelEnrollmentCommand, CancelEnrollmentHandler } from './cancel-enrollment'
