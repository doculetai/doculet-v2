/**
 * Send Notification API Route
 *
 * POST /api/v2/notifications/send - Send a new notification
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { SendNotificationCommand } from '@/application/notification'
import type { TemplateVariablesData } from '@/domain/notification/value-objects/template-variables'
import {
  requireAuth,
  handleError,
  createdResponse,
  validateBody,
} from '../../_shared'
import { z } from 'zod'

// Template variable value schema - matches TemplateVariableValue type
const templateVariableValueSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.null(),
])

// Request body schema for sending a notification
const sendNotificationSchema = z.object({
  channel: z.enum(['email', 'sms', 'in_app', 'push']),
  priority: z.enum(['low', 'normal', 'high', 'critical']).default('normal'),
  templateId: z.string().min(1, 'Template ID is required'),
  variables: z.record(z.string(), templateVariableValueSchema).default({}),
  recipientDestination: z.string().min(1, 'Recipient destination is required'),
  recipientName: z.string().optional(),
  subject: z.string().optional(),
  scheduledFor: z.coerce.date().optional(),
  expiresAt: z.coerce.date().optional(),
  sourceEventId: z.string().uuid().optional(),
})

/**
 * POST /api/v2/notifications/send
 *
 * Send a new notification to the authenticated user.
 *
 * Request body:
 * - channel: 'email' | 'sms' | 'in_app' | 'push' (required)
 * - priority: 'low' | 'normal' | 'high' | 'critical' (default: 'normal')
 * - templateId: string (required)
 * - variables: Record<string, unknown> (template variables)
 * - recipientDestination: string (email/phone/device token)
 * - recipientName: string (optional display name)
 * - subject: string (optional, for emails)
 * - scheduledFor: Date (optional, for scheduled delivery)
 * - expiresAt: Date (optional, notification expiry)
 * - sourceEventId: string (optional, UUID of source event)
 *
 * @returns { notificationId: string }
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(sendNotificationSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new SendNotificationCommand(
        user.id,
        data.channel,
        data.priority,
        data.templateId,
        data.variables as TemplateVariablesData,
        data.recipientDestination,
        data.recipientName,
        data.subject,
        data.scheduledFor,
        data.expiresAt,
        data.sourceEventId
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse({ notificationId: result.value })
  } catch (error) {
    return handleError(error)
  }
}
