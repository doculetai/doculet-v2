/**
 * Combined Certificate Service
 * 
 * Generates combined verification certificates that include
 * student and sponsor documents with Mono balances.
 */

import type { CombinedVerificationResult } from './combined-verification-service'
import type { IPEDSInstitution as _IPEDSInstitution } from '../ipeds/types'

// ============================================================================
// Types
// ============================================================================

export interface CombinedCertificateData {
  certificateId: string
  student: {
    name: string
    documents: Array<{ type: string; amount: number; verifiedAt: string | null }>
    monoAccounts?: Array<{
      bankName: string
      accountNumberMasked: string
      balance: number
    }>
    totalCents: number
  }
  sponsors: Array<{
    name: string
    relationship: string
    documents: Array<{ type: string; amount: number; verifiedAt: string | null }>
    monoAccounts?: Array<{
      bankName: string
      accountNumberMasked: string
      balance: number
    }>
    totalCents: number
    commitmentCents: number | null
  }>
  combined: {
    totalVerifiedCents: number
    currency: string
  }
  ipedsContext?: {
    universityName: string
    requiredCOACents: number
    sufficiency: 'sufficient' | 'insufficient'
    gapCents: number
    dataSource: 'NCES IPEDS'
    dataYear: number
  }
  verificationMode: 'requirement_based' | 'quality_based'
  generatedAt: string
  validUntil: string
}

// ============================================================================
// Service
// ============================================================================

export class CombinedCertificateService {
  /**
   * Generate certificate data from combined verification result
   */
  generateCertificateData(
    result: CombinedVerificationResult,
    studentName: string,
    verificationMode: 'requirement_based' | 'quality_based' = 'quality_based',
    certificateId?: string
  ): CombinedCertificateData {
    const id = certificateId || this.generateCertificateId()
    const generatedAt = new Date().toISOString()
    const validUntil = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() // 1 year validity

    // Map student documents
    const studentDocuments = result.student.documents.map((doc) => ({
      type: doc.type,
      amount: doc.amountCents,
      verifiedAt: doc.verifiedAt?.toISOString() ?? null,
    }))

    // Map student Mono accounts
    const studentMonoAccounts = result.student.monoAccounts.map((acc) => ({
      bankName: acc.bankName,
      accountNumberMasked: acc.accountNumberMasked,
      balance: acc.balanceCents,
    }))

    // Map sponsors
    const sponsors = result.sponsors.map((sponsor) => ({
      name: sponsor.sponsorName,
      relationship: 'sponsor', // TODO: Get from sponsorship
      documents: sponsor.documents.map((doc) => ({
        type: doc.type,
        amount: doc.amountCents,
        verifiedAt: doc.verifiedAt?.toISOString() ?? null,
      })),
      monoAccounts: sponsor.monoAccounts?.map((acc) => ({
        bankName: acc.bankName,
        accountNumberMasked: acc.accountNumberMasked,
        balance: acc.balanceCents,
      })),
      totalCents: sponsor.totalCents,
      commitmentCents: sponsor.commitmentCents,
    }))

    // Build IPEDS context if available
    const ipedsContext = result.ipedsComparison
      ? {
          universityName: result.ipedsComparison.university.name,
          requiredCOACents: result.ipedsComparison.requiredCOACents,
          sufficiency: result.ipedsComparison.sufficiency,
          gapCents: result.ipedsComparison.gapCents,
          dataSource: 'NCES IPEDS' as const,
          dataYear: result.ipedsComparison.university.dataYear,
        }
      : undefined

    return {
      certificateId: id,
      student: {
        name: studentName,
        documents: studentDocuments,
        monoAccounts: studentMonoAccounts.length > 0 ? studentMonoAccounts : undefined,
        totalCents: result.student.totalCents,
      },
      sponsors,
      combined: {
        totalVerifiedCents: result.combined.totalVerifiedCents,
        currency: 'NGN', // TODO: Support multiple currencies
      },
      ipedsContext,
      verificationMode,
      generatedAt,
      validUntil,
    }
  }

  /**
   * Generate a unique certificate ID
   */
  private generateCertificateId(): string {
    const timestamp = Date.now().toString(36)
    const random = Math.random().toString(36).substring(2, 9)
    return `COMB-${timestamp}-${random}`.toUpperCase()
  }

  /**
   * Format certificate as JSON (for storage/API)
   */
  formatAsJSON(data: CombinedCertificateData): string {
    return JSON.stringify(data, null, 2)
  }

