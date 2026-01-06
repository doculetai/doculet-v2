/**
 * Partner Team Member API Routes
 *
 * DELETE /api/v2/partner/team/[id] - Remove a team member
 */

import { NextRequest } from 'next/server'
import {
  requireAuth,
  handleError,
  noContentResponse,
  validateParams,
} from '../../../_shared'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

// ============================================================================
// Validation Schemas
// ============================================================================

const paramsSchema = z.object({
  id: z.string().min(1, 'Member ID is required'),
})

// ============================================================================
// DELETE /api/v2/partner/team/[id]
// ============================================================================

export async function DELETE(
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

    // Prevent removing yourself
    if (id === user.id) {
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Cannot remove yourself from the team', code: 'VALIDATION_ERROR' },
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Delete team member or cancel invitation
    // TODO: Delete from team_members or partner_invitations table when migration is created
    // await supabase.from('partner_team_members').delete().eq('id', id).eq('partner_id', user.id)
    // OR
    // await supabase.from('partner_invitations').delete().eq('id', id).eq('partner_id', user.id)

    return noContentResponse()
  } catch (error) {
    return handleError(error)
  }
}


