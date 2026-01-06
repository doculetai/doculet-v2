/**
 * Partner Settings API Route
 *
 * GET   /api/v2/partner/settings - Get partner settings
 * PATCH /api/v2/partner/settings - Update partner settings
 */

import { NextRequest } from 'next/server'
import {
  requireAuth,
  handleError,
  successResponse,
  validateBody,
} from '../../_shared'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

// ============================================================================
// Types
// ============================================================================

interface PartnerSettings {
  // Company Information
  companyName: string | null
  websiteUrl: string | null
  logoUrl: string | null
  description: string | null

  // Contact Information
  primaryContactName: string | null
  primaryContactEmail: string | null
  primaryContactPhone: string | null

  // Security Settings
  ipAllowlist: string[]
  require2FA: boolean
  webhookSignatureAlgorithm: 'HMAC-SHA256' | 'HMAC-SHA512'

  // Notification Preferences
  notifyFailedWebhooks: boolean
  notifyRateLimitWarnings: boolean
  notifySecurityEvents: boolean

  // Metadata
  createdAt: string
  updatedAt: string
}

// ============================================================================
// Validation Schema
// ============================================================================

const updateSettingsSchema = z.object({
  // Company Information
  companyName: z.string().min(1).max(200).optional(),
  websiteUrl: z.string().url().optional().nullable(),
  logoUrl: z.string().url().optional().nullable(),
  description: z.string().max(1000).optional().nullable(),

  // Contact Information
  primaryContactName: z.string().min(1).max(100).optional(),
  primaryContactEmail: z.string().email().optional(),
  primaryContactPhone: z.string().max(50).optional().nullable(),

  // Security Settings
  ipAllowlist: z.array(z.string()).optional(),
  require2FA: z.boolean().optional(),
  webhookSignatureAlgorithm: z.enum(['HMAC-SHA256', 'HMAC-SHA512']).optional(),

  // Notification Preferences
  notifyFailedWebhooks: z.boolean().optional(),
  notifyRateLimitWarnings: z.boolean().optional(),
  notifySecurityEvents: z.boolean().optional(),
})

// ============================================================================
// GET /api/v2/partner/settings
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

    // Type for settings data from database
    interface PartnerSettingsRow {
      company_name?: string | null
      website_url?: string | null
      logo_url?: string | null
      description?: string | null
      primary_contact_name?: string | null
      primary_contact_email?: string | null
      primary_contact_phone?: string | null
      ip_allowlist?: string[] | null
      require_2fa?: boolean | null
      webhook_signature_algorithm?: string | null
      notify_failed_webhooks?: boolean | null
      notify_rate_limit_warnings?: boolean | null
      notify_security_events?: boolean | null
      created_at?: string | null
      updated_at?: string | null
    }

    // Get partner settings - table may not exist in generated types yet
    let settingsRow: PartnerSettingsRow | null = null

    try {
      // Cast to any since partner_settings may not be in generated types
      const { data: settingsData, error: settingsError } = await (supabase as any)
        .from('partner_settings')
        .select('*')
        .eq('partner_id', user.id)
        .single()

      if (settingsError && settingsError.code !== 'PGRST116') {
        // PGRST116 means no rows found, which is fine for new partners
        console.error('Database error:', settingsError)
      }

      settingsRow = settingsData as unknown as PartnerSettingsRow | null
    } catch {
      // Table might not exist yet
      console.log('Partner settings table may not exist yet')
    }

    // Return settings or defaults
    const settings: PartnerSettings = {
      companyName: settingsRow?.company_name || null,
      websiteUrl: settingsRow?.website_url || null,
      logoUrl: settingsRow?.logo_url || null,
      description: settingsRow?.description || null,
      primaryContactName: settingsRow?.primary_contact_name || null,
      primaryContactEmail: settingsRow?.primary_contact_email || null,
      primaryContactPhone: settingsRow?.primary_contact_phone || null,
      ipAllowlist: settingsRow?.ip_allowlist || [],
      require2FA: settingsRow?.require_2fa ?? false,
      webhookSignatureAlgorithm: (settingsRow?.webhook_signature_algorithm as 'HMAC-SHA256' | 'HMAC-SHA512') || 'HMAC-SHA256',
      notifyFailedWebhooks: settingsRow?.notify_failed_webhooks ?? true,
      notifyRateLimitWarnings: settingsRow?.notify_rate_limit_warnings ?? true,
      notifySecurityEvents: settingsRow?.notify_security_events ?? true,
      createdAt: settingsRow?.created_at || new Date().toISOString(),
      updatedAt: settingsRow?.updated_at || new Date().toISOString(),
    }

    return successResponse(settings)
  } catch (error) {
    return handleError(error)
  }
}

