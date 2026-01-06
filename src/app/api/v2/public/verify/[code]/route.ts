/**
 * Public Verification API Routes
 *
 * GET /api/v2/public/verify/[code] - Verify a document by verification code
 *
 * This endpoint allows anyone to verify a document's authenticity
 * using the verification code printed on certificates.
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetVerificationByIdQuery } from '@/application/verification/queries/get-verification-by-id'
import type { VerificationDTO } from '@/application/verification/dto'
import {
  successResponse,
  handleError,
  validateParams,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  code: z.string().min(1),
})

interface RouteContext {
  params: Promise<{ code: string }>
}

/**
 * Verification status type for public response
 */
type PublicVerificationStatus = 'verified' | 'expired' | 'revoked' | 'not_found' | 'invalid_format'

/**
 * Response type for public verification check
 */
interface PublicVerificationResponse {
  status: PublicVerificationStatus
  documentType?: string
  holderName?: string
  issuedBy?: string
  issuedDate?: string
  expiryDate?: string
  verificationId?: string
  trustScore?: number
  errorDetails?: {
    title: string
    description: string
    suggestion: string
  }
}

/**
 * GET /api/v2/public/verify/[code]
 *
 * Verify a document by its verification code (certificate ID).
 * Returns verification status and details if valid.
 */
export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const { code } = validateParams(paramsSchema, await context.params)

    // Validate code format (should be UUID-like or certificate ID format)
    const verificationIdPattern = /^(VER-\d{4}-\d{6}|CERT-\d{4}-\d{6}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i
    if (!verificationIdPattern.test(code)) {
      const response: PublicVerificationResponse = {
        status: 'invalid_format',
        errorDetails: {
          title: 'Invalid Code Format',
          description: 'The verification code format is not recognized. Please check you have entered the complete code.',
          suggestion: 'Verification codes typically start with "VER-" or "CERT-" followed by numbers, or are in UUID format.',
        },
      }
      return successResponse(response)
    }

    const mediator = await getMediator()

    // Try to find the verification by ID
    // Note: The code could be either a verification ID (VER-xxxx) or certificate ID (CERT-xxxx)
    const verificationResult = await mediator.query(new GetVerificationByIdQuery(code))

    if (Result.isErr(verificationResult)) {
      // Check if it's a not found error
      if (verificationResult.error.code === 'HANDLER_NOT_FOUND' ||
          verificationResult.error.code === 'APP_VALIDATION_ERROR') {
        const response: PublicVerificationResponse = {
          status: 'not_found',
          errorDetails: {
            title: 'Document Not Found',
            description: 'We couldn\'t find any document matching this verification code in our system.',
            suggestion: 'Double-check the code and try again, or contact the document holder for a valid verification code.',
          },
        }
        return successResponse(response)
      }
      return handleError(verificationResult.error)
    }

    const verification = verificationResult.value as VerificationDTO

    // Check if verification is expired
    if (verification.isExpired) {
      const response: PublicVerificationResponse = {
        status: 'expired',
        documentType: verification.tier,
        verificationId: verification.id,
        expiryDate: verification.expiresAt ?? undefined,
        errorDetails: {
          title: 'Verification Expired',
          description: `This verification expired on ${verification.expiresAt ? new Date(verification.expiresAt).toLocaleDateString('en-NG', { year: 'numeric', month: 'long', day: 'numeric' }) : 'an unknown date'}. The document owner would need to re-verify the document to generate a new verification code.`,
          suggestion: 'Contact the document holder to request a new verification.',
        },
      }
      return successResponse(response)
    }

    // Check verification status
    if (verification.status === 'rejected') {
      const response: PublicVerificationResponse = {
        status: 'revoked',
        documentType: verification.tier,
        verificationId: verification.id,
        errorDetails: {
          title: 'Verification Revoked',
          description: 'This verification has been revoked. This may happen when a document is found to be fraudulent or when the holder\'s status changes.',
          suggestion: 'Contact the issuing organization for more information.',
        },
      }
      return successResponse(response)
    }

    // Verification is valid
    const response: PublicVerificationResponse = {
      status: 'verified',
      documentType: verification.tier,
      verificationId: verification.id,
      issuedDate: verification.createdAt,
      trustScore: verification.trustScore ?? undefined,
      issuedBy: 'Doculet Verification Services',
    }

    return successResponse(response)
  } catch (error) {
    return handleError(error)
  }
}