  /**
   * Format certificate as human-readable text
   */
  formatAsText(data: CombinedCertificateData): string {
    const lines: string[] = []

    lines.push('='.repeat(60))
    lines.push('COMBINED FINANCIAL VERIFICATION CERTIFICATE')
    lines.push('='.repeat(60))
    lines.push('')
    lines.push(`Certificate ID: ${data.certificateId}`)
    lines.push(`Generated: ${new Date(data.generatedAt).toLocaleDateString()}`)
    lines.push(`Valid Until: ${new Date(data.validUntil).toLocaleDateString()}`)
    lines.push(`Verification Mode: ${data.verificationMode.replace('_', ' ').toUpperCase()}`)
    lines.push('')

    // Student section
    lines.push('-'.repeat(60))
    lines.push('STUDENT FINANCIAL STATUS')
    lines.push('-'.repeat(60))
    lines.push(`Name: ${data.student.name}`)
    lines.push('')

    if (data.student.documents.length > 0) {
      lines.push('Documents:')
      data.student.documents.forEach((doc) => {
        lines.push(`  - ${doc.type}: ${this.formatCurrency(doc.amount)}`)
      })
      lines.push(`  Subtotal: ${this.formatCurrency(data.student.documents.reduce((sum, d) => sum + d.amount, 0))}`)
      lines.push('')
    }

    if (data.student.monoAccounts && data.student.monoAccounts.length > 0) {
      lines.push('Bank Accounts (Mono):')
      data.student.monoAccounts.forEach((acc) => {
        lines.push(`  - ${acc.bankName} (${acc.accountNumberMasked}): ${this.formatCurrency(acc.balance)}`)
      })
      lines.push(`  Subtotal: ${this.formatCurrency(data.student.monoAccounts.reduce((sum, a) => sum + a.balance, 0))}`)
      lines.push('')
    }

    lines.push(`Student Total: ${this.formatCurrency(data.student.totalCents)}`)
    lines.push('')

    // Sponsors section
    if (data.sponsors.length > 0) {
      lines.push('-'.repeat(60))
      lines.push('SPONSOR FINANCIAL STATUS')
      lines.push('-'.repeat(60))
      data.sponsors.forEach((sponsor, index) => {
        lines.push(`Sponsor ${index + 1}: ${sponsor.name}`)
        if (sponsor.documents.length > 0) {
          lines.push('  Documents:')
          sponsor.documents.forEach((doc) => {
            lines.push(`    - ${doc.type}: ${this.formatCurrency(doc.amount)}`)
          })
        }
        if (sponsor.monoAccounts && sponsor.monoAccounts.length > 0) {
          lines.push('  Bank Accounts:')
          sponsor.monoAccounts.forEach((acc) => {
            lines.push(`    - ${acc.bankName}: ${this.formatCurrency(acc.balance)}`)
          })
        }
        lines.push(`  Sponsor Total: ${this.formatCurrency(sponsor.totalCents)}`)
        if (sponsor.commitmentCents) {
          lines.push(`  Commitment: ${this.formatCurrency(sponsor.commitmentCents)}`)
        }
        lines.push('')
      })
    }

    // Combined total
    lines.push('-'.repeat(60))
    lines.push('COMBINED TOTAL')
    lines.push('-'.repeat(60))
    lines.push(`Total Verified: ${this.formatCurrency(data.combined.totalVerifiedCents)}`)
    lines.push('')

    // IPEDS comparison
    if (data.ipedsContext) {
      lines.push('-'.repeat(60))
      lines.push('UNIVERSITY REQUIREMENT COMPARISON')
      lines.push('-'.repeat(60))
      lines.push(`University: ${data.ipedsContext.universityName}`)
      lines.push(`Required COA: ${this.formatCurrency(data.ipedsContext.requiredCOACents)}`)
      lines.push(`Verified Amount: ${this.formatCurrency(data.combined.totalVerifiedCents)}`)
      lines.push(
        `Status: ${data.ipedsContext.sufficiency === 'sufficient' ? '✅ SUFFICIENT' : '❌ INSUFFICIENT'}`
      )
      if (data.ipedsContext.gapCents > 0) {
        lines.push(`Gap: ${this.formatCurrency(data.ipedsContext.gapCents)}`)
      }
      lines.push(`Data Source: ${data.ipedsContext.dataSource} (${data.ipedsContext.dataYear})`)
      lines.push('')
    }

    lines.push('='.repeat(60))
    lines.push('END OF CERTIFICATE')
    lines.push('='.repeat(60))

    return lines.join('\n')
  }

  private formatCurrency(cents: number): string {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(cents / 100)
  }
}

