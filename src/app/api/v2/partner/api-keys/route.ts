/**
 * Partner API Keys API Route
 *
 * GET  /api/v2/partner/api-keys - List partner's API keys
 * POST /api/v2/partner/api-keys - Create a new API key
 */

import { NextRequest } from 'next/server'
import { requireAuth, handleError, successResponse, createdResponse, validateBody } from '../../_shared'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { randomBytes, createHash } from 'node:crypto'
import { API_KEY_SCOPES, type ApiKeyScope } from '@/domain/partner/value-objects'

// ============================================================================
// Validation Schemas
// ============================================================================

const createApiKeySchema = z.object({
  name: z.string().min(1, 'Key name is required').max(100),
  environment: z.enum(['production', 'sandbox']),
  scopes: z.array(z.string()).optional().default([]),
  rateLimitPerMinute: z.number().int().min(10).max(10000).optional().default(60),
  expiresAt: z.string().nullable().optional(),
})

// ============================================================================
// Types
// ============================================================================

interface PartnerApiKey {
  id: string
  name: string
  keyPrefix: string
  maskedKey: string
  environment: 'production' | 'sandbox'
  status: 'active' | 'revoked' | 'expired'
  scopes: string[]
  rateLimitPerMinute: number
  createdAt: string
  lastUsedAt?: string
  expiresAt?: string
  requestCount: number
  isExpiringSoon: boolean
}

interface PartnerApiKeyListResponse {
  keys: PartnerApiKey[]
  total: number
}

interface CreatePartnerApiKeyResponse {
  key: PartnerApiKey
  secretKey: string
}

// ============================================================================
// Helper Functions
// ============================================================================

function generateApiKey(environment: 'production' | 'sandbox'): string {
  const prefix = environment === 'production' ? 'sk_live_' : 'sk_test_'
  const randomPart = randomBytes(32).toString('hex')
  return `${prefix}${randomPart}`
}

function hashApiKey(key: string): string {
  return createHash('sha256').update(key).digest('hex')
}

function maskApiKey(keyPrefix: string, keyHash: string): string {
  const lastFour = keyHash.substring(keyHash.length - 4)
  return `${keyPrefix}...${lastFour}`
}

function isExpiringSoon(expiresAt: string | null): boolean {
  if (!expiresAt) return false
  const expiry = new Date(expiresAt)
  const now = new Date()
  const diffDays = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  return diffDays <= 7 && diffDays > 0
}

function validateScopes(scopes: string[]): ApiKeyScope[] {
  return scopes.filter((scope): scope is ApiKeyScope =>
    (API_KEY_SCOPES as readonly string[]).includes(scope)
  )
}

// ============================================================================
// GET /api/v2/partner/api-keys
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

    // Query API keys from database
    // Note: Using type assertion because api_keys may not be in generated types
    const { data: keysData, error: dbError } = await (supabase as any)
      .from('api_keys')
      .select('*')
      .eq('partner_id', user.id)
      .order('created_at', { ascending: false })

    if (dbError) {
      console.error('Database error:', dbError)
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Failed to fetch API keys', code: 'DATABASE_ERROR' },
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const keys: PartnerApiKey[] = (keysData || []).map((key: any) => {
      // Check if key should be marked as expired
      let status = key.status || 'active'
      if (status === 'active' && key.expires_at && new Date(key.expires_at) < new Date()) {
        status = 'expired'
      }

      return {
        id: key.id,
        name: key.name || 'Unnamed Key',
        keyPrefix: key.key_prefix || 'sk_',
        maskedKey: maskApiKey(key.key_prefix || 'sk_', key.key_hash || ''),
        environment: key.environment || 'sandbox',
        status,
        scopes: key.scopes || [],
        rateLimitPerMinute: key.rate_limit_per_minute || 60,
        createdAt: key.created_at,
        lastUsedAt: key.last_used_at || undefined,
        expiresAt: key.expires_at || undefined,
        requestCount: key.request_count || 0,
        isExpiringSoon: isExpiringSoon(key.expires_at),
      }
    })

    const response: PartnerApiKeyListResponse = {
      keys,
      total: keys.length,
    }

    return successResponse(response)
  } catch (error) {
    return handleError(error)
  }
}

// ============================================================================
// POST /api/v2/partner/api-keys
// ============================================================================

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(createApiKeySchema, body)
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

    // Generate API key
    const secretKey = generateApiKey(data.environment)
    const keyPrefix = data.environment === 'production' ? 'sk_live_' : 'sk_test_'
    const keyHash = hashApiKey(secretKey)

    // Validate scopes
    const validScopes = validateScopes(data.scopes)

    // Parse expiry date
    let expiresAt: Date | null = null
    if (data.expiresAt) {
      expiresAt = new Date(data.expiresAt)
      if (isNaN(expiresAt.getTime()) || expiresAt <= new Date()) {
        return new Response(
          JSON.stringify({
            success: false,
            error: { message: 'Expiry date must be in the future', code: 'VALIDATION_ERROR' },
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        )
      }
    }

    // Insert API key into database
    const { data: keyData, error: dbError } = await (supabase as any)
      .from('api_keys')
      .insert({
        partner_id: user.id,
        name: data.name,
        key_prefix: keyPrefix,
        key_hash: keyHash,
        environment: data.environment,
        status: 'active',
        scopes: validScopes,
        rate_limit_per_minute: data.rateLimitPerMinute,
        request_count: 0,
        expires_at: expiresAt?.toISOString() || null,
      })
      .select()
      .single()

    if (dbError) {
      console.error('Database error:', dbError)
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Failed to create API key', code: 'DATABASE_ERROR' },
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const apiKey: PartnerApiKey = {
      id: keyData.id,
      name: keyData.name,
      keyPrefix: keyData.key_prefix,
      maskedKey: maskApiKey(keyData.key_prefix, keyData.key_hash),
      environment: keyData.environment,
      status: keyData.status,
      scopes: keyData.scopes || [],
      rateLimitPerMinute: keyData.rate_limit_per_minute,
      createdAt: keyData.created_at,
      expiresAt: keyData.expires_at || undefined,
      requestCount: keyData.request_count || 0,
      isExpiringSoon: isExpiringSoon(keyData.expires_at),
    }

    const response: CreatePartnerApiKeyResponse = {
      key: apiKey,
      secretKey, // Only returned once at creation
    }

    return createdResponse(response)
  } catch (error) {
    return handleError(error)
  }
}
