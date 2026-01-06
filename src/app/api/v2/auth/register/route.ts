/**
 * Register API Route
 *
 * POST /api/v2/auth/register - Register new user
 *
 * Uses the RegisterCommand via mediator pattern for clean architecture.
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { Result } from '@/domain/shared/types'
import { RegisterCommand } from '@/application/auth/commands'
import { RegisterHandler } from '@/application/auth/commands/register'
import {
  createAuthRegistrationService,
  createProfileCreationService,
} from '@/infrastructure/auth'
import { UserSupabaseRepository } from '@/infrastructure/persistence/supabase/user-repository'
import { repositoryEventDispatcher } from '@/infrastructure/events'
import {
  createdResponse,
  handleError,
  validateBody,
} from '../../_shared'

/**
 * Registration request schema
 */
const registerSchema = z.object({
  email: z.string().email('Invalid email format').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  role: z.enum(['student', 'sponsor', 'university']).default('student'),
})

/**
 * Get the base URL for redirect links
 */
function getBaseUrl(req: NextRequest): string {
  const host = req.headers.get('host') ?? 'localhost:3000'
  const protocol = host.includes('localhost') ? 'http' : 'https'
  return `${protocol}://${host}`
}

/**
 * POST /api/v2/auth/register
 *
 * Register a new user account.
 * Uses the RegisterCommand via clean architecture pattern.
 * Creates the auth user and profile, sends email verification automatically.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { email, password, firstName, lastName, role } = validateBody(registerSchema, body)

    // Create dependencies
    const supabase = await createClient()
    const adminClient = createAdminClient()

    // Create service adapters
    const authService = createAuthRegistrationService(supabase, adminClient)
    const profileService = createProfileCreationService(adminClient)
    const userRepository = new UserSupabaseRepository(adminClient, repositoryEventDispatcher)

    // Create handler and execute command
    const handler = new RegisterHandler(userRepository, authService, profileService)
    const command = new RegisterCommand(
      email,
      password,
      firstName,
      lastName,
      role,
      `${getBaseUrl(req)}/auth/callback`
    )

    const result = await handler.execute(command)

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Return success (user needs to verify email)
    return createdResponse({
      message: result.value.message,
      user: {
        id: result.value.userId,
        email: result.value.email,
        firstName: result.value.firstName,
        lastName: result.value.lastName,
        role: result.value.role,
        emailVerified: false,
      },
      requiresEmailVerification: result.value.requiresEmailVerification,
    })
  } catch (error) {
    return handleError(error)
  }
}
