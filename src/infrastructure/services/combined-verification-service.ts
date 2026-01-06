/**
 * Combined Verification Service
 * 
 * Aggregates financial documents from students and sponsors,
 * optionally includes Mono-linked bank balances,
 * and compares against IPEDS requirements when available.
 */

import type { IDocumentRepository } from '@/domain/document/repositories/document-repository'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'
import { MonoVerificationService, type MonoBalanceVerification } from './mono-verification-service'
import { IPEDSRepository } from '@/infrastructure/persistence/ipeds-repository'
import { createClient } from '@/infrastructure/persistence/supabase/client'
import type { IPEDSInstitution } from '../ipeds/types'
import { Result } from '@/domain/shared/types'

// ============================================================================
// Types
// ============================================================================

export interface VerifiedDocument {
  id: string
  type: string
  amountCents: number
  currency: string
  verifiedAt: Date | null
  status: string
}

export interface CombinedVerificationResult {
  student: {
    documents: VerifiedDocument[]
    documentsTotalCents: number
    monoAccounts: MonoBalanceVerification[]
    monoTotalCents: number
    totalCents: number // documents + mono (if included)
    tier: 'document' | 'bank_confirmed' | 'mixed'
  }
  sponsors: Array<{
    sponsorId: string
    sponsorName: string
    documents: VerifiedDocument[]
    documentsTotalCents: number
    monoAccounts?: MonoBalanceVerification[]
    monoTotalCents: number
    totalCents: number
    commitmentCents: number | null
    tier: 'document' | 'bank_confirmed' | 'mixed'
  }>
  combined: {
    totalVerifiedCents: number
    totalCommittedCents: number
  }
  ipedsComparison?: {
    university: IPEDSInstitution
    requiredCOACents: number
    sufficiency: 'sufficient' | 'insufficient'
    gapCents: number
    coveragePercent: number
  }
  canGenerateCertificate: boolean
  missingParties: string[]
}

// ============================================================================
// Service
// ============================================================================

export class CombinedVerificationService {
  private monoService: MonoVerificationService
  private ipedsRepository: IPEDSRepository | null = null

  constructor(
    private readonly documentRepository: IDocumentRepository,
    private readonly sponsorshipRepository: ISponsorshipRepository,
    bankAccountRepository: IBankAccountRepository
  ) {
    this.monoService = new MonoVerificationService(bankAccountRepository)
  }

  private async getIPEDSRepository(): Promise<IPEDSRepository> {
    if (!this.ipedsRepository) {
      const client = await createClient()
      this.ipedsRepository = new IPEDSRepository(client)
    }
    return this.ipedsRepository
  }

