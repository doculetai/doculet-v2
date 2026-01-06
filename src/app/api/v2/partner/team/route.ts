/**
 * Partner Team API Routes
 *
 * GET    /api/v2/partner/team - List partner's team members
 * POST   /api/v2/partner/team - Add team member (by user ID)
 * PATCH  /api/v2/partner/team - Update team member role
 * DELETE /api/v2/partner/team - Remove team member
 */

import { NextRequest } from 'next/server'
import {
  requireAuth,
  handleError,
  successResponse,
  createdResponse,
  noContentResponse,
  badRequestResponse,
  validateBody,
} from '../../_shared'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

// ============================================================================
// Types
// ============================================================================

interface TeamMember {
  id: string
  email: string
  name?: string
  role: 'admin' | 'developer' | 'viewer'
  status: 'active' | 'pending' | 'inactive'
  joinedAt: string
  lastActiveAt?: string
}

interface TeamInvitation {
  id: string
  email: string
  role: 'admin' | 'developer' | 'viewer'
  invitedAt: string
  expiresAt: string
}

interface TeamListResponse {
  members: TeamMember[]
  invitations: TeamInvitation[]
}

// ============================================================================
// Validation Schemas
// ============================================================================

const addMemberSchema = z.object({
  userId: z.string().uuid('Valid user ID required'),
  role: z.enum(['admin', 'developer', 'viewer']),
})

const updateMemberSchema = z.object({
  memberId: z.string().uuid('Valid member ID required'),
  role: z.enum(['admin', 'developer', 'viewer']),
})

const _removeMemberSchema = z.object({
  memberId: z.string().uuid('Valid member ID required'),
})

// ============================================================================
// GET /api/v2/partner/team
// ============================================================================

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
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

    // Query team members from database
    // Note: Using type assertion because partner_team_members may not be in generated types
    const { data: teamData, error: teamError } = await (supabase as any)
      .from('partner_team_members')
      .select(`
        id,
        role,
        invited_email,
        invite_token,
        invite_expires_at,
        accepted_at,
        created_at,
        user:user_id (
          id,
          email,
          first_name,
          last_name,
          last_sign_in_at
        )
      `)
      .eq('partner_id', user.id)
      .order('created_at', { ascending: false })

    if (teamError) {
      console.error('Database error:', teamError)
      // Return empty if table doesn't exist
      return successResponse({ members: [], invitations: [] })
    }

    const members: TeamMember[] = []
    const invitations: TeamInvitation[] = []

    teamData?.forEach((member: any) => {
      if (member.accepted_at && member.user) {
        // Active member
        members.push({
          id: member.id,
          email: member.user.email,
          name: member.user.first_name && member.user.last_name
            ? `${member.user.first_name} ${member.user.last_name}`
            : undefined,
          role: member.role,
          status: 'active',
          joinedAt: member.accepted_at,
          lastActiveAt: member.user.last_sign_in_at || undefined,
        })
      } else if (member.invited_email && !member.accepted_at) {
        // Pending invitation
        invitations.push({
          id: member.id,
          email: member.invited_email,
          role: member.role,
          invitedAt: member.created_at,
          expiresAt: member.invite_expires_at,
        })
      }
    })

    const response: TeamListResponse = {
      members,
      invitations,
    }

    return successResponse(response)
  } catch (error) {
    return handleError(error)
  }
}

// ============================================================================
// POST /api/v2/partner/team - Add team member directly
// ============================================================================

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(addMemberSchema, body)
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

    // Check if the user exists
    const { data: targetUser, error: userError } = await supabase
      .from('profiles')
      .select('id, email, first_name, last_name')
      .eq('id', data.userId)
      .single()

    if (userError || !targetUser) {
      return badRequestResponse('User not found')
    }

    // Check if already a member
    const { data: existingMember } = await (supabase as any)
      .from('partner_team_members')
      .select('id')
      .eq('partner_id', user.id)
      .eq('user_id', data.userId)
      .single()

    if (existingMember) {
      return badRequestResponse('User is already a team member')
    }

    // Add team member
    const { data: memberData, error: insertError } = await (supabase as any)
      .from('partner_team_members')
      .insert({
        partner_id: user.id,
        user_id: data.userId,
        role: data.role,
        accepted_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (insertError) {
      console.error('Database error:', insertError)
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Failed to add team member', code: 'DATABASE_ERROR' },
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const member: TeamMember = {
      id: memberData.id,
      email: targetUser.email,
      name: targetUser.first_name && targetUser.last_name
        ? `${targetUser.first_name} ${targetUser.last_name}`
        : undefined,
      role: memberData.role,
      status: 'active',
      joinedAt: memberData.accepted_at,
    }

    return createdResponse(member)
  } catch (error) {
    return handleError(error)
  }
}

// ============================================================================
// PATCH /api/v2/partner/team - Update team member role
// ============================================================================

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(updateMemberSchema, body)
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

    // Update team member role
    const { data: memberData, error: updateError } = await (supabase as any)
      .from('partner_team_members')
      .update({ role: data.role })
      .eq('id', data.memberId)
      .eq('partner_id', user.id)
      .select(`
        id,
        role,
        accepted_at,
        user:user_id (
          id,
          email,
          first_name,
          last_name,
          last_sign_in_at
        )
      `)
      .single()

    if (updateError || !memberData) {
      console.error('Database error:', updateError)
      return badRequestResponse('Team member not found or update failed')
    }

    const member: TeamMember = {
      id: memberData.id,
      email: (memberData.user as any).email,
      name: (memberData.user as any).first_name && (memberData.user as any).last_name
        ? `${(memberData.user as any).first_name} ${(memberData.user as any).last_name}`
        : undefined,
      role: memberData.role,
      status: 'active',
      joinedAt: memberData.accepted_at,
      lastActiveAt: (memberData.user as any).last_sign_in_at || undefined,
    }

    return successResponse(member)
  } catch (error) {
    return handleError(error)
  }
}

// ============================================================================
// DELETE /api/v2/partner/team - Remove team member
// ============================================================================

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const { searchParams } = new URL(req.url)
    const memberId = searchParams.get('memberId')

    if (!memberId) {
      return badRequestResponse('Member ID is required')
    }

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

    // Delete team member
    const { error: deleteError } = await (supabase as any)
      .from('partner_team_members')
      .delete()
      .eq('id', memberId)
      .eq('partner_id', user.id)

    if (deleteError) {
      console.error('Database error:', deleteError)
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Failed to remove team member', code: 'DATABASE_ERROR' },
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    return noContentResponse()
  } catch (error) {
    return handleError(error)
  }
}
