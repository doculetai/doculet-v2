/**
 * Fraud Rules API Route
 *
 * GET   /api/v2/admin/fraud/rules - List all rule configurations
 * PATCH /api/v2/admin/fraud/rules - Update a rule configuration
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import {
  requireRole,
  successResponse,
  handleError,
  validateBody,
} from '../../../_shared'
import { FraudConfigRepository } from '@/infrastructure/fraud/repositories/fraud-config-repository'
import { Result } from '@/domain/shared/types'

// Validation schema for PATCH request
const updateRuleSchema = z.object({
  ruleName: z.string().min(1),
  enabled: z.boolean().optional(),
  weight: z.number().min(0.1).max(3.0).optional(),
  thresholds: z.record(z.string(), z.unknown()).optional(),
})

/**
 * GET /api/v2/admin/fraud/rules
 *
 * List all fraud rule configurations.
 * Admin only.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')

    const repository = new FraudConfigRepository()
    const result = await repository.getAllRuleConfigs()

    if (!Result.isOk(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * PATCH /api/v2/admin/fraud/rules
 *
 * Update a fraud rule configuration.
 * Admin only.
 */
export async function PATCH(req: NextRequest) {
  try {
    const user = await requireRole(req, 'admin')
    const body = validateBody(updateRuleSchema, await req.json())

    const repository = new FraudConfigRepository()

    // Build update input
    const updateInput: {
      enabled?: boolean
      weight?: number
      thresholds?: Record<string, unknown>
    } = {}

    if (body.enabled !== undefined) {
      updateInput.enabled = body.enabled
    }

    if (body.weight !== undefined) {
      updateInput.weight = body.weight
    }

    if (body.thresholds !== undefined) {
      updateInput.thresholds = body.thresholds
    }

    // Perform update
    const result = await repository.updateRuleConfig(
      body.ruleName,
      updateInput,
      user.id
    )

    if (!Result.isOk(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
