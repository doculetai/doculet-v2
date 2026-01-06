/**
 * Document Sharing Policy Tests
 *
 * Tests for the policy that determines document sharing permissions.
 */

import { describe, it, expect } from 'vitest'
import {
  DocumentSharingPolicy,
  type DocumentSharingContext,
  type DocumentInfo,
} from '../document-sharing-policy'
import { Result } from '@/domain/shared/types'

describe('DocumentSharingPolicy', () => {
  const createBaseDocument = (overrides: Partial<DocumentInfo> = {}): DocumentInfo => {
    return {
      documentId: 'doc-123',
      documentType: 'bank_statement',
      verificationStatus: 'verified',
      ownerId: 'user-123',
      isShared: false,
      createdAt: new Date(),
      containsSensitivePii: false,
      trustScore: 85,
      ...overrides,
    }
  }

  const createBaseContext = (
    overrides: Partial<DocumentSharingContext> = {}
  ): DocumentSharingContext => {
    return {
      document: createBaseDocument(),
      requestedAccess: 'view',
      requesterRole: 'university',
      isOwner: true,
      monthlyShareCount: 0,
      monthlyShareLimit: 10,
      requesterHasVerifiedIdentity: true,
      documentIsFlagged: false,
      ...overrides,
    }
  }

  describe('evaluate', () => {
    describe('successful sharing scenarios', () => {
      it('should allow owner to share verified document', () => {
        const context = createBaseContext()
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(true)
          expect(result.value.restrictions).toHaveLength(0)
          expect(result.value.allowedAccessLevels).toContain('view')
          expect(result.value.allowedAccessLevels).toContain('download')
          expect(result.value.allowedAccessLevels).toContain('full')
        }
      })

      it('should allow university to view verified document', () => {
        const context = createBaseContext({
          isOwner: false,
          requesterRole: 'university',
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(true)
          expect(result.value.allowedAccessLevels).toContain('view')
        }
      })
    })

    describe('document verification status', () => {
      it('should deny sharing pending documents', () => {
        const context = createBaseContext({
          document: createBaseDocument({ verificationStatus: 'pending' }),
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(false)
          expect(result.value.restrictions.some((r) => r.type === 'status')).toBe(true)
          expect(result.value.restrictions.some((r) => r.description.includes('pending'))).toBe(
            true
          )
        }
      })

      it('should deny sharing rejected documents', () => {
        const context = createBaseContext({
          document: createBaseDocument({ verificationStatus: 'rejected' }),
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(false)
        }
      })
    })

    describe('document expiration', () => {
      it('should deny sharing expired documents', () => {
        const expiredDate = new Date()
        expiredDate.setDate(expiredDate.getDate() - 1)

        const context = createBaseContext({
          document: createBaseDocument({ expiresAt: expiredDate }),
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(false)
          expect(result.value.restrictions.some((r) => r.type === 'expiry')).toBe(true)
        }
      })

      it('should allow sharing non-expired documents', () => {
        const futureDate = new Date()
        futureDate.setDate(futureDate.getDate() + 30)

        const context = createBaseContext({
          document: createBaseDocument({ expiresAt: futureDate }),
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(true)
        }
      })
    })

    describe('flagged documents', () => {
      it('should deny sharing flagged documents', () => {
        const context = createBaseContext({
          documentIsFlagged: true,
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(false)
          expect(result.value.restrictions.some((r) => r.type === 'security')).toBe(true)
          expect(result.value.restrictions.some((r) => r.description.includes('flagged'))).toBe(
            true
          )
        }
      })
    })

    describe('document type restrictions', () => {
      it('should deny sharing identity documents', () => {
        const context = createBaseContext({
          document: createBaseDocument({ documentType: 'identity_document' }),
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(false)
          expect(result.value.restrictions.some((r) => r.type === 'security')).toBe(true)
        }
      })

      it('should allow sharing bank statements', () => {
        const context = createBaseContext({
          document: createBaseDocument({ documentType: 'bank_statement' }),
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(true)
        }
      })

      it('should allow sharing proof of funds', () => {
        const context = createBaseContext({
          document: createBaseDocument({ documentType: 'proof_of_funds' }),
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(true)
        }
      })
    })

    describe('monthly share limit', () => {
      it('should deny when at share limit', () => {
        const context = createBaseContext({
          monthlyShareCount: 10,
          monthlyShareLimit: 10,
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(false)
          expect(result.value.restrictions.some((r) => r.type === 'limit')).toBe(true)
        }
      })

      it('should allow when under share limit', () => {
        const context = createBaseContext({
          monthlyShareCount: 5,
          monthlyShareLimit: 10,
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(true)
        }
      })
    })

    describe('trust score warnings', () => {
      it('should warn on low trust score', () => {
        const context = createBaseContext({
          document: createBaseDocument({ trustScore: 50 }),
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(true)
          expect(result.value.warnings.some((w) => w.includes('trust score'))).toBe(true)
        }
      })

      it('should not warn on high trust score', () => {
        const context = createBaseContext({
          document: createBaseDocument({ trustScore: 85 }),
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.warnings.some((w) => w.includes('trust score'))).toBe(false)
        }
      })
    })

    describe('access levels by role', () => {
      it('should allow owner full access levels', () => {
        const context = createBaseContext({ isOwner: true })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.allowedAccessLevels).toContain('view')
          expect(result.value.allowedAccessLevels).toContain('download')
          expect(result.value.allowedAccessLevels).toContain('full')
        }
      })

      it('should allow university download access', () => {
        const context = createBaseContext({
          isOwner: false,
          requesterRole: 'university',
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.allowedAccessLevels).toContain('view')
          expect(result.value.allowedAccessLevels).toContain('download')
          expect(result.value.allowedAccessLevels).toContain('full')
        }
      })

      it('should limit student to view access', () => {
        const context = createBaseContext({
          isOwner: false,
          requesterRole: 'student',
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.allowedAccessLevels).toContain('view')
          expect(result.value.allowedAccessLevels).not.toContain('full')
        }
      })
    })

    describe('requested access validation', () => {
      it('should deny if requested access not allowed for role', () => {
        const context = createBaseContext({
          isOwner: false,
          requesterRole: 'student',
          requestedAccess: 'full',
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(false)
          expect(result.value.restrictions.some((r) => r.type === 'access')).toBe(true)
        }
      })
    })

    describe('identity verification for sponsors', () => {
      it('should require identity verification for sponsors', () => {
        const context = createBaseContext({
          isOwner: false,
          requesterRole: 'sponsor',
          requesterHasVerifiedIdentity: false,
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(false)
          expect(result.value.restrictions.some((r) => r.type === 'access')).toBe(true)
          expect(
            result.value.restrictions.some((r) => r.description.includes('identity'))
          ).toBe(true)
        }
      })

      it('should allow verified sponsor access', () => {
        const context = createBaseContext({
          isOwner: false,
          requesterRole: 'sponsor',
          requesterHasVerifiedIdentity: true,
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canShare).toBe(true)
        }
      })
    })

    describe('expiry date calculation', () => {
      it('should provide recommended expiry date', () => {
        const context = createBaseContext()
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendedExpiryDate).toBeDefined()
          expect(result.value.recommendedExpiryDate!.getTime()).toBeGreaterThan(Date.now())
        }
      })

      it('should provide max expiry date based on access level', () => {
        const context = createBaseContext({ requestedAccess: 'full' })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.maxExpiryDate).toBeDefined()
        }
      })
    })

    describe('reason generation', () => {
      it('should generate positive reason for allowed sharing', () => {
        const context = createBaseContext()
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('can share')
        }
      })

      it('should generate denial reason', () => {
        const context = createBaseContext({
          document: createBaseDocument({ verificationStatus: 'pending' }),
        })
        const result = DocumentSharingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('pending')
        }
      })
    })
  })

  describe('canShareDocumentType', () => {
    it('should allow bank statements', () => {
      const result = DocumentSharingPolicy.canShareDocumentType('bank_statement')
      expect(result.canShare).toBe(true)
    })

    it('should deny identity documents', () => {
      const result = DocumentSharingPolicy.canShareDocumentType('identity_document')
      expect(result.canShare).toBe(false)
      expect(result.reason).toContain('restricted')
    })
  })

  describe('getMaxExpiryDays', () => {
    it('should return correct expiry for view access', () => {
      expect(DocumentSharingPolicy.getMaxExpiryDays('view')).toBe(90)
    })

    it('should return correct expiry for download access', () => {
      expect(DocumentSharingPolicy.getMaxExpiryDays('download')).toBe(30)
    })

    it('should return correct expiry for full access', () => {
      expect(DocumentSharingPolicy.getMaxExpiryDays('full')).toBe(14)
    })
  })

  describe('getConfig', () => {
    it('should return configuration', () => {
      const config = DocumentSharingPolicy.getConfig()

      expect(config.maxExpiryDays).toBeDefined()
      expect(config.restrictedTypes).toContain('identity_document')
      expect(config.minTrustScoreForSharing).toBe(60)
    })
  })
})
