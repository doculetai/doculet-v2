/**
 * Magic Link API Route
 *
 * POST /api/v2/auth/magic-link - Request magic link for passwordless login
 *
 * Uses the SupabaseMagicLinkCommand via clean architecture pattern.
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { Result } from '@/domain/shared/types'
import { SupabaseMagicLinkCommand } from '@/application/auth/commands'
import { SupabaseMagicLinkHandler } from '@/application/auth/commands/supabase-magic-link'
import { createMagicLinkService } from '@/infrastructure/auth'
import {
  successResponse,
  handleError,
  validateBody,
} from '../../_shared'

/**
 * Magic link request schema
 */
const magicLinkSchema = z.object({
  email: z.string().email('Invalid email format').toLowerCase(),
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
 * POST /api/v2/auth/magic-link
 *
 * Request a magic link for passwordless authentication.
 * Uses the SupabaseMagicLinkCommand via clean architecture pattern.
 * The link is sent to the user's email and expires after 15 minutes.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { email } = validateBody(magicLinkSchema, body)

    // Create dependencies
    const supabase = await createClient()

    // Create service adapter
    const magicLinkService = createMagicLinkService(supabase)

    // Create handler and execute command
    const handler = new SupabaseMagicLinkHandler(magicLinkService)
    const command = new SupabaseMagicLinkCommand(
      email,
      `${getBaseUrl(req)}/auth/callback`
    )

    const result = await handler.execute(command)

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Return success response
    return successResponse({
      message: result.value.message,
      expiresInMinutes: result.value.expiresInMinutes,
    })
  } catch (error) {
    return handleError(error)
  }
}
