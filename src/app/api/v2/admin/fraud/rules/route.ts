/**
 * Fraud Rules API Route
 *
 * CRUD operations for fraud detection rules configuration.
 * Admin only access.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createConsoleLogger } from '@/infrastructure/logging'
import { requireRole, handleError } from '../../../_shared'

// Define the shape of a fraud rule for the API response and request body
interface FraudRule {
  ruleName: string
  enabled: boolean
  weight: number
  thresholds: Record<string, unknown>
  description?: string
  category?: string
  updatedAt: string
  createdAt: string
}

/**
 * GET /api/v2/admin/fraud/rules
 *
 * List all fraud detection rules.
 * Requires admin role.
 */
export async function GET(req: NextRequest) {
  const logger = createConsoleLogger({ operation: 'GET /api/v2/admin/fraud/rules' })
  const startTime = Date.now()
  logger.info('Received request for fraud rules')

  try {
    // Verify admin authentication using standardized helper
    const user = await requireRole(req, 'admin')

    const supabase = await createClient()

    const { data, error } = await supabase
      .from('fraud_rule_configs' as ReturnType<typeof supabase.from>)
      .select('*')

    if (error) {
      logger.error('Error fetching fraud rules from Supabase', new Error(error.message), {
        duration: Date.now() - startTime,
        userId: user.id,
      })
      return NextResponse.json({ error: 'Failed to fetch fraud rules' }, { status: 500 })
    }

    logger.info('Successfully fetched fraud rules', {
      count: data?.length,
      duration: Date.now() - startTime,
      userId: user.id,
    })
    return NextResponse.json({ success: true, data }, { status: 200 })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST /api/v2/admin/fraud/rules
 *
 * Create a new fraud detection rule.
 * Requires admin role.
 */
export async function POST(req: NextRequest) {
  const logger = createConsoleLogger({ operation: 'POST /api/v2/admin/fraud/rules' })
  const startTime = Date.now()
  logger.info('Received request to create fraud rule')

  try {
    // Verify admin authentication using standardized helper
    const user = await requireRole(req, 'admin')

    const supabase = await createClient()
    const ruleData: FraudRule = await req.json()
    const { ruleName, enabled, weight, thresholds, description, category } = ruleData

    if (!ruleName || enabled === undefined || weight === undefined || !thresholds) {
      logger.warn('Missing required fields for fraud rule creation', { ruleData, userId: user.id })
      return NextResponse.json(
        { success: false, error: 'Missing required fields: ruleName, enabled, weight, thresholds' },
        { status: 400 }
      )
    }

    // Check if ruleName already exists to prevent duplicates
    const { data: existingRule } = await supabase
      .from('fraud_rule_configs' as ReturnType<typeof supabase.from>)
      .select('rule_name')
      .eq('rule_name', ruleName)
      .maybeSingle()

    if (existingRule) {
      logger.warn('Fraud rule with this name already exists', { ruleName, userId: user.id })
      return NextResponse.json(
        { success: false, error: `Fraud rule with name '${ruleName}' already exists.` },
        { status: 409 }
      )
    }

    const { data: newRule, error } = await supabase
      .from('fraud_rule_configs' as ReturnType<typeof supabase.from>)
      .insert([
        {
          rule_name: ruleName,
          enabled,
          weight,
          thresholds,
          description,
          category,
          updated_at: new Date().toISOString(),
        },
      ])
      .select('*')
      .single()

    if (error) {
      logger.error('Error creating fraud rule in Supabase', new Error(error.message), {
        ruleName,
        duration: Date.now() - startTime,
        userId: user.id,
      })
      return NextResponse.json({ success: false, error: 'Failed to create fraud rule' }, { status: 500 })
    }

    logger.info('Fraud rule created successfully', {
      ruleName,
      userId: user.id,
      duration: Date.now() - startTime,
    })
    return NextResponse.json({ success: true, data: newRule }, { status: 201 })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * PATCH /api/v2/admin/fraud/rules
 *
 * Update an existing fraud detection rule.
 * Requires admin role.
 */
export async function PATCH(req: NextRequest) {
  const logger = createConsoleLogger({ operation: 'PATCH /api/v2/admin/fraud/rules' })
  const startTime = Date.now()
  logger.info('Received request to update fraud rules')

  try {
    // Verify admin authentication using standardized helper
    const user = await requireRole(req, 'admin')

    const supabase = await createClient()
    const updateData = await req.json()
    const { ruleName, enabled, weight, thresholds } = updateData

    if (!ruleName) {
      logger.warn('Missing ruleName for updating fraud rule', { updateData, userId: user.id })
      return NextResponse.json(
        { success: false, error: 'Missing required field: ruleName' },
        { status: 400 }
      )
    }

    // Prepare update payload
    const updatePayload: Record<string, unknown> = {}
    if (enabled !== undefined) updatePayload.enabled = enabled
    if (weight !== undefined) updatePayload.weight = weight
    if (thresholds !== undefined) updatePayload.thresholds = thresholds
    updatePayload.updated_at = new Date().toISOString()

    const { data: updatedRule, error } = await supabase
      .from('fraud_rule_configs' as ReturnType<typeof supabase.from>)
      .update(updatePayload)
      .eq('rule_name', ruleName)
      .select('*')
      .single()

    if (error) {
      logger.error('Error updating fraud rule in Supabase', new Error(error.message), {
        ruleName,
        updatePayload,
        duration: Date.now() - startTime,
        userId: user.id,
      })
      return NextResponse.json({ success: false, error: 'Failed to update fraud rule' }, { status: 500 })
    }

    if (!updatedRule) {
      logger.warn('Fraud rule not found for update', { ruleName, userId: user.id })
      return NextResponse.json({ success: false, error: 'Fraud rule not found' }, { status: 404 })
    }

    logger.info('Fraud rule updated successfully', {
      ruleName,
      userId: user.id,
      duration: Date.now() - startTime,
    })
    return NextResponse.json({ success: true, data: updatedRule }, { status: 200 })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * DELETE /api/v2/admin/fraud/rules
 *
 * Delete a fraud detection rule.
 * Requires admin role.
 */
export async function DELETE(req: NextRequest) {
  const logger = createConsoleLogger({ operation: 'DELETE /api/v2/admin/fraud/rules' })
  const startTime = Date.now()
  logger.info('Received request to delete fraud rule')

  try {
    // Verify admin authentication using standardized helper
    const user = await requireRole(req, 'admin')

    const supabase = await createClient()
    const { searchParams } = new URL(req.url)
    const ruleName = searchParams.get('ruleName')

    if (!ruleName) {
      logger.warn('Missing ruleName for deleting fraud rule', { userId: user.id })
      return NextResponse.json(
        { success: false, error: 'Missing required query parameter: ruleName' },
        { status: 400 }
      )
    }

    const { error } = await supabase
      .from('fraud_rule_configs' as ReturnType<typeof supabase.from>)
      .delete()
      .eq('rule_name', ruleName)

    if (error) {
      logger.error('Error deleting fraud rule from Supabase', new Error(error.message), {
        ruleName,
        duration: Date.now() - startTime,
        userId: user.id,
      })
      return NextResponse.json({ success: false, error: 'Failed to delete fraud rule' }, { status: 500 })
    }

    logger.info('Fraud rule deleted successfully', {
      ruleName,
      userId: user.id,
      duration: Date.now() - startTime,
    })
    return NextResponse.json({ success: true, message: 'Fraud rule deleted successfully' }, { status: 200 })
  } catch (error) {
    return handleError(error)
  }
}