  /**
   * Aggregate student and sponsor documents with Mono balances
   */
  async aggregateWithMono(
    studentId: string,
    includeMono: boolean = true
  ): Promise<CombinedVerificationResult> {
    // 1. Get student documents
    const studentDocsResult = await this.documentRepository.findByUserId(studentId, {
      filters: {
        status: 'verified', // Only verified documents
      },
      page: 1,
      limit: 100,
    })

    const studentDocs = this.mapDocumentsToVerified(studentDocsResult.documents)
    const studentDocsTotal = this.sumAmounts(studentDocs)

    // 2. Get student Mono balances (if included)
    let studentMonoTotal = 0
    let studentMonoAccounts: MonoBalanceVerification[] = []
    if (includeMono) {
      const monoResult = await this.monoService.getMonoBalances(studentId, false)
      if (Result.isOk(monoResult)) {
        studentMonoAccounts = monoResult.value.accounts
        studentMonoTotal = monoResult.value.totalCents
      }
    }

    // 3. Get sponsors + their documents + Mono
    const sponsorshipsResult = await this.sponsorshipRepository.findByStudentId(studentId, {
      filters: {
        status: 'accepted', // Only accepted sponsorships
      },
      page: 1,
      limit: 100,
    })

    const sponsorData = await Promise.all(
      sponsorshipsResult.sponsorships.map(async (sponsorship) => {
        const sponsorId = sponsorship.sponsorId.value

        // Get sponsor documents
        const sponsorDocsResult = await this.documentRepository.findByUserId(sponsorId, {
          filters: {
            status: 'verified',
          },
          page: 1,
          limit: 100,
        })

        const docs = this.mapDocumentsToVerified(sponsorDocsResult.documents)
        const docsTotal = this.sumAmounts(docs)

        // Sponsor Mono (if they linked accounts)
        let sponsorMonoAccounts: MonoBalanceVerification[] = []
        let monoTotal = 0
        if (includeMono) {
          const sponsorMonoResult = await this.monoService.getMonoBalances(sponsorId, false)
          if (Result.isOk(sponsorMonoResult)) {
            sponsorMonoAccounts = sponsorMonoResult.value.accounts
            monoTotal = sponsorMonoResult.value.totalCents
          }
        }

        // Get sponsor name from sponsorship (using a type assertion since sponsorName might be added dynamically)
        const sponsorName = (sponsorship as any).sponsorName || 'Unknown Sponsor'
        const commitmentCents = sponsorship.commitment?.amountCents ?? null

        return {
          sponsorId,
          sponsorName,
          documents: docs,
          documentsTotalCents: docsTotal,
          monoAccounts: sponsorMonoAccounts,
          monoTotalCents: monoTotal,
          totalCents: docsTotal + monoTotal,
          commitmentCents,
          tier: (monoTotal > 0 && docsTotal > 0 ? 'mixed' : monoTotal > 0 ? 'bank_confirmed' : 'document') as 'document' | 'bank_confirmed' | 'mixed',
        }
      })
    )

    // 4. Calculate combined
    const studentTotal = studentDocsTotal + (includeMono ? studentMonoTotal : 0)
    const sponsorTotal = sponsorData.reduce((sum, s) => sum + s.totalCents, 0)
    const combinedTotal = studentTotal + sponsorTotal
    const totalCommitted = sponsorData.reduce((sum, s) => sum + (s.commitmentCents ?? 0), 0)

    // 5. Determine student tier
    const studentTier =
      studentMonoTotal > 0 && studentDocsTotal > 0
        ? 'mixed'
        : studentMonoTotal > 0
          ? 'bank_confirmed'
          : 'document'

    // 6. Check if all parties have verified documents
    const missingParties: string[] = []
    if (studentDocsTotal === 0 && studentMonoTotal === 0) {
      missingParties.push('student')
    }
    sponsorData.forEach((sponsor) => {
      if (sponsor.totalCents === 0) {
        missingParties.push(`sponsor:${sponsor.sponsorId}`)
      }
    })

    const canGenerateCertificate = missingParties.length === 0

    return {
      student: {
        documents: studentDocs,
        documentsTotalCents: studentDocsTotal,
        monoAccounts: studentMonoAccounts,
        monoTotalCents: studentMonoTotal,
        totalCents: studentTotal,
        tier: studentTier,
      },
      sponsors: sponsorData,
      combined: {
        totalVerifiedCents: combinedTotal,
        totalCommittedCents: totalCommitted,
      },
      canGenerateCertificate,
      missingParties,
    }
  }

  /**
   * Compare aggregated result with IPEDS requirements
   */
  async compareWithIPEDS(
    result: CombinedVerificationResult,
    ipedsId: string
  ): Promise<CombinedVerificationResult> {
    try {
      const repository = await this.getIPEDSRepository()
      const institution = await repository.findByUnitId(ipedsId)

      if (!institution) {
        return result // No comparison if institution not found
      }

      // Calculate required COA
      const tuition = institution.tuitionOutStateCents ?? 0
      const fees = institution.feesOutStateCents ?? 0
      const roomBoard = institution.roomBoardCents ?? 0
      const requiredCOACents = tuition + fees + roomBoard

      // Compare
      const totalVerified = result.combined.totalVerifiedCents
      const gapCents = requiredCOACents - totalVerified
      const sufficiency: 'sufficient' | 'insufficient' = gapCents <= 0 ? 'sufficient' : 'insufficient'
      const coveragePercent = requiredCOACents > 0 ? (totalVerified / requiredCOACents) * 100 : 0

      return {
        ...result,
        ipedsComparison: {
          university: institution,
          requiredCOACents,
          sufficiency,
          gapCents: Math.max(0, gapCents),
          coveragePercent,
        },
      }
    } catch (error) {
      console.error('[CombinedVerification] Error comparing with IPEDS:', error)
      return result // Return original result on error
    }
  }

  /**
   * Check if certificate can be generated
   */
  checkCertificateEligibility(result: CombinedVerificationResult): boolean {
    return result.canGenerateCertificate
  }

  // ============================================================================
  // Helpers
  // ============================================================================

  private mapDocumentsToVerified(documents: any[]): VerifiedDocument[] {
    return documents
      .filter((doc) => doc.status?.value === 'verified')
      .map((doc) => {
        // Extract amount from document extracted data
        const extractedData = doc.extractedData
        const amountCents = extractedData?.primaryAmountKobo ?? 0

        return {
          id: doc.id.value,
          type: doc.documentType?.value ?? 'unknown',
          amountCents,
          currency: extractedData?.primaryCurrency ?? 'NGN',
          verifiedAt: doc.verifiedAt,
          status: doc.status?.value ?? 'unknown',
        }
      })
  }

  private sumAmounts(documents: VerifiedDocument[]): number {
    return documents.reduce((sum, doc) => sum + doc.amountCents, 0)
  }
}

