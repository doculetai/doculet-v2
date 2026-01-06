/**
 * Verification Result Mapper
 *
 * Maps VerificationResult entity to VerificationResultDTO.
 */

import { BaseMapper } from '@/application/shared/mappers'
import type { VerificationResult } from '@/domain/verification/entities/verification-result'
import type { VerificationResultDTO } from '../dto'

/**
 * Maps VerificationResult entity to VerificationResultDTO
 */
export class VerificationResultMapper extends BaseMapper<VerificationResult, VerificationResultDTO> {
  toDto(result: VerificationResult): VerificationResultDTO {
    return {
      id: result.id.value,
      stepType: result.stepType,
      success: result.success,
      confidence: result.confidence.value,
      executedAt: result.executedAt.toISOString(),
      durationMs: result.durationMs,
      errorMessage: result.errorMessage ?? null,
    }
  }
}

/**
 * Singleton instance for convenience
 */
export const verificationResultMapper = new VerificationResultMapper()
