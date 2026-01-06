/**
 * Admin Settings API Route
 *
 * GET  /api/v2/admin/settings - Get all platform settings
 * PUT  /api/v2/admin/settings - Update platform settings (all categories)
 */

import { NextRequest } from 'next/server'
import { requireRole, successResponse, handleError, validateBody } from '../../_shared'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetPlatformSettingsQuery,
  UpdatePlatformSettingsCommand,
} from '@/application/platform'

// Validation schemas
const generalSettingsSchema = z.object({
  platformName: z.string().min(1).max(100),
  platformUrl: z.string().url(),
  supportEmail: z.string().email(),
  maintenanceMode: z.boolean(),
  allowRegistrations: z.boolean(),
})

const securitySettingsSchema = z.object({
  requireEmailVerification: z.boolean(),
  sessionTimeoutHours: z.number().int().min(1).max(168),
  maxLoginAttempts: z.number().int().min(3).max(10),
  passwordMinLength: z.number().int().min(8).max(128),
  require2FAForAdmins: z.boolean(),
})

const emailSettingsSchema = z.object({
  smtpProvider: z.enum(['resend', 'smtp', 'ses']),
  smtpHost: z.string().optional(),
  smtpPort: z.number().int().min(1).max(65535).optional(),
  smtpUsername: z.string().optional(),
  smtpPassword: z.string().optional(),
  smtpEncryption: z.enum(['tls', 'ssl']).optional(),
  fromEmail: z.string().email(),
  fromName: z.string().min(1).max(100),
  replyToEmail: z.string().email().optional(),
  testEmailEnabled: z.boolean(),
})

const paymentSettingsSchema = z.object({
  paymentProvider: z.enum(['paystack', 'stripe']),
  paystackPublicKey: z.string().optional(),
  paystackSecretKey: z.string().optional(),
  defaultCurrency: z.string().length(3),
  minPaymentAmountKobo: z.number().int().min(0),
  maxPaymentAmountKobo: z.number().int().min(0),
  paymentTimeoutMinutes: z.number().int().min(1).max(1440),
})

const notificationSettingsSchema = z.object({
  emailNotificationsEnabled: z.boolean(),
  smsNotificationsEnabled: z.boolean(),
  pushNotificationsEnabled: z.boolean(),
  defaultNotificationChannels: z.array(z.enum(['email', 'sms', 'push'])),
})

const updateSettingsSchema = z.object({
  category: z.enum(['general', 'security', 'email', 'payments', 'notifications']),
  settings: z.union([
    generalSettingsSchema,
    securitySettingsSchema,
    emailSettingsSchema,
    paymentSettingsSchema,
    notificationSettingsSchema,
  ]),
})

/**
 * GET /api/v2/admin/settings
 *
 * Get all platform settings.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const mediator = await getMediator()

    const query = new GetPlatformSettingsQuery()
    const result = await mediator.query(query)

    if (!Result.isOk(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * PUT /api/v2/admin/settings
 *
 * Update platform settings for a specific category.
 */
export async function PUT(req: NextRequest) {
  try {
    const user = await requireRole(req, 'admin')
    const body = validateBody(updateSettingsSchema, await req.json())
    const mediator = await getMediator()

    const command = new UpdatePlatformSettingsCommand(
      body.category,
      body.settings,
      user.id
    )
    const result = await mediator.send(command)

    if (!Result.isOk(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

