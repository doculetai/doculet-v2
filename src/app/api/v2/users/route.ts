/**
 * Users API Routes
 *
 * POST /api/v2/users - Create a new user (admin only)
 *
 * This route creates both an auth user and a profile in a single transaction
 * to prevent orphaned records.
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { CreateUserCommand } from '@/application/user/commands'
import {
  requireRole,
  createdResponse,
  handleError,
  validateBody,
} from '../_shared'
import { z } from 'zod'

// Request validation schema
const createUserSchema = z.object({
  email: z.string().email('Invalid email format'),
  role: z.enum(['student', 'sponsor', 'university', 'admin']),
  referralCode: z.string().optional(),
})

/**
 * POST /api/v2/users
 *
 * Create a new user. Admin only.
 * Creates user with proper domain logic through mediator.
 */
export async function POST(req: NextRequest) {
  try {
    // Require admin role
    await requireRole(req, 'admin')

    const body = await req.json()
    const data = validateBody(createUserSchema, body)

    const mediator = await getMediator()

    // Use command to create user with proper domain logic
    const result = await mediator.send(
      new CreateUserCommand(
        data.email,
        data.role,
        data.referralCode
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse({ userId: result.value })
  } catch (error) {
    return handleError(error)
  }
}