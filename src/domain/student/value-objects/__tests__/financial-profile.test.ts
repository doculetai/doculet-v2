/**
 * FinancialProfile Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { FinancialProfile, SUPPORTED_CURRENCIES, type ProofDocument } from '../financial-profile'
import { Result } from '@/domain/shared/types'

describe('FinancialProfile', () => {
  const createProofDocument = (
    documentId: string = 'doc-123',
    type: ProofDocument['type'] = 'bank_statement',
    verifiedAt: Date | null = null,
    amount: number | null = 10000
  ): ProofDocument => ({
    documentId,
    type,
    verifiedAt,
    amount,
    currency: 'USD',
  })

  describe('create', () => {
    it('should create FinancialProfile with required fields', () => {
      const result = FinancialProfile.create({
        targetAmount: 50000,
        currency: 'USD',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.targetAmount).toBe(50000)
        expect(result.value.verifiedAmount).toBe(0)
        expect(result.value.currency).toBe('USD')
      }
    })

    it('should create FinancialProfile with all fields', () => {
      const proofDoc = createProofDocument()
      const result = FinancialProfile.create({
        targetAmount: 50000,
        verifiedAmount: 25000,
        currency: 'USD',
        proofDocuments: [proofDoc],
        sponsorshipIds: ['sponsor-1'],
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.targetAmount).toBe(50000)
        expect(result.value.verifiedAmount).toBe(25000)
        expect(result.value.proofDocuments.length).toBe(1)
        expect(result.value.sponsorshipIds.length).toBe(1)
      }
    })

    it('should normalize currency to uppercase', () => {
      const result = FinancialProfile.create({
        targetAmount: 50000,
        currency: 'usd',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.currency).toBe('USD')
      }
    })

    it('should fail for negative target amount', () => {
      const result = FinancialProfile.create({
        targetAmount: -1000,
        currency: 'USD',
      })

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('non-negative')
      }
    })

    it('should fail for negative verified amount', () => {
      const result = FinancialProfile.create({
        targetAmount: 50000,
        verifiedAmount: -1000,
        currency: 'USD',
      })

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for invalid currency', () => {
      const result = FinancialProfile.create({
        targetAmount: 50000,
        currency: 'INVALID',
      })

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid currency')
      }
    })

    it('should fail for missing currency', () => {
      const result = FinancialProfile.create({
        targetAmount: 50000,
        currency: '',
      })

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for invalid proof document', () => {
      const result = FinancialProfile.create({
        targetAmount: 50000,
        currency: 'USD',
        proofDocuments: [{ ...createProofDocument(), documentId: '' }],
      })

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for invalid sponsorship ID', () => {
      const result = FinancialProfile.create({
        targetAmount: 50000,
        currency: 'USD',
        sponsorshipIds: [''],
      })

      expect(Result.isErr(result)).toBe(true)
    })

    it.each(SUPPORTED_CURRENCIES)('should accept valid currency: %s', (currency) => {
      const result = FinancialProfile.create({
        targetAmount: 50000,
        currency,
      })

      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('fromTrusted', () => {
    it('should create FinancialProfile without validation', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 25000,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      expect(profile.targetAmount).toBe(50000)
      expect(profile.verifiedAmount).toBe(25000)
    })
  })

  describe('empty', () => {
    it('should create empty profile with default currency', () => {
      const profile = FinancialProfile.empty()

      expect(profile.targetAmount).toBe(0)
      expect(profile.verifiedAmount).toBe(0)
      expect(profile.currency).toBe('USD')
    })

    it('should create empty profile with specified currency', () => {
      const profile = FinancialProfile.empty('EUR')

      expect(profile.currency).toBe('EUR')
    })
  })

  describe('funding calculations', () => {
    it('should calculate funding gap', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 30000,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      expect(profile.fundingGap).toBe(20000)
    })

    it('should return 0 funding gap when fully funded', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 60000,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      expect(profile.fundingGap).toBe(0)
    })

    it('should calculate funding progress percentage', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 25000,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      expect(profile.fundingProgress).toBe(50)
    })

    it('should cap funding progress at 100%', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 75000,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      expect(profile.fundingProgress).toBe(100)
    })

    it('should return 100% for zero target', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 0,
        verifiedAmount: 0,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      expect(profile.fundingProgress).toBe(100)
    })

    it('should identify fully funded profiles', () => {
      const fullyFunded = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 50000,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      const notFunded = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 25000,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      expect(fullyFunded.isFullyFunded).toBe(true)
      expect(notFunded.isFullyFunded).toBe(false)
    })
  })

  describe('document counts', () => {
    it('should count verified documents', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 0,
        currency: 'USD',
        proofDocuments: [
          createProofDocument('doc-1', 'bank_statement', new Date()),
          createProofDocument('doc-2', 'bank_statement', null),
          createProofDocument('doc-3', 'proof_of_funds', new Date()),
        ],
        sponsorshipIds: [],
      })

      expect(profile.verifiedDocumentCount).toBe(2)
    })

    it('should count pending documents', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 0,
        currency: 'USD',
        proofDocuments: [
          createProofDocument('doc-1', 'bank_statement', new Date()),
          createProofDocument('doc-2', 'bank_statement', null),
          createProofDocument('doc-3', 'proof_of_funds', null),
        ],
        sponsorshipIds: [],
      })

      expect(profile.pendingDocumentCount).toBe(2)
    })
  })

  describe('update methods', () => {
    it('should update target amount', () => {
      const profile = FinancialProfile.empty()
      const result = profile.withTargetAmount(60000)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.targetAmount).toBe(60000)
      }
    })

    it('should update verified amount', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 0,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })
      const result = profile.withVerifiedAmount(30000)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.verifiedAmount).toBe(30000)
      }
    })

    it('should add proof document', () => {
      const profile = FinancialProfile.empty()
      const doc = createProofDocument()
      const result = profile.withAddedDocument(doc)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.proofDocuments.length).toBe(1)
      }
    })

    it('should remove proof document', () => {
      const doc = createProofDocument('doc-to-remove')
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 0,
        currency: 'USD',
        proofDocuments: [doc],
        sponsorshipIds: [],
      })
      const updated = profile.withRemovedDocument('doc-to-remove')

      expect(updated.proofDocuments.length).toBe(0)
    })

    it('should add sponsorship', () => {
      const profile = FinancialProfile.empty()
      const result = profile.withAddedSponsorship('sponsor-123')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sponsorshipIds.length).toBe(1)
        expect(result.value.sponsorshipIds[0]).toBe('sponsor-123')
      }
    })

    it('should fail adding duplicate sponsorship', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 0,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: ['sponsor-123'],
      })
      const result = profile.withAddedSponsorship('sponsor-123')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should remove sponsorship', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 0,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: ['sponsor-to-remove'],
      })
      const updated = profile.withRemovedSponsorship('sponsor-to-remove')

      expect(updated.sponsorshipIds.length).toBe(0)
    })
  })

  describe('predicates', () => {
    it('should check for sponsorships', () => {
      const withSponsorship = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 0,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: ['sponsor-1'],
      })

      const withoutSponsorship = FinancialProfile.empty()

      expect(withSponsorship.hasSponsorships()).toBe(true)
      expect(withoutSponsorship.hasSponsorships()).toBe(false)
    })

    it('should check for proof documents', () => {
      const withDocs = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 0,
        currency: 'USD',
        proofDocuments: [createProofDocument()],
        sponsorshipIds: [],
      })

      const withoutDocs = FinancialProfile.empty()

      expect(withDocs.hasProofDocuments()).toBe(true)
      expect(withoutDocs.hasProofDocuments()).toBe(false)
    })

    it('should check if all documents are verified', () => {
      const allVerified = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 0,
        currency: 'USD',
        proofDocuments: [
          createProofDocument('doc-1', 'bank_statement', new Date()),
          createProofDocument('doc-2', 'proof_of_funds', new Date()),
        ],
        sponsorshipIds: [],
      })

      const notAllVerified = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 0,
        currency: 'USD',
        proofDocuments: [
          createProofDocument('doc-1', 'bank_statement', new Date()),
          createProofDocument('doc-2', 'proof_of_funds', null),
        ],
        sponsorshipIds: [],
      })

      const noDocs = FinancialProfile.empty()

      expect(allVerified.allDocumentsVerified()).toBe(true)
      expect(notAllVerified.allDocumentsVerified()).toBe(false)
      expect(noDocs.allDocumentsVerified()).toBe(false)
    })
  })

  describe('getFundingStatus', () => {
    it('should return not_started for 0%', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 0,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      expect(profile.getFundingStatus()).toBe('not_started')
    })

    it('should return in_progress for < 75%', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 100,
        verifiedAmount: 50,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      expect(profile.getFundingStatus()).toBe('in_progress')
    })

    it('should return nearly_complete for >= 75% and < 100%', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 100,
        verifiedAmount: 80,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      expect(profile.getFundingStatus()).toBe('nearly_complete')
    })

    it('should return complete for 100%', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 50000,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      expect(profile.getFundingStatus()).toBe('complete')
    })
  })

  describe('equals', () => {
    it('should return true for equal profiles', () => {
      const profile1 = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 25000,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      const profile2 = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 25000,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      expect(profile1.equals(profile2)).toBe(true)
    })

    it('should return false for different amounts', () => {
      const profile1 = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 25000,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      const profile2 = FinancialProfile.fromTrusted({
        targetAmount: 60000,
        verifiedAmount: 25000,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      expect(profile1.equals(profile2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return formatted string', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 25000,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      const str = profile.toString()
      expect(str).toContain('USD')
      expect(str).toContain('50%')
    })
  })

  describe('toJSON', () => {
    it('should return serializable object', () => {
      const profile = FinancialProfile.fromTrusted({
        targetAmount: 50000,
        verifiedAmount: 25000,
        currency: 'USD',
        proofDocuments: [],
        sponsorshipIds: [],
      })

      const json = profile.toJSON()
      expect(json.targetAmount).toBe(50000)
      expect(json.verifiedAmount).toBe(25000)
      expect(json.fundingProgress).toBe(50)
      expect(json.fundingGap).toBe(25000)
      expect(json.isFullyFunded).toBe(false)
    })
  })
})
