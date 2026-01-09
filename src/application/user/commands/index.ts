/**
 * User Commands
 */

export { CreateUserCommand, CreateUserHandler } from './create-user'
export { UpdateProfileCommand, UpdateProfileHandler } from './update-profile'
export { UpdateSettingsCommand, UpdateSettingsHandler } from './update-settings'
export {
  CompleteOnboardingStepCommand,
  CompleteOnboardingStepHandler,
  type OnboardingStepType,
} from './complete-onboarding-step'
export { ActivateUserCommand, ActivateUserHandler } from './activate-user'
export { DeactivateUserCommand, DeactivateUserHandler } from './deactivate-user'
export { SuspendUserCommand, SuspendUserHandler } from './suspend-user'
export { ChangeRoleCommand, ChangeRoleHandler } from './change-role'
export { DeleteUserCommand, DeleteUserHandler } from './delete-user'
export {
  SkipOnboardingCommand,
  SkipOnboardingHandler,
  type SkipOnboardingResultDTO,
} from './skip-onboarding'
export {
  RequestDataExportCommand,
  RequestDataExportHandler,
  type DataExportFormat,
  type DataExportCategory,
  type DataExportRequestDTO,
} from './request-data-export'
export {
  RequestAccountDeletionCommand,
  RequestAccountDeletionHandler,
  type AccountDeletionReason,
  type AccountDeletionRequestDTO,
} from './request-account-deletion'

// Saga-integrated commands
export {
  CreateUserWithSagaCommand,
  CreateUserWithSagaHandler,
  type CreateUserWithSagaResult,
  type CreateUserWithSagaHandlerDeps,
} from './create-user-with-saga'
