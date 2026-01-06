/**
 * DocumentType Value Object Tests
 *
 * Comprehensive tests for the DocumentType value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid types
 * - Metadata is correct
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { DocumentType, DOCUMENT_TYPES } from '../document-type'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('DocumentType', () => {
  describe('create factory method', () => {
    it('should create valid document type for all types', () => {
      for (const typeValue of DOCUMENT_TYPES) {
        const result = DocumentType.create(typeValue)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.value).toBe(typeValue)
        }
      }
    })

    it('should normalize type to lowercase', () => {
      const result = DocumentType.create('BANK_STATEMENT')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('bank_statement')
      }
    })

    it('should reject invalid document type', () => {
      const result = DocumentType.create('invalid_type' as any)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.field).toBe('documentType')
      }
    })

    it('should reject empty string', () => {
      const result = DocumentType.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = DocumentType.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('factory methods', () => {
    it('should create bank statement type', () => {
      const type = DocumentType.bankStatement()
      expect(type.value).toBe('bank_statement')
    })

    it('should create proof of funds type', () => {
      const type = DocumentType.proofOfFunds()
      expect(type.value).toBe('proof_of_funds')
    })

    it('should create sponsorship letter type', () => {
      const type = DocumentType.sponsorshipLetter()
      expect(type.value).toBe('sponsorship_letter')
    })

    it('should create identity document type', () => {
      const type = DocumentType.identityDocument()
      expect(type.value).toBe('identity_document')
    })
  })

  describe('metadata', () => {
    it('should return correct label for all types', () => {
      for (const typeValue of DOCUMENT_TYPES) {
        const type = DocumentType.create(typeValue).value

        expect(type.label).toBeTruthy()
        expect(typeof type.label).toBe('string')
      }
    })

    it('should return correct description for all types', () => {
      for (const typeValue of DOCUMENT_TYPES) {
        const type = DocumentType.create(typeValue).value

        expect(type.metadata.description).toBeTruthy()
        expect(typeof type.metadata.description).toBe('string')
      }
    })

    it('should return correct trust score weight', () => {
      const bankStatement = DocumentType.bankStatement()
      expect(bankStatement.trustScoreWeight).toBe(0.35)

      const proofOfFunds = DocumentType.proofOfFunds()
      expect(proofOfFunds.trustScoreWeight).toBe(0.3)
    })

    it('should return accepted mime types', () => {
      const bankStatement = DocumentType.bankStatement()
      expect(bankStatement.acceptedMimeTypes).toContain('application/pdf')
      expect(bankStatement.acceptedMimeTypes).toContain('image/png')
    })

    it('should return max file size', () => {
      const bankStatement = DocumentType.bankStatement()
      expect(bankStatement.maxFileSizeMB).toBe(10)

      const identityDoc = DocumentType.identityDocument()
      expect(identityDoc.maxFileSizeMB).toBe(5)
    })
  })

  describe('acceptsMimeType', () => {
    it('should accept valid mime types', () => {
      const bankStatement = DocumentType.bankStatement()

      expect(bankStatement.acceptsMimeType('application/pdf')).toBe(true)
      expect(bankStatement.acceptsMimeType('image/png')).toBe(true)
      expect(bankStatement.acceptsMimeType('image/jpeg')).toBe(true)
    })

    it('should reject invalid mime types', () => {
      const bankStatement = DocumentType.bankStatement()

      expect(bankStatement.acceptsMimeType('text/plain')).toBe(false)
      expect(bankStatement.acceptsMimeType('application/json')).toBe(false)
    })
  })

  describe('isFileSizeValid', () => {
    it('should validate file size within limit', () => {
      const bankStatement = DocumentType.bankStatement()
      const maxBytes = 10 * 1024 * 1024 // 10MB

      expect(bankStatement.isFileSizeValid(maxBytes)).toBe(true)
      expect(bankStatement.isFileSizeValid(maxBytes - 1)).toBe(true)
    })

    it('should reject file size exceeding limit', () => {
      const bankStatement = DocumentType.bankStatement()
      const maxBytes = 10 * 1024 * 1024 // 10MB

      expect(bankStatement.isFileSizeValid(maxBytes + 1)).toBe(false)
    })
  })

  describe('requiresAmountExtraction', () => {
    it('should return true for documents requiring amount extraction', () => {
      const bankStatement = DocumentType.bankStatement()
      expect(bankStatement.requiresAmountExtraction).toBe(true)

      const proofOfFunds = DocumentType.proofOfFunds()
      expect(proofOfFunds.requiresAmountExtraction).toBe(true)
    })

    it('should return false for documents not requiring amount extraction', () => {
      const identityDoc = DocumentType.identityDocument()
      expect(identityDoc.requiresAmountExtraction).toBe(false)
    })
  })

  describe('isPrimaryFinancial and isSupporting', () => {
    it('should identify primary financial documents', () => {
      const bankStatement = DocumentType.bankStatement()
      expect(bankStatement.isPrimaryFinancial()).toBe(true)

      const proofOfFunds = DocumentType.proofOfFunds()
      expect(proofOfFunds.isPrimaryFinancial()).toBe(true)
    })

    it('should identify supporting documents', () => {
      const sponsorshipLetter = DocumentType.sponsorshipLetter()
      expect(sponsorshipLetter.isSupporting()).toBe(true)
    })

    it('should not identify identity documents as primary or supporting', () => {
      const identityDoc = DocumentType.identityDocument()
      expect(identityDoc.isPrimaryFinancial()).toBe(false)
      expect(identityDoc.isSupporting()).toBe(false)
    })
  })

  describe('equality', () => {
    it('should be equal to another type with same value', () => {
      const type1 = DocumentType.bankStatement()
      const type2 = DocumentType.bankStatement()

      expect(type1.equals(type2)).toBe(true)
    })

    it('should not be equal to type with different value', () => {
      const type1 = DocumentType.bankStatement()
      const type2 = DocumentType.proofOfFunds()

      expect(type1.equals(type2)).toBe(false)
    })
  })
})

