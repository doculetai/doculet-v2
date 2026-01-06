/**
 * Identity Services
 *
 * Exports all domain service interfaces for the identity bounded context.
 */

export {
  // Interfaces
  type IIdentityVerificationService,
  type IIdentityVerificationServiceExtended,

  // DTOs and Types
  type BVNVerificationParams,
  type BVNAdvancedVerificationParams,
  type NINVerificationParams,
  type FaceVerificationParams,
  type BVNVerificationData,
  type NINVerificationData,
  type FaceVerificationData,
  type PhoneVerificationParams,
  type PhoneVerificationData,
  type FaceMatchTarget,
} from './identity-verification-service.interface'
