/**
 * User Context Application Layer
 *
 * This module exports all commands, queries, DTOs, and mappers for the user context.
 */

// Commands
export {
  CreateUserCommand,
  CreateUserHandler,
  UpdateProfileCommand,
  UpdateProfileHandler,
  UpdateSettingsCommand,
  UpdateSettingsHandler,
  CompleteOnboardingStepCommand,
  CompleteOnboardingStepHandler,
  ActivateUserCommand,
  ActivateUserHandler,
  DeactivateUserCommand,
  DeactivateUserHandler,
  SuspendUserCommand,
  SuspendUserHandler,
  ChangeRoleCommand,
  ChangeRoleHandler,
  DeleteUserCommand,
  DeleteUserHandler,
  SkipOnboardingCommand,
  SkipOnboardingHandler,
  RequestAccountDeletionCommand,
  RequestAccountDeletionHandler,
  RequestDataExportCommand,
  RequestDataExportHandler,
  type OnboardingStepType,
  type SkipOnboardingResultDTO,
  type AccountDeletionReason,
  type AccountDeletionRequestDTO,
  type DataExportFormat,
  type DataExportCategory,
  type DataExportRequestDTO,
} from './commands'

// Queries
export {
  GetUserByIdQuery,
  GetUserByIdHandler,
  GetUserByEmailQuery,
  GetUserByEmailHandler,
  GetUserProfileQuery,
  GetUserProfileHandler,
  GetUserSettingsQuery,
  GetUserSettingsHandler,
  GetOnboardingStatusQuery,
  GetOnboardingStatusHandler,
  ListUsersQuery,
  ListUsersHandler,
  GetUserStatisticsQuery,
  GetUserStatisticsHandler,
  type ListUsersFilters,
  type ListUsersSortOptions,
} from './queries'

// DTOs
export type {
  UserDTO,
  UserSummaryDTO,
  UserProfileDTO,
  AddressDTO,
  UserPreferencesDTO,
  OnboardingStatusDTO,
  StudentDataDTO,
  SponsorDataDTO,
  UniversityDataDTO,
  UserStatisticsDTO,
} from './dto'

// Mappers
export {
  UserMapper,
  userMapper,
  UserSummaryMapper,
  userSummaryMapper,
  UserProfileMapper,
  userProfileMapper,
  UserSettingsMapper,
  userSettingsMapper,
} from './mappers'
