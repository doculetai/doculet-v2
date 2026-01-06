/**
 * Identity Value Objects
 */

export { IdentityVerificationId } from './identity-verification-id'
export {
  IdentityVerificationStatus,
  IDENTITY_VERIFICATION_STATUSES,
  type IdentityVerificationStatusType,
} from './verification-status'
export {
  IdentityVerificationType,
  IDENTITY_VERIFICATION_TYPES,
  type IdentityVerificationTypeValue,
} from './verification-type'
export {
  NameMatchResult,
  NAME_MATCH_LEVELS,
  type NameMatchLevel,
} from './name-match-result'

// Re-export shared identity value objects
export { BVN } from '@/domain/shared/value-objects'
export { NIN } from '@/domain/shared/value-objects'
