/**
 * Dojah Translator (Anti-Corruption Layer)
 *
 * Translates between Dojah API responses and domain models.
 * Protects the domain from external API changes and normalizes data.
 *
 * Responsibilities:
 * - Parse and validate raw API responses
 * - Normalize data formats (dates, names, etc.)
 * - Map to domain value objects and entities
 * - Handle edge cases and missing data
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { BVN, NIN } from '@/domain/shared/value-objects'
import { NameMatchResult } from '@/domain/identity/value-objects'
import type {
  BVNVerificationResult,
  NINVerificationResult,
  FaceVerificationResult,
} from '@/domain/identity/aggregates/identity-verification'
import type {
  DojahBVNRawResponse,
  DojahNINRawResponse,
  DojahLivenessRawResponse,
  DojahFaceMatchRawResponse,
  DojahNormalizedPerson,
  DojahNormalizedAddress,
  DojahNormalizedBVNResult,
  DojahNormalizedNINResult,
  DojahNormalizedLivenessResult,
  DojahNormalizedFaceMatchResult,
  DojahErrorCode,
} from './external-types'
import { DojahErrorCodes } from './external-types'

// ============================================================================
// Dojah Translator Class
// ============================================================================

export class DojahTranslator {
  // ==========================================================================
  // BVN Translation
  // ==========================================================================

  /**
   * Normalize raw BVN response to intermediate format
   */
  static normalizeBVNResponse(raw: DojahBVNRawResponse): DojahNormalizedBVNResult {
    const person = this.extractPerson({
      firstName: raw.first_name,
      middleName: raw.middle_name,
      lastName: raw.last_name,
      dateOfBirth: raw.date_of_birth,
      gender: raw.gender,
      phone: raw.phone_number1 || raw.phone_number2,
      email: raw.email,
      photoBase64: raw.image,
      address: {
        line1: raw.residential_address,
        stateOfResidence: raw.state_of_residence,
        lgaOfResidence: raw.lga_of_residence,
        stateOfOrigin: raw.state_of_origin,
        lgaOfOrigin: raw.lga_of_origin,
        nationality: raw.nationality,
      },
    })

    return {
      verified: true,
      bvn: raw.bvn,
      person,
      enrollmentBank: raw.enrollment_bank ?? null,
      enrollmentBranch: raw.enrollment_branch ?? null,
      levelOfAccount: raw.level_of_account ?? null,
      watchListed: raw.watch_listed ?? false,
      registrationDate: this.parseDate(raw.registration_date),
    }
  }

  /**
   * Translate normalized BVN result to domain BVNVerificationResult
   */
  static translateBVNToDomain(
    normalized: DojahNormalizedBVNResult,
    providedName: string
  ): BVNVerificationResult {
    const nameMatch = this.calculateNameMatch(providedName, normalized.person.fullName, {
      firstName: normalized.person.firstName,
      lastName: normalized.person.lastName,
    })

    return {
      verified: normalized.verified,
      nameMatch,
      verifiedName: normalized.person.fullName,
      dateOfBirth: normalized.person.dateOfBirth?.toISOString().split('T')[0],
      phoneNumber: normalized.person.phone ?? undefined,
      photoUrl: normalized.person.photoBase64 ?? undefined,
    }
  }

  /**
   * Full translation from raw BVN response to domain result
   */
  static translateBVN(
    raw: DojahBVNRawResponse,
    providedName: string
  ): BVNVerificationResult {
    const normalized = this.normalizeBVNResponse(raw)
    return this.translateBVNToDomain(normalized, providedName)
  }

  // ==========================================================================
  // NIN Translation
  // ==========================================================================

  /**
   * Normalize raw NIN response to intermediate format
   */
  static normalizeNINResponse(raw: DojahNINRawResponse): DojahNormalizedNINResult {
    const person = this.extractPerson({
      firstName: raw.first_name,
      middleName: raw.middle_name,
      lastName: raw.last_name,
      dateOfBirth: raw.date_of_birth,
      gender: raw.gender,
      phone: raw.phone,
      email: raw.email,
      photoBase64: raw.photo,
      address: {
        line1: raw.address,
        stateOfOrigin: raw.state_of_origin,
        lgaOfOrigin: raw.lga_of_origin,
        nationality: raw.nationality,
      },
    })

    return {
      verified: true,
      nin: raw.nin,
      person,
    }
  }

  /**
   * Translate normalized NIN result to domain NINVerificationResult
   */
  static translateNINToDomain(
    normalized: DojahNormalizedNINResult,
    providedName: string
  ): NINVerificationResult {
    const nameMatch = this.calculateNameMatch(providedName, normalized.person.fullName, {
      firstName: normalized.person.firstName,
      lastName: normalized.person.lastName,
    })

    return {
      verified: normalized.verified,
      nameMatch,
      verifiedName: normalized.person.fullName,
      dateOfBirth: normalized.person.dateOfBirth?.toISOString().split('T')[0],
      gender: normalized.person.gender !== 'unknown' ? normalized.person.gender : undefined,
      photoUrl: normalized.person.photoBase64 ?? undefined,
    }
  }

  /**
   * Full translation from raw NIN response to domain result
   */
  static translateNIN(
    raw: DojahNINRawResponse,
    providedName: string
  ): NINVerificationResult {
    const normalized = this.normalizeNINResponse(raw)
    return this.translateNINToDomain(normalized, providedName)
  }

  // ==========================================================================
  // Liveness & Face Match Translation
  // ==========================================================================

  /**
   * Normalize liveness check response
   */
  static normalizeLivenessResponse(
    raw: DojahLivenessRawResponse
  ): DojahNormalizedLivenessResult {
    return {
      isLive: raw.liveness_check ?? false,
      confidenceScore: this.normalizeConfidenceScore(raw.confidence),
      faceDetected: raw.face_detected ?? false,
    }
  }

  /**
   * Normalize face match response
   */
  static normalizeFaceMatchResponse(
    raw: DojahFaceMatchRawResponse,
    matchedAgainst: 'bvn' | 'nin' | 'image'
  ): DojahNormalizedFaceMatchResult {
    return {
      isMatch: raw.face_match ?? false,
      confidenceScore: this.normalizeConfidenceScore(raw.confidence),
      matchedAgainst,
    }
  }

  /**
   * Translate liveness and optional face match to domain FaceVerificationResult
   */
  static translateFaceToDomain(
    liveness: DojahNormalizedLivenessResult,
    faceMatch?: DojahNormalizedFaceMatchResult
  ): FaceVerificationResult {
    const result: FaceVerificationResult = {
      verified: liveness.isLive,
      livenessScore: liveness.confidenceScore,
    }

    if (faceMatch && faceMatch.isMatch) {
      result.faceMatchScore = faceMatch.confidenceScore
      result.matchedAgainst = faceMatch.matchedAgainst === 'image'
        ? undefined
        : faceMatch.matchedAgainst
    }

    return result
  }

  // ==========================================================================
  // Error Translation
  // ==========================================================================

  /**
   * Translate Dojah error message to error code
   */
  static translateErrorCode(message: string): DojahErrorCode {
    const lowerMessage = message.toLowerCase()

    if (lowerMessage.includes('invalid bvn') || lowerMessage.includes('bvn not found')) {
      return DojahErrorCodes.INVALID_BVN
    }
    if (lowerMessage.includes('invalid nin') || lowerMessage.includes('nin not found')) {
      return DojahErrorCodes.INVALID_NIN
    }
    if (lowerMessage.includes('not found') || lowerMessage.includes('no record')) {
      return DojahErrorCodes.NOT_FOUND
    }
    if (lowerMessage.includes('rate') || lowerMessage.includes('limit') || lowerMessage.includes('throttl')) {
      return DojahErrorCodes.RATE_LIMITED
    }
    if (lowerMessage.includes('unauthorized') || lowerMessage.includes('authentication')) {
      return DojahErrorCodes.UNAUTHORIZED
    }
    if (lowerMessage.includes('unavailable') || lowerMessage.includes('maintenance')) {
      return DojahErrorCodes.SERVICE_UNAVAILABLE
    }
    if (lowerMessage.includes('invalid image') || lowerMessage.includes('image quality')) {
      return DojahErrorCodes.INVALID_IMAGE
    }
    if (lowerMessage.includes('face not detected') || lowerMessage.includes('no face')) {
      return DojahErrorCodes.FACE_NOT_DETECTED
    }
    if (lowerMessage.includes('liveness') || lowerMessage.includes('spoof')) {
      return DojahErrorCodes.LIVENESS_FAILED
    }
    if (lowerMessage.includes('network') || lowerMessage.includes('connection') || lowerMessage.includes('timeout')) {
      return DojahErrorCodes.NETWORK_ERROR
    }

    return DojahErrorCodes.UNKNOWN
  }

  /**
   * Check if error is retryable
   */
  static isRetryableError(code: DojahErrorCode): boolean {
    const retryableCodes: DojahErrorCode[] = [
      DojahErrorCodes.RATE_LIMITED,
      DojahErrorCodes.SERVICE_UNAVAILABLE,
      DojahErrorCodes.NETWORK_ERROR,
    ]
    return retryableCodes.includes(code)
  }

  // ==========================================================================
  // Value Object Creation
  // ==========================================================================

  /**
   * Create BVN value object from raw string with validation
   */
  static createBVN(value: string): Result<BVN, ValidationError> {
    // Clean the value
    const cleaned = this.cleanIdentifier(value)
    return BVN.create(cleaned)
  }

  /**
   * Create NIN value object from raw string with validation
   */
  static createNIN(value: string): Result<NIN, ValidationError> {
    // Clean the value
    const cleaned = this.cleanIdentifier(value)
    return NIN.create(cleaned)
  }

  // ==========================================================================
  // Private Helper Methods
  // ==========================================================================

  /**
   * Extract and normalize person data from various sources
   */
  private static extractPerson(data: {
    firstName: string
    middleName?: string
    lastName: string
    dateOfBirth?: string
    gender?: string
    phone?: string
    email?: string
    photoBase64?: string
    address?: Partial<DojahNormalizedAddress>
  }): DojahNormalizedPerson {
    const firstName = this.normalizeName(data.firstName)
    const middleName = data.middleName ? this.normalizeName(data.middleName) : null
    const lastName = this.normalizeName(data.lastName)

    return {
      firstName,
      middleName,
      lastName,
      fullName: this.buildFullName(firstName, middleName, lastName),
      dateOfBirth: this.parseDate(data.dateOfBirth),
      gender: this.normalizeGender(data.gender),
      phone: this.normalizePhone(data.phone),
      email: this.normalizeEmail(data.email),
      photoBase64: data.photoBase64 ?? null,
      address: data.address ? this.normalizeAddress(data.address) : null,
    }
  }

  /**
   * Normalize name string (capitalize properly, trim whitespace)
   */
  private static normalizeName(name: string | undefined | null): string {
    if (!name) return ''
    return name
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  }

  /**
   * Build full name from parts
   */
  private static buildFullName(
    firstName: string,
    middleName: string | null,
    lastName: string
  ): string {
    const parts = [firstName, middleName, lastName].filter(Boolean)
    return parts.join(' ')
  }

  /**
   * Parse date string in various formats
   */
  private static parseDate(dateStr: string | undefined | null): Date | null {
    if (!dateStr) return null

    // Try various date formats
    const formats = [
      // ISO format
      /^\d{4}-\d{2}-\d{2}/,
      // DD-MM-YYYY
      /^(\d{2})-(\d{2})-(\d{4})$/,
      // DD/MM/YYYY
      /^(\d{2})\/(\d{2})\/(\d{4})$/,
      // YYYY/MM/DD
      /^(\d{4})\/(\d{2})\/(\d{2})$/,
    ]

    // Try ISO format first
    const isoFormat = formats[0]
    if (isoFormat && isoFormat.test(dateStr)) {
      const parsed = new Date(dateStr)
      if (!isNaN(parsed.getTime())) return parsed
    }

    // Try DD-MM-YYYY or DD/MM/YYYY
    const ddmmyyyy = dateStr.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/)
    if (ddmmyyyy) {
      const day = ddmmyyyy[1]
      const month = ddmmyyyy[2]
      const year = ddmmyyyy[3]
      if (day && month && year) {
        const parsed = new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
        if (!isNaN(parsed.getTime())) return parsed
      }
    }

    // Try parsing as-is
    const parsed = new Date(dateStr)
    return isNaN(parsed.getTime()) ? null : parsed
  }

  /**
   * Normalize gender string
   */
  private static normalizeGender(gender: string | undefined | null): 'male' | 'female' | 'unknown' {
    if (!gender) return 'unknown'
    const normalized = gender.toLowerCase().trim()
    if (normalized === 'male' || normalized === 'm') return 'male'
    if (normalized === 'female' || normalized === 'f') return 'female'
    return 'unknown'
  }

  /**
   * Normalize phone number
   */
  private static normalizePhone(phone: string | undefined | null): string | null {
    if (!phone) return null
    // Remove all non-digit characters except leading +
    const cleaned = phone.replace(/[^\d+]/g, '')
    if (cleaned.length < 10) return null
    return cleaned
  }

  /**
   * Normalize email
   */
  private static normalizeEmail(email: string | undefined | null): string | null {
    if (!email) return null
    const trimmed = email.trim().toLowerCase()
    // Basic email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return null
    return trimmed
  }

  /**
   * Normalize address data
   */
  private static normalizeAddress(
    data: Partial<DojahNormalizedAddress>
  ): DojahNormalizedAddress {
    return {
      line1: data.line1?.trim() ?? null,
      stateOfResidence: data.stateOfResidence?.trim() ?? null,
      lgaOfResidence: data.lgaOfResidence?.trim() ?? null,
      stateOfOrigin: data.stateOfOrigin?.trim() ?? null,
      lgaOfOrigin: data.lgaOfOrigin?.trim() ?? null,
      nationality: data.nationality?.trim() ?? null,
    }
  }

  /**
   * Normalize confidence score to 0-100 range
   */
  private static normalizeConfidenceScore(score: number | undefined | null): number {
    if (score === undefined || score === null) return 0
    // If score is decimal (0-1), convert to percentage
    if (score >= 0 && score <= 1) {
      return Math.round(score * 100)
    }
    // Clamp to 0-100
    return Math.max(0, Math.min(100, Math.round(score)))
  }

  /**
   * Clean identifier (BVN/NIN) by removing spaces and non-alphanumeric chars
   */
  private static cleanIdentifier(value: string): string {
    return value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
  }

  /**
   * Calculate name match between provided and verified names
   */
  private static calculateNameMatch(
    providedName: string,
    verifiedName: string,
    nameParts: { firstName: string; lastName: string }
  ): NameMatchResult {
    const providedParts = providedName.toLowerCase().split(/\s+/)
    const firstNameMatch = providedParts[0] === nameParts.firstName.toLowerCase()
    const lastNameMatch = providedParts[providedParts.length - 1] === nameParts.lastName.toLowerCase()

    const result = NameMatchResult.fromNameComparison(providedName, verifiedName, {
      firstName: firstNameMatch,
      lastName: lastNameMatch,
    })

    // If result creation fails, create a fallback
    if (!Result.isOk(result)) {
      const fallbackResult = NameMatchResult.create({
        providedName: providedName || 'Unknown',
        verifiedName: verifiedName || 'Unknown',
        similarityScore: 0,
      })
      if (Result.isOk(fallbackResult)) {
        return fallbackResult.value
      }
      // This should never happen, but TypeScript needs it
      throw new Error('Failed to create NameMatchResult')
    }

    return result.value
  }
}
