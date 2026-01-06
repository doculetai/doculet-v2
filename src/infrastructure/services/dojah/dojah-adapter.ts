/**
 * Dojah Domain Adapter
 *
 * Service layer that uses the Dojah client and ACL translator
 * to convert Dojah API responses to domain value objects.
 * This protects the domain from external API changes.
 */

import { Result } from '@/domain/shared/types'
import { BVN, NIN } from '@/domain/shared/value-objects'
import { IdentityApiError } from '@/domain/shared/errors'
import type {
  BVNVerificationResult as DomainBVNResult,
  NINVerificationResult as DomainNINResult,
  FaceVerificationResult as DomainFaceResult,
} from '@/domain/identity/aggregates/identity-verification'
import { DojahClient, createDojahClient } from './dojah-client'
import type { DojahConfig } from './types'
import { DojahTranslator } from '@/infrastructure/acl/dojah'
import type {
  IIdentityVerificationService as IDomainIdentityVerificationService,
  FaceVerificationParams as DomainFaceVerificationParams,
} from '@/domain/identity/services'

/**
 * Interface for identity verification service (infrastructure-level)
 * @deprecated Use IIdentityVerificationService from @/domain/identity/services instead
 * This interface is kept for backwards compatibility but implementations
 * should implement the domain interface.
 */
export interface IIdentityVerificationService {
  verifyBVN(bvn: BVN, providedName: string): Promise<Result<DomainBVNResult, IdentityApiError>>
  verifyNIN(nin: NIN, providedName: string): Promise<Result<DomainNINResult, IdentityApiError>>
  verifyFace(params: {
    selfieBase64: string
    bvn?: BVN
    nin?: NIN
  }): Promise<Result<DomainFaceResult, IdentityApiError>>
  isConfigured(): boolean
}

/**
 * Dojah implementation of identity verification service
 *
 * Implements the domain-level IIdentityVerificationService interface to provide
 * dependency inversion - the domain layer defines the interface,
 * and this infrastructure adapter implements it.
 */
export class DojahIdentityService implements IDomainIdentityVerificationService {
  private readonly client: DojahClient

  constructor(config?: Partial<DojahConfig>) {
    this.client = createDojahClient(config)
  }

  /**
   * Check if the service is properly configured
   */
  isConfigured(): boolean {
    return this.client.isConfigured()
  }

  /**
   * Verify a BVN and return domain-compatible result
   */
  async verifyBVN(
    bvn: BVN,
    providedName: string
  ): Promise<Result<DomainBVNResult, IdentityApiError>> {
    const result = await this.client.verifyBVN(bvn.value)

    if (!result.verified || !result.data) {
      // Translate error code for potential logging or specific error handling
      DojahTranslator.translateErrorCode(result.error || 'Unknown error')
      return Result.fail(new IdentityApiError(result.error || 'BVN verification failed'))
    }

    // Use ACL translator to convert raw response to domain model
    const domainResult = DojahTranslator.translateBVN(result.data, providedName)
    return Result.ok(domainResult)
  }

  /**
   * Verify a BVN with name matching
   */
  async verifyBVNAdvanced(params: {
    bvn: BVN
    firstName: string
    lastName: string
    dob?: string
    providedName: string
  }): Promise<Result<DomainBVNResult, IdentityApiError>> {
    const result = await this.client.verifyBVNAdvanced({
      bvn: params.bvn.value,
      firstName: params.firstName,
      lastName: params.lastName,
      dob: params.dob,
    })

    if (!result.verified || !result.data) {
      return Result.fail(new IdentityApiError(result.error || 'BVN verification failed'))
    }

    // Use ACL translator to convert raw response to domain model
    const domainResult = DojahTranslator.translateBVN(result.data, params.providedName)
    return Result.ok(domainResult)
  }

  /**
   * Verify a NIN and return domain-compatible result
   */
  async verifyNIN(
    nin: NIN,
    providedName: string
  ): Promise<Result<DomainNINResult, IdentityApiError>> {
    const result = await this.client.verifyNIN(nin.value)

    if (!result.verified || !result.data) {
      return Result.fail(new IdentityApiError(result.error || 'NIN verification failed'))
    }

    // Use ACL translator to convert raw response to domain model
    const domainResult = DojahTranslator.translateNIN(result.data, providedName)
    return Result.ok(domainResult)
  }

  /**
   * Verify face with liveness and optional matching against BVN/NIN photo
   */
  async verifyFace(
    params: DomainFaceVerificationParams
  ): Promise<Result<DomainFaceResult, IdentityApiError>> {
    // First, perform liveness check
    const livenessResult = await this.client.livenessCheck(params.selfieBase64)

    if (!livenessResult.isLive) {
      return Result.fail(new IdentityApiError(livenessResult.error || 'Liveness check failed'))
    }

    // Use ACL translator to normalize liveness result
    const normalizedLiveness = livenessResult.data
      ? DojahTranslator.normalizeLivenessResponse(livenessResult.data)
      : { isLive: livenessResult.isLive, confidenceScore: livenessResult.confidence ?? 100, faceDetected: true }

    // If BVN provided, compare faces
    if (params.bvn) {
      const faceMatchResult = await this.client.compareFaces({
        selfieBase64: params.selfieBase64,
        bvn: params.bvn.value,
      })

      if (!faceMatchResult.match) {
        return Result.fail(
          new IdentityApiError(faceMatchResult.error || 'Face does not match BVN photo')
        )
      }

      // Use ACL translator to normalize face match result
      const normalizedFaceMatch = faceMatchResult.data
        ? DojahTranslator.normalizeFaceMatchResponse(faceMatchResult.data, 'bvn')
        : { isMatch: faceMatchResult.match, confidenceScore: faceMatchResult.confidence ?? 0, matchedAgainst: 'bvn' as const }

      // Translate to domain result
      const domainResult = DojahTranslator.translateFaceToDomain(normalizedLiveness, normalizedFaceMatch)
      return Result.ok(domainResult)
    }

    // Translate to domain result (liveness only)
    const domainResult = DojahTranslator.translateFaceToDomain(normalizedLiveness)
    return Result.ok(domainResult)
  }
}

/**
 * Create a Dojah identity service instance
 *
 * Returns an implementation of the domain IIdentityVerificationService interface.
 */
export function createIdentityService(config?: Partial<DojahConfig>): IDomainIdentityVerificationService {
  return new DojahIdentityService(config)
}
