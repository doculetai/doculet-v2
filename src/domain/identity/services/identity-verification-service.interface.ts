/**
 * Identity Verification Service Interface
 *
 * Domain-level interface for identity verification operations.
 * This interface defines the contract for external identity verification providers
 * (e.g., Dojah) and can be implemented by different adapters.
 *
 * Supports verification of Nigerian identity documents:
 * - BVN (Bank Verification Number)
 * - NIN (National Identification Number)
 * - Face verification with liveness detection
 *
 * Following Clean Architecture principles, this interface lives in the domain
 * layer so the application layer can depend on it without coupling to
 * infrastructure details.
 */

import { Result } from '@/domain/shared/types'
import { IdentityApiError } from '@/domain/shared/errors'
import { BVN, NIN } from '@/domain/shared/value-objects'
import { NameMatchResult } from '../value-objects'
import type {
  BVNVerificationResult,
  NINVerificationResult,
  FaceVerificationResult,
} from '../aggregates/identity-verification'

// ============================================================================
// Identity Verification DTOs - Domain-level data transfer objects
// ============================================================================

/**
 * Face verification matching target
 */
export type FaceMatchTarget = 'bvn' | 'nin'

/**
 * BVN verification request parameters
 */
export interface BVNVerificationParams {
  /** The BVN to verify */
  bvn: BVN
  /** Name provided by the user for matching */
  providedName: string
}

/**
 * Advanced BVN verification request with additional matching criteria
 */
export interface BVNAdvancedVerificationParams {
  /** The BVN to verify */
  bvn: BVN
  /** First name for matching */
  firstName: string
  /** Last name for matching */
  lastName: string
  /** Date of birth for matching (YYYY-MM-DD format) */
  dob?: string
  /** Full name provided by the user */
  providedName: string
}

/**
 * NIN verification request parameters
 */
export interface NINVerificationParams {
  /** The NIN to verify */
  nin: NIN
  /** Name provided by the user for matching */
  providedName: string
}

/**
 * Face verification request parameters
 */
export interface FaceVerificationParams {
  /** Base64 encoded selfie image */
  selfieBase64: string
  /** BVN to match face against (optional) */
  bvn?: BVN
  /** NIN to match face against (optional) */
  nin?: NIN
}

/**
 * Enhanced BVN verification result with all available data
 */
export interface BVNVerificationData {
  /** Whether verification was successful */
  verified: boolean
  /** Name match result between provided and verified names */
  nameMatch: NameMatchResult
  /** Full verified name from BVN records */
  verifiedName: string
  /** Date of birth (YYYY-MM-DD format) */
  dateOfBirth?: string
  /** Primary phone number */
  phoneNumber?: string
  /** Base64 encoded photo from BVN records */
  photoUrl?: string
  /** External API response identifier */
  apiResponseId?: string
}

/**
 * Enhanced NIN verification result with all available data
 */
export interface NINVerificationData {
  /** Whether verification was successful */
  verified: boolean
  /** Name match result between provided and verified names */
  nameMatch: NameMatchResult
  /** Full verified name from NIN records */
  verifiedName: string
  /** Date of birth (YYYY-MM-DD format) */
  dateOfBirth?: string
  /** Gender from NIN records */
  gender?: string
  /** Base64 encoded photo from NIN records */
  photoUrl?: string
  /** External API response identifier */
  apiResponseId?: string
}

/**
 * Enhanced face verification result
 */
export interface FaceVerificationData {
  /** Whether verification was successful */
  verified: boolean
  /** Liveness detection score (0-100) */
  livenessScore: number
  /** Face match score if compared against ID photo (0-100) */
  faceMatchScore?: number
  /** Which ID type the face was matched against */
  matchedAgainst?: FaceMatchTarget
  /** External API response identifier */
  apiResponseId?: string
}

/**
 * Phone number verification request parameters
 */
export interface PhoneVerificationParams {
  /** Phone number to verify */
  phoneNumber: string
}

/**
 * Phone verification result
 */
export interface PhoneVerificationData {
  /** Whether the phone number was verified */
  verified: boolean
  /** Name associated with the phone number */
  name?: string
  /** Gender if available */
  gender?: string
  /** Date of birth if available */
  dateOfBirth?: string
  /** National ID if available */
  nationalId?: string
}

// ============================================================================
// Identity Verification Service Interface
// ============================================================================

/**
 * Identity Verification Service Interface
 *
 * Defines the contract for identity verification operations.
 * Implementations should handle provider-specific details and
 * convert responses to domain types.
 */
export interface IIdentityVerificationService {
  /**
   * Verify a BVN (Bank Verification Number)
   *
   * Looks up the BVN in the central database and compares
   * the returned name against the provided name.
   *
   * @param bvn - The BVN value object to verify
   * @param providedName - The name provided by the user for matching
   * @returns Result containing verification data or error
   */
  verifyBVN(
    bvn: BVN,
    providedName: string
  ): Promise<Result<BVNVerificationResult, IdentityApiError>>

  /**
   * Verify a NIN (National Identification Number)
   *
   * Looks up the NIN in the national database and compares
   * the returned name against the provided name.
   *
   * @param nin - The NIN value object to verify
   * @param providedName - The name provided by the user for matching
   * @returns Result containing verification data or error
   */
  verifyNIN(
    nin: NIN,
    providedName: string
  ): Promise<Result<NINVerificationResult, IdentityApiError>>

  /**
   * Verify a face with liveness detection
   *
   * Performs liveness detection on the selfie and optionally
   * compares the face against a BVN or NIN photo.
   *
   * @param params - Face verification parameters
   * @returns Result containing verification data or error
   */
  verifyFace(params: FaceVerificationParams): Promise<Result<FaceVerificationResult, IdentityApiError>>

  /**
   * Check if the identity service is properly configured
   *
   * @returns true if all required credentials are present
   */
  isConfigured(): boolean
}

/**
 * Extended Identity Verification Service Interface
 *
 * Optional extended interface with additional verification capabilities.
 * Not all providers may support these operations.
 */
export interface IIdentityVerificationServiceExtended extends IIdentityVerificationService {
  /**
   * Verify BVN with advanced matching criteria
   *
   * Performs BVN verification with additional validation
   * against first name, last name, and optionally date of birth.
   *
   * @param params - Advanced BVN verification parameters
   * @returns Result containing verification data or error
   */
  verifyBVNAdvanced(
    params: BVNAdvancedVerificationParams
  ): Promise<Result<BVNVerificationResult, IdentityApiError>>

  /**
   * Verify a phone number
   *
   * Looks up the phone number to retrieve associated identity information.
   *
   * @param params - Phone verification parameters
   * @returns Result containing verification data or error
   */
  verifyPhone(
    params: PhoneVerificationParams
  ): Promise<Result<PhoneVerificationData, IdentityApiError>>

  /**
   * Compare two faces
   *
   * Compares a selfie against an ID photo to verify identity.
   *
   * @param selfieBase64 - Base64 encoded selfie image
   * @param referenceBase64 - Base64 encoded reference image
   * @returns Result containing match score or error
   */
  compareFaces(
    selfieBase64: string,
    referenceBase64: string
  ): Promise<Result<{ match: boolean; confidence: number }, IdentityApiError>>

  /**
   * Perform liveness check only
   *
   * Checks if the provided image is of a live person
   * without performing face matching.
   *
   * @param selfieBase64 - Base64 encoded selfie image
   * @returns Result containing liveness data or error
   */
  checkLiveness(
    selfieBase64: string
  ): Promise<Result<{ isLive: boolean; confidence: number }, IdentityApiError>>
}
