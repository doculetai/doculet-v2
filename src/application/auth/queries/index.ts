/**
 * Auth Queries
 *
 * Exports all query classes and handlers for the auth bounded context.
 */

export {
  GetCurrentSessionQuery,
  GetCurrentSessionHandler,
} from './get-current-session'

export {
  GetActiveSessionsQuery,
  GetActiveSessionsHandler,
} from './get-active-sessions'

export {
  GetTotpStatusQuery,
  GetTotpStatusHandler,
  type IBackupCodesQueryRepository,
  type ITotpSecretQueryRepository,
} from './get-totp-status'

export {
  GetLoginHistoryQuery,
  GetLoginHistoryHandler,
  type ILoginHistoryRepository,
  type LoginAttemptEntity,
} from './get-login-history'

// Supabase-based auth queries
export {
  GetAuthUserQuery,
  GetAuthUserHandler,
  type AuthUserDTO,
  type ISupabaseGetUserService,
} from './get-auth-user'

export {
  GetUserRoleQuery,
  GetUserRoleHandler,
  type UserRoleDTO,
  type UserRole,
  type IUserRoleService,
} from './get-user-role'
