/**
 * IPEDS Service Adapter
 *
 * Adapter that implements IIPEDSService interface for use in application layer.
 * This allows the application layer to depend on an interface rather than
 * directly on infrastructure.
 */

import { IPEDSRepository } from '@/infrastructure/persistence/ipeds-repository'
import type { IPEDSInstitution } from '../ipeds/types'
import type { IIPEDSService } from '@/application/verification/services/combined-verification-service'

export class IPEDSServiceAdapter implements IIPEDSService {
  constructor(private readonly ipedsRepository: IPEDSRepository) {}

  async findByUnitId(unitid: string): Promise<IPEDSInstitution | null> {
    return await this.ipedsRepository.findByUnitId(unitid)
  }

  calculateTotalCOA(institution: IPEDSInstitution): number {
    const tuition = institution.tuitionOutStateCents ?? 0
    const fees = institution.feesOutStateCents ?? 0
    const roomBoard = institution.roomBoardCents ?? 0
    return tuition + fees + roomBoard
  }
}

