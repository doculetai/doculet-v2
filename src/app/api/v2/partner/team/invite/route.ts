/**
 * Partner Team Invitation API Route
 *
 * POST /api/v2/partner/team/invite - Send invitation to join partner team
 */

import { NextRequest } from 'next/server'
import {
  requireAuth,
  handleError,
  createdResponse,
  badRequestResponse,
  validateBody,
} from '../../../_shared'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'
import { randomBytes } from 'node:crypto'
import { addDays } from 'date-fns'

// ============================================================================
// Types
// ============================================================================

interface TeamInvitation {
  id: string
  email: string
  role: 'admin' | 'developer' | 'viewer'
  invitedAt: string
  expiresAt: string
}

// ============================================================================
// Validation Schema
// ============================================================================

const inviteSchema = z.object({
  email: z.string().email('Valid email required'),
  role: z.enum(['admin', 'developer', 'viewer']),
})

// ============================================================================
// Helper Functions
// ============================================================================

function generateInviteToken(): string {
  return randomBytes(32).toString('hex')
}

// ============================================================================
// POST /api/v2/partner/team/invite
// ============================================================================

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(inviteSchema, body)
    const supabase = await createClient()

    // Check if user is a partner admin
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

    // Check if email is already invited or is a member (cast to any since table may not be in generated types)
    const { data: existingInvite } = await (supabase as any)
      .from('partner_team_members')
      .select('id, accepted_at')
      .eq('partner_id', user.id)
      .eq('invited_email', data.email)
      .single()

    if (existingInvite) {
      if (existingInvite.accepted_at) {
        return badRequestResponse('This user is already a team member')
      }

      // Update existing invitation
      const inviteToken = generateInviteToken()
      const expiresAt = addDays(new Date(), 7).toISOString()

      const { data: updatedInvite, error: updateError } = await (supabase as any)
        .from('partner_team_members')
        .update({
          role: data.role,
          invite_token: inviteToken,
          invite_expires_at: expiresAt,
        })
        .eq('id', existingInvite.id)
        .select()
        .single()

      if (updateError) {
        console.error('Database error:', updateError)
        return new Response(
          JSON.stringify({
            success: false,
            error: { message: 'Failed to resend invitation', code: 'DATABASE_ERROR' },
          }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        )
      }

      // TODO: Send email notification with invite link
      // const inviteLink = `${process.env.NEXT_PUBLIC_APP_URL}/partner/join?token=${inviteToken}`

      const invitation: TeamInvitation = {
        id: updatedInvite.id,
        email: data.email,
        role: updatedInvite.role,
        invitedAt: new Date().toISOString(),
        expiresAt,
      }

      return createdResponse(invitation)
    }

    // Check if this email belongs to an existing user
    const { data: existingUser } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', data.email)
      .single()

    // Create new invitation
    const inviteToken = generateInviteToken()
    const expiresAt = addDays(new Date(), 7).toISOString()

    const { data: inviteData, error: insertError } = await (supabase as any)
      .from('partner_team_members')
      .insert({
        partner_id: user.id,
        user_id: existingUser?.id || null, // Link to existing user if found
        invited_email: data.email,
        role: data.role,
        invite_token: inviteToken,
        invite_expires_at: expiresAt,
      })
      .select()
      .single()

    if (insertError) {
      console.error('Database error:', insertError)
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Failed to create invitation', code: 'DATABASE_ERROR' },
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // TODO: Send email notification with invite link
    // const inviteLink = `${process.env.NEXT_PUBLIC_APP_URL}/partner/join?token=${inviteToken}`
    // await sendInvitationEmail({
    //   to: data.email,
    //   inviteLink,
    //   role: data.role,
    //   partnerName: profile.company_name,
    // })

    const invitation: TeamInvitation = {
      id: inviteData.id,
      email: data.email,
      role: inviteData.role,
      invitedAt: inviteData.created_at,
      expiresAt,
    }

    return createdResponse(invitation)
  } catch (error) {
    return handleError(error)
  }
}
