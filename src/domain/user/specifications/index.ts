/**
 * User Specifications
 *
 * Domain specifications for complex user queries and business rules.
 */

export {
  UserRequiresIdentityVerificationSpec,
} from './user-requires-identity-verification.spec'

export {
  UserEligibleForPremiumSpec,
  type PremiumEligibilityConfig,
} from './user-eligible-for-premium.spec'

export {
  UserActiveWithinDaysSpec,
  UserActiveLastWeekSpec,
  UserActiveLastMonthSpec,
  UserActiveLastQuarterSpec,
  UserInactiveForDaysSpec,
} from './user-active-within-days.spec'

export {
  UserWithCompleteProfileSpec,
  UserWithBasicProfileSpec,
  UserWithFullProfileSpec,
  UserWithIncompleteProfileSpec,
  type ProfileCompletenessConfig,
} from './user-with-complete-profile.spec'
