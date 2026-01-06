/**
 * Password Reset Confirm API Route
 *
 * POST /api/v2/auth/password-reset/confirm - Confirm password reset with new password
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { Password } from '@/domain/auth'
import { Result } from '@/domain/shared/types'
import {
  successResponse,
  handleError,
  validateBody,
  errorResponse,
} from '../../../_shared'

/**
 * Password reset confirm schema
 */
const confirmSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string().min(8, 'Confirm password is required'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

/**
 * POST /api/v2/auth/password-reset/confirm
 *
 * Confirm password reset with a new password.
 * User must be authenticated via the reset link (session established by Supabase callback).
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { password } = validateBody(confirmSchema, body)

    // Validate password strength using domain value object
    const passwordResult = Password.create(password)
    if (Result.isErr(passwordResult)) {
      return errorResponse(passwordResult.error.message, 'VALIDATION_ERROR', 400)
    }

    const supabase = await createClient()

    // Check if user is authenticated (via reset link callback)
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      return errorResponse(
        'Password reset session expired or invalid. Please request a new reset link.',
        'SESSION_EXPIRED',
        401
      )
    }

    // Update the password
    const { error } = await supabase.auth.updateUser({
      password,
    })

    if (error) {
      if (error.message.includes('same as')) {
        return errorResponse('New password must be different from current password', 'SAME_PASSWORD', 400)
      }
      return handleError(error)
    }

    // Sign out all other sessions for security
    await supabase.auth.signOut({ scope: 'others' })

    return successResponse({
      message: 'Password has been reset successfully. You can now log in with your new password.',
    })
  } catch (error) {
    return handleError(error)
  }
}
