/**
 * Fraud Signal Mapper
 *
 * Maps FraudSignal entity to FraudSignalDTO.
 */

import { BaseMapper } from '@/application/shared/mappers'
import type { FraudSignal } from '@/domain/verification/entities/fraud-signal'
import type { FraudSignalDTO } from '../dto'

/**
 * Maps FraudSignal entity to FraudSignalDTO
 */
export class FraudSignalMapper extends BaseMapper<FraudSignal, FraudSignalDTO> {
  toDto(signal: FraudSignal): FraudSignalDTO {
    return {
      id: signal.id.value,
      signalType: signal.signalType,
      severity: signal.severity.value,
      description: signal.description,
      evidence: signal.evidence ?? null,
      detectedAt: signal.detectedAt.toISOString(),
      source: signal.source,
    }
  }
}

/**
 * Singleton instance for convenience
 */
export const fraudSignalMapper = new FraudSignalMapper()
