/**
 * Sponsor Disbursements API Routes
 *
 * GET /api/v2/sponsor/disbursements - List disbursements for a sponsor
 * POST /api/v2/sponsor/disbursements - Create a new disbursement
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetSponsorDisbursementsQuery } from '@/application/disbursement/queries'
import { CreateDisbursementCommand } from '@/application/disbursement/commands'
import {
  requireAuth,
  handleError,
  validateQuery,
  validateBody,
  paginationSchema,
  paginatedResponse,
  errorResponse,
  successWithMessage,
} from '../../_shared'
import { z } from 'zod'

const DISBURSEMENT_STATUSES = [
  'pending',
  'approved',
  'processing',
  'completed',
  'failed',
  'cancelled',
  'refunded',
] as const

const DISBURSEMENT_PURPOSES = [
  'tuition',
  'accommodation',
  'living_expenses',
  'books',
  'travel',
  'other',
] as const

const DISBURSEMENT_RECIPIENT_TYPES = ['student', 'university', 'vendor'] as const

const listSponsorDisbursementsSchema = paginationSchema.extend({
  status: z.enum(DISBURSEMENT_STATUSES).optional(),
  studentId: z.string().uuid().optional(),
})

const createDisbursementSchema = z.object({
  recipientId: z.string().uuid(),
  amountKobo: z.number().int().positive(),
  currency: z.string().min(1).default('NGN'),
  purpose: z.enum(DISBURSEMENT_PURPOSES),
  recipientType: z.enum(DISBURSEMENT_RECIPIENT_TYPES),
  sponsorshipId: z.string().uuid().optional(),
  purposeDescription: z.string().max(500).optional(),
  notes: z.string().max(1000).optional(),
  scheduledFor: z.string().datetime().optional(),
})

/**
 * GET /api/v2/sponsor/disbursements
 *
 * List disbursements for the authenticated sponsor.
 * Supports filtering by status and student ID.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    // Verify user is a sponsor
    if (user.role !== 'sponsor') {
      return errorResponse('Only sponsors can access this endpoint', 'FORBIDDEN', 403)
    }

    const params = validateQuery(listSponsorDisbursementsSchema, req.nextUrl.searchParams)

    const mediator = await getMediator()

    const result = await mediator.query(
      new GetSponsorDisbursementsQuery(user.id, {
        status: params.status,
        studentId: params.studentId,
        page: params.page,
        limit: params.limit,
      })
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const data = result.value as { items: unknown[]; total: number; hasMore: boolean }
    return paginatedResponse({
      items: data.items,
      total: data.total,
      page: params.page,
      limit: params.limit,
      hasMore: data.hasMore,
    })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST /api/v2/sponsor/disbursements
 *
 * Create a new disbursement for the authenticated sponsor.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    // Verify user is a sponsor
    if (user.role !== 'sponsor') {
      return errorResponse('Only sponsors can access this endpoint', 'FORBIDDEN', 403)
    }

    const body = validateBody(createDisbursementSchema, await req.json())

    const mediator = await getMediator()

    const result = await mediator.send(
      new CreateDisbursementCommand(
        user.id,
        body.recipientId,
        body.amountKobo,
        body.currency,
        body.purpose,
        body.recipientType,
        user.id,
        body.sponsorshipId,
        body.purposeDescription,
        body.notes,
        body.scheduledFor ? new Date(body.scheduledFor) : undefined
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage(
      { disbursementId: result.value },
      'Disbursement created successfully'
    )
  } catch (error) {
    return handleError(error)
  }
}