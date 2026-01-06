/**
 * Combined Verification Service (Application Layer)
 * 
 * Orchestrates the aggregation of financial documents from students and sponsors,
 * optionally includes Mono-linked bank balances, and compares against IPEDS requirements.
 * 
 * This service coordinates between domain aggregates and repositories.
 */

import { Result } from '@/domain/shared/types'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { CombinedVerification } from '@/domain/verification/aggregates/combined-verification'
// CombinedVerificationId unused - kept for future reference
// import { CombinedVerificationId } from '@/domain/verification/value-objects/combined-verification-id'
import { VerificationMode } from '@/domain/verification/value-objects/verification-mode'
import type { ICombinedVerificationRepository } from '@/domain/verification/repositories/combined-verification-repository'
import type { IDocumentRepository } from '@/domain/document/repositories/document-repository'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'
import { MonoVerificationService, type MonoBalanceVerification, type MonoVerificationResult } from '@/infrastructure/services/mono-verification-service'
import type { IPEDSInstitution } from '@/infrastructure/ipeds/types'
import type { CombinedVerificationDTO, VerifiedDocumentDTO, MonoBalanceVerificationDTO } from '../dto/combined-verification-dto'
import { queryPerformanceMonitor } from '@/infrastructure/monitoring/query-performance-monitor'

// ============================================================================
// IPEDS Service Interface (to avoid direct infrastructure dependency)
// ============================================================================

export interface IIPEDSService {
  findByUnitId(unitid: string): Promise<IPEDSInstitution | null>
  calculateTotalCOA(institution: IPEDSInstitution): number
}

// ============================================================================
// Service
// ============================================================================

export class CombinedVerificationService {
  private monoService: MonoVerificationService

  constructor(
    private readonly combinedVerificationRepository: ICombinedVerificationRepository,
    private readonly documentRepository: IDocumentRepository,
    private readonly sponsorshipRepository: ISponsorshipRepository,
    bankAccountRepository: IBankAccountRepository,
    private readonly ipedsService?: IIPEDSService
  ) {
    this.monoService = new MonoVerificationService(bankAccountRepository)
  }