// ============================================================================
// PATCH /api/v2/partner/settings
// ============================================================================

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(updateSettingsSchema, body)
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

    // Map camelCase to snake_case for database
    const updateData: Record<string, unknown> = {}

    if (data.companyName !== undefined) updateData.company_name = data.companyName
    if (data.websiteUrl !== undefined) updateData.website_url = data.websiteUrl
    if (data.logoUrl !== undefined) updateData.logo_url = data.logoUrl
    if (data.description !== undefined) updateData.description = data.description
    if (data.primaryContactName !== undefined) updateData.primary_contact_name = data.primaryContactName
    if (data.primaryContactEmail !== undefined) updateData.primary_contact_email = data.primaryContactEmail
    if (data.primaryContactPhone !== undefined) updateData.primary_contact_phone = data.primaryContactPhone
    if (data.ipAllowlist !== undefined) updateData.ip_allowlist = data.ipAllowlist
    if (data.require2FA !== undefined) updateData.require_2fa = data.require2FA
    if (data.webhookSignatureAlgorithm !== undefined) updateData.webhook_signature_algorithm = data.webhookSignatureAlgorithm
    if (data.notifyFailedWebhooks !== undefined) updateData.notify_failed_webhooks = data.notifyFailedWebhooks
    if (data.notifyRateLimitWarnings !== undefined) updateData.notify_rate_limit_warnings = data.notifyRateLimitWarnings
    if (data.notifySecurityEvents !== undefined) updateData.notify_security_events = data.notifySecurityEvents

    // Type for settings data from database
    interface PartnerSettingsRow {
      company_name?: string | null
      website_url?: string | null
      logo_url?: string | null
      description?: string | null
      primary_contact_name?: string | null
      primary_contact_email?: string | null
      primary_contact_phone?: string | null
      ip_allowlist?: string[] | null
      require_2fa?: boolean | null
      webhook_signature_algorithm?: string | null
      notify_failed_webhooks?: boolean | null
      notify_rate_limit_warnings?: boolean | null
      notify_security_events?: boolean | null
      created_at?: string | null
      updated_at?: string | null
    }

    // Check if settings exist (cast to any since table may not be in generated types)
    const { data: existingSettings } = await (supabase as any)
      .from('partner_settings')
      .select('id')
      .eq('partner_id', user.id)
      .single()

    let settingsRow: PartnerSettingsRow | null = null

    if (existingSettings) {
      // Update existing settings
      const { data: updated, error: updateError } = await (supabase as any)
        .from('partner_settings')
        .update(updateData)
        .eq('partner_id', user.id)
        .select()
        .single()

      if (updateError) {
        console.error('Database error:', updateError)
        return new Response(
          JSON.stringify({
            success: false,
            error: { message: 'Failed to update settings', code: 'DATABASE_ERROR' },
          }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        )
      }

      settingsRow = updated as unknown as PartnerSettingsRow
    } else {
      // Create new settings (cast to any since partner_settings may not be in generated types)
      const { data: created, error: createError } = await (supabase as any)
        .from('partner_settings')
        .insert({
          partner_id: user.id,
          ...updateData,
        })
        .select()
        .single()

      if (createError) {
        console.error('Database error:', createError)
        return new Response(
          JSON.stringify({
            success: false,
            error: { message: 'Failed to create settings', code: 'DATABASE_ERROR' },
          }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        )
      }

      settingsRow = created as unknown as PartnerSettingsRow
    }

    const settings: PartnerSettings = {
      companyName: settingsRow?.company_name || null,
      websiteUrl: settingsRow?.website_url || null,
      logoUrl: settingsRow?.logo_url || null,
      description: settingsRow?.description || null,
      primaryContactName: settingsRow?.primary_contact_name || null,
      primaryContactEmail: settingsRow?.primary_contact_email || null,
      primaryContactPhone: settingsRow?.primary_contact_phone || null,
      ipAllowlist: settingsRow?.ip_allowlist || [],
      require2FA: settingsRow?.require_2fa ?? false,
      webhookSignatureAlgorithm: (settingsRow?.webhook_signature_algorithm as 'HMAC-SHA256' | 'HMAC-SHA512') || 'HMAC-SHA256',
      notifyFailedWebhooks: settingsRow?.notify_failed_webhooks ?? true,
      notifyRateLimitWarnings: settingsRow?.notify_rate_limit_warnings ?? true,
      notifySecurityEvents: settingsRow?.notify_security_events ?? true,
      createdAt: settingsRow?.created_at || new Date().toISOString(),
      updatedAt: settingsRow?.updated_at || new Date().toISOString(),
    }

    return successResponse(settings)
  } catch (error) {
    return handleError(error)
  }
}
