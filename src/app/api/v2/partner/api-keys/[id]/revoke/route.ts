/**
 * Partner API Key Revoke Route
 *
 * POST /api/v2/partner/api-keys/[id]/revoke - Revoke an API key
 */

import { NextRequest } from 'next/server'
import { requireAuth, handleError, successResponse, validateParams } from '../../../../_shared'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const paramsSchema = z.object({
  id: z.string().uuid(),
})

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)
    const supabase = await createClient()

    // Check if user is a partner
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, role')
      .eq('id', user.id)
      .single()

    if (!profile || (profile.role !== 'partner' && profile.role !== 'admin')) {
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Unauthorized. Partner access required.', code: 'UNAUTHORIZED' },
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Update API key status to revoked
    // Cast to any since api_keys table may not be in generated types yet
    const { error: dbError } = await (supabase as any)
      .from('api_keys')
      .update({ status: 'revoked' })
      .eq('id', id)
      .eq('partner_id', user.id)

    if (dbError) {
      console.error('Database error:', dbError)
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Failed to revoke API key', code: 'DATABASE_ERROR' },
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    return successResponse({ message: 'API key revoked successfully' })
  } catch (error) {
    return handleError(error)
  }
}