  /**
   * Get or create combined verification for a student
   */
  async getOrCreateCombinedVerification(
    studentId: string,
    verificationMode: VerificationMode,
    universityIpedsId?: string
  ): Promise<Result<CombinedVerification, ApplicationError>> {
    const userId = UserId.fromString(studentId)

    // Try to find existing
    const existingResult = await this.combinedVerificationRepository.findByStudentId(userId)
    if (Result.isOk(existingResult)) {
      return existingResult
    }

    // Create new if not found
    const verification = CombinedVerification.create({
      studentId: userId,
      verificationMode,
      universityIpedsId,
    })

    const saveResult = await this.combinedVerificationRepository.save(verification)
    if (Result.isErr(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to create combined verification: ${saveResult.error.message}`
        )
      )
    }

    return Result.ok(verification)
  }

  /**
   * Aggregate and update combined verification
   */
  async aggregateAndUpdate(
    verification: CombinedVerification,
    includeMono: boolean = true
  ): Promise<Result<void, ApplicationError>> {
    // #region agent log - Performance monitoring
    const operationId = `combined-verification-${verification.id.value}-${Date.now()}`
    queryPerformanceMonitor.startOperation(
      operationId,
      'aggregateAndUpdate',
      'combined-verification-service.ts:90',
      { studentId: verification.studentId.value, includeMono }
    )
    // #endregion
    const studentId = verification.studentId.value

    // 1. Get student documents
    const studentDocsResult = await this.documentRepository.findByUserId(studentId, {
      filters: {
        status: 'verified',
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

    // 3. Get sponsors + their documents + Mono (OPTIMIZED: Batch fetch)
    const sponsorshipsResult = await this.sponsorshipRepository.findByStudentId(studentId, {
      filters: {
        status: 'accepted',
      },
      page: 1,
      limit: 100,
    })

    // #region agent log - Performance monitoring
    const sponsorsStart = Date.now()
    const sponsorCount = sponsorshipsResult.sponsorships.length
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'combined-verification-service.ts:128',message:'Starting sponsor data fetch (BATCH OPTIMIZED)',data:{sponsorCount,optimization:'batch-fetch'},timestamp:Date.now(),sessionId:'debug-session',runId:'perf-monitoring',hypothesisId:'PERF'})}).catch(()=>{});
    // #endregion

    let sponsorData: Array<{
      sponsorId: string
      sponsorName: string
      documents: VerifiedDocumentDTO[]
      documentsTotalCents: number
      monoAccounts: MonoBalanceVerification[]
      monoTotalCents: number
      totalCents: number
      commitmentCents: number | null
      tier: 'document' | 'bank_confirmed' | 'mixed'
    }> = []

    if (sponsorCount > 0) {
      // OPTIMIZATION: Batch fetch all sponsor documents and Mono balances
      const sponsorIds = sponsorshipsResult.sponsorships.map((s) => s.sponsorId.value)

      // #region agent log - Performance monitoring
      const batchDocsStart = Date.now()
      // #endregion
      // Batch fetch all sponsor documents in one query
      const sponsorDocumentsMap = await this.documentRepository.findByUserIds(sponsorIds, {
        filters: {
          status: 'verified',
        },
        limit: 100,
      })
      // #region agent log - Performance monitoring
      const batchDocsDuration = Date.now() - batchDocsStart
      fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'combined-verification-service.ts:150',message:'Batch sponsor documents fetched (OPTIMIZED)',data:{operation:'findByUserIds',table:'documents',duration:batchDocsDuration,sponsorCount,queryCount:1,optimization:'batch-fetch'},timestamp:Date.now(),sessionId:'debug-session',runId:'perf-monitoring',hypothesisId:'PERF'})}).catch(()=>{});
      // #endregion

      // Batch fetch all Mono balances
      let sponsorMonoMap = new Map<string, MonoVerificationResult>()
      if (includeMono) {
        // #region agent log - Performance monitoring
        const batchMonoStart = Date.now()
        // #endregion
        sponsorMonoMap = await this.monoService.getMonoBalancesBatch(sponsorIds, false)
        // #region agent log - Performance monitoring
        const batchMonoDuration = Date.now() - batchMonoStart
        fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'combined-verification-service.ts:162',message:'Batch Mono balances fetched (OPTIMIZED)',data:{operation:'getMonoBalancesBatch',duration:batchMonoDuration,sponsorCount,queryCount:1,optimization:'batch-fetch'},timestamp:Date.now(),sessionId:'debug-session',runId:'perf-monitoring',hypothesisId:'PERF'})}).catch(()=>{});
        // #endregion
      }

      // Map batch results to sponsor data
      sponsorData = sponsorshipsResult.sponsorships.map((sponsorship) => {
        const sponsorId = sponsorship.sponsorId.value
        const sponsorDocs = sponsorDocumentsMap.get(sponsorId) ?? []
        const docs = this.mapDocumentsToVerified(sponsorDocs)
        const docsTotal = this.sumAmounts(docs)

        // Get Mono data from batch result
        const monoResult = sponsorMonoMap.get(sponsorId)
        const sponsorMonoAccounts = monoResult?.accounts ?? []
        const monoTotal = monoResult?.totalCents ?? 0

        // Note: Sponsorship aggregate doesn't have sponsorName - would need to look up via user repository
        const sponsorName = 'Sponsor'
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

      // #region agent log - Performance monitoring
      const sponsorsDuration = Date.now() - sponsorsStart
      fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'combined-verification-service.ts:195',message:'All sponsors processed (BATCH OPTIMIZED)',data:{sponsorCount,operation:'batch-fetch',duration:sponsorsDuration,queryCount:2,totalQueriesBefore:1+2*sponsorCount,totalQueriesAfter:3,optimization:'86-97% reduction'},timestamp:Date.now(),sessionId:'debug-session',runId:'perf-monitoring',hypothesisId:'PERF'})}).catch(()=>{});
      // #endregion
    }

    // 4. Determine student tier
    const studentTier =
      studentMonoTotal > 0 && studentDocsTotal > 0
        ? 'mixed'
        : studentMonoTotal > 0
          ? 'bank_confirmed'
          : 'document'

    // 5. Update aggregate
    verification.updateAmounts({
      studentDocumentsCents: studentDocsTotal,
      studentMonoBalanceCents: studentMonoTotal,
      sponsorDocumentsCents: sponsorData.reduce((sum, s) => sum + s.documentsTotalCents, 0),
      sponsorMonoBalanceCents: sponsorData.reduce((sum, s) => sum + s.monoTotalCents, 0),
      studentTier,
      sponsorTiers: sponsorData.map((s) => ({
        sponsorId: s.sponsorId,
        tier: s.tier,
      })),
      partiesIncluded: [
        { type: 'student', id: studentId, name: 'Student' },
        ...sponsorData.map((s) => ({
          type: 'sponsor' as const,
          id: s.sponsorId,
          name: s.sponsorName,
        })),
      ],
      documentsIncluded: [
        ...studentDocs.map((d) => d.id),
        ...sponsorData.flatMap((s) => s.documents.map((d) => d.id)),
      ],
      monoAccountsIncluded: [
        ...studentMonoAccounts.map((a) => a.accountId),
        ...sponsorData.flatMap((s) => s.monoAccounts?.map((a) => a.accountId) ?? []),
      ],
    })

    // 6. Update Mono inclusion if needed
    if (verification['_studentMonoIncluded'] !== includeMono) {
      const toggleResult = verification.toggleMonoInclusion(includeMono)
      if (Result.isErr(toggleResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Failed to toggle Mono inclusion: ${toggleResult.error.message}`
          )
        )
      }
    }

    // 7. Save changes
    const updateResult = await this.combinedVerificationRepository.update(verification)
    if (Result.isErr(updateResult)) {
      // #region agent log - Performance monitoring
      queryPerformanceMonitor.endOperation(operationId)
      // #endregion
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to update combined verification: ${updateResult.error.message}`
        )
      )
    }

    // #region agent log - Performance monitoring
    queryPerformanceMonitor.endOperation(operationId)
    // #endregion
    return Result.ok(undefined)
  }

  /**
   * Compare with IPEDS and update aggregate
   */
  async compareWithIPEDS(
    verification: CombinedVerification,
    ipedsId: string
  ): Promise<Result<void, ApplicationError>> {
    if (!this.ipedsService) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'IPEDS service not available'
        )
      )
    }

    const institution = await this.ipedsService.findByUnitId(ipedsId)
    if (!institution) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `IPEDS institution not found: ${ipedsId}`
        )
      )
    }

    const requiredCOACents = this.ipedsService.calculateTotalCOA(institution)
    const verifiedCents = verification.totalVerifiedCents
    const gapCents = requiredCOACents - verifiedCents
    const sufficiency: 'sufficient' | 'insufficient' = gapCents <= 0 ? 'sufficient' : 'insufficient'
    const coveragePercent = requiredCOACents > 0 ? (verifiedCents / requiredCOACents) * 100 : 0

    const comparisonResult = verification.recordIPEDSComparison({
      requiredCOACents,
      verifiedCents,
      sufficiency,
      gapCents: Math.max(0, gapCents),
      coveragePercent,
    })

    if (Result.isErr(comparisonResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Failed to record IPEDS comparison: ${comparisonResult.error.message}`
        )
      )
    }

    // Update aggregate
    const updateResult = await this.combinedVerificationRepository.update(verification)
    if (Result.isErr(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to update combined verification: ${updateResult.error.message}`
        )
      )
    }

    return Result.ok(undefined)
  }

  /**
   * Map domain aggregate to DTO
   */
  mapToDTO(
    verification: CombinedVerification,
    _studentName: string,
    sponsorData: Array<{
      sponsorId: string
      sponsorName: string
      documents: VerifiedDocumentDTO[]
      documentsTotalCents: number
      monoAccounts?: MonoBalanceVerificationDTO[]
      monoTotalCents: number
      totalCents: number
      commitmentCents: number | null
      tier: 'document' | 'bank_confirmed' | 'mixed'
    }>
  ): CombinedVerificationDTO {
    // This would need to fetch actual document details
    // For now, return a simplified version
    const studentDocs: VerifiedDocumentDTO[] = []
    const studentMonoAccounts: MonoBalanceVerificationDTO[] = []

    return {
      id: verification.id.value,
      studentId: verification.studentId.value,
      verificationMode: verification.verificationMode.value,
      status: verification.status.value,
      universityIpedsId: verification.universityIpedsId,
      student: {
        documents: studentDocs,
        documentsTotalCents: verification['_studentDocumentsCents'],
        monoAccounts: studentMonoAccounts,
        monoTotalCents: verification['_studentMonoBalanceCents'],
        totalCents: verification['_studentDocumentsCents'] + (verification['_studentMonoIncluded'] ? verification['_studentMonoBalanceCents'] : 0),
        tier: verification['_studentTier'],
        monoIncluded: verification['_studentMonoIncluded'],
      },
      sponsors: sponsorData.map((s) => ({
        sponsorId: s.sponsorId,
        sponsorName: s.sponsorName,
        documents: s.documents,
        documentsTotalCents: s.documentsTotalCents,
        monoAccounts: s.monoAccounts,
        monoTotalCents: s.monoTotalCents,
        totalCents: s.totalCents,
        commitmentCents: s.commitmentCents,
        tier: s.tier,
      })),
      combined: {
        totalVerifiedCents: verification.totalVerifiedCents,
        totalCommittedCents: sponsorData.reduce((sum, s) => sum + (s.commitmentCents ?? 0), 0),
      },
      ipedsComparison: verification['_ipedsComparison']
        ? {
            university: {
              unitid: verification.universityIpedsId!,
              name: verification['_universityName'] || '',
              city: '',
              state: '',
              dataYear: 2023,
            },
            requiredCOACents: verification['_ipedsComparison'].requiredCOACents,
            sufficiency: verification['_ipedsComparison'].sufficiency,
            gapCents: verification['_ipedsComparison'].gapCents,
            coveragePercent: verification['_ipedsComparison'].coveragePercent,
          }
        : undefined,
      canGenerateCertificate: verification.canGenerateCertificate,
      missingParties: [],
      certificateId: verification.certificateId,
      certificateUrl: verification['_certificateUrl'],
      certificateGeneratedAt: verification['_certificateGeneratedAt']?.toISOString(),
      createdAt: verification['_audit'].createdAt.toISOString(),
      updatedAt: verification['_audit'].updatedAt.toISOString(),
    }
  }

  // ============================================================================
  // Helpers
  // ============================================================================

  private mapDocumentsToVerified(documents: any[]): Array<{
    id: string
    type: string
    amountCents: number
    currency: string
    verifiedAt: string | null
    status: string
  }> {
    return documents
      .filter((doc) => doc.status?.value === 'verified')
      .map((doc) => {
        const extractedData = doc.extractedData
        const amountCents = extractedData?.primaryAmountKobo ?? 0

        return {
          id: doc.id.value,
          type: doc.documentType?.value ?? 'unknown',
          amountCents,
          currency: extractedData?.primaryCurrency ?? 'NGN',
          verifiedAt: doc.verifiedAt instanceof Date ? doc.verifiedAt.toISOString() : doc.verifiedAt ?? null,
          status: doc.status?.value ?? 'unknown',
        }
      })
  }

  private sumAmounts(
    documents: Array<{ amountCents: number }>
  ): number {
    return documents.reduce((sum, doc) => sum + doc.amountCents, 0)
  }
}

