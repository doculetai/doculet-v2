/**
 * Admin User Management API Routes
 *
 * GET    /api/v2/users/[id] - Get user by ID (admin)
 * PUT    /api/v2/users/[id] - Update user (admin)
 * DELETE /api/v2/users/[id] - Delete user (admin)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetUserByIdQuery,
  UpdateProfileCommand,
  ActivateUserCommand,
  DeactivateUserCommand,
  DeleteUserCommand,
} from '@/application/user'
import {
  requireRole,
  successResponse,
  noContentResponse,
  handleError,
  notFoundResponse,
  validateParams,
  validateBody,
  uuidSchema,
  updateProfileSchema,
} from '../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

const adminUpdateSchema = updateProfileSchema.or(
  z.object({
    action: z.enum(['activate', 'deactivate']),
    reason: z.string().max(500).optional(),
  })
)

const deleteSchema = z.object({
  reason: z.string().max(500).optional(),
  retentionDays: z.number().int().min(0).max(365).default(30),
})

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * GET /api/v2/users/[id]
 *
 * Get user details by ID.
 * Requires admin role.
 */
export async function GET(req: NextRequest, context: RouteContext) {
  try {
    await requireRole(req, 'admin')
    const { id } = validateParams(paramsSchema, await context.params)

    const mediator = await getMediator()
    const result = await mediator.query(new GetUserByIdQuery(id))

    if (Result.isErr(result)) {
      if (result.error.code === 'HANDLER_NOT_FOUND') {
        return notFoundResponse('User')
      }
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * PUT /api/v2/users/[id]
 *
 * Update user profile or perform actions (activate/deactivate).
 * Requires admin role.
 */
export async function PUT(req: NextRequest, context: RouteContext) {
  try {
    const admin = await requireRole(req, 'admin')
    const { id } = validateParams(paramsSchema, await context.params)
    const body = await req.json()
    const data = validateBody(adminUpdateSchema, body)

    const mediator = await getMediator()

    // Handle action-based updates
    if ('action' in data) {
      if (data.action === 'activate') {
        const result = await mediator.send(
          new ActivateUserCommand(id, admin.id, data.reason)
        )
        if (Result.isErr(result)) {
          return handleError(result.error)
        }
      } else {
        const result = await mediator.send(
          new DeactivateUserCommand(id, data.reason)
        )
        if (Result.isErr(result)) {
          return handleError(result.error)
        }
      }
    } else {
      // Handle profile updates
      const result = await mediator.send(new UpdateProfileCommand(id, data))
      if (Result.isErr(result)) {
        return handleError(result.error)
      }
    }

    // Return updated user
    const userResult = await mediator.query(new GetUserByIdQuery(id))
    if (Result.isErr(userResult)) {
      return handleError(userResult.error)
    }

    return successResponse(userResult.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * DELETE /api/v2/users/[id]
 *
 * Delete a user account (soft delete with optional retention period).
 * Requires admin role.
 */
export async function DELETE(req: NextRequest, context: RouteContext) {
  try {
    const admin = await requireRole(req, 'admin')
    const { id } = validateParams(paramsSchema, await context.params)

    // Parse body for optional deletion parameters
    let data: { reason: string | undefined; retentionDays: number } = { reason: undefined, retentionDays: 30 }
    try {
      const body = await req.json()
      const validated = validateBody(deleteSchema, body)
      data = { reason: validated.reason, retentionDays: validated.retentionDays }
    } catch {
      // Body is optional for DELETE
    }

    const mediator = await getMediator()
    const result = await mediator.send(
      new DeleteUserCommand(id, admin.id, data.reason, data.retentionDays)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return noContentResponse()
  } catch (error) {
    return handleError(error)
  }
}
