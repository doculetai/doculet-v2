/**
 * Admin Platform Health API Route
 *
 * GET /api/v2/admin/platform/health - Get platform health status (admin only)
 */

import { NextRequest } from 'next/server'
import {
  requireRole,
  successResponse,
  handleError,
} from '../../../_shared'

/**
 * GET /api/v2/admin/platform/health
 *
 * Get platform health and integration status.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')

    // Mock health data - in production, this would check actual system health
    const health = {
      integrations: [
        {
          id: '1',
          name: 'Supabase Database',
          description: 'Primary database connection',
          status: 'connected' as const,
          icon: 'database',
          lastSync: new Date().toISOString(),
          apiVersion: '1.0',
        },
        {
          id: '2',
          name: 'Paystack Payment Gateway',
          description: 'Payment processing integration',
          status: 'connected' as const,
          icon: 'credit-card',
          lastSync: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
          apiVersion: '2.0',
        },
        {
          id: '3',
          name: 'Resend Email Service',
          description: 'Email delivery service',
          status: 'connected' as const,
          icon: 'mail',
          lastSync: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
          apiVersion: '1.0',
        },
      ],
      systemHealth: [
        {
          component: 'API Server',
          status: 'healthy' as const,
          latency: 45,
          uptime: 99.9,
          lastChecked: new Date().toISOString(),
        },
        {
          component: 'Database',
          status: 'healthy' as const,
          latency: 12,
          uptime: 99.95,
          lastChecked: new Date().toISOString(),
        },
        {
          component: 'Cache',
          status: 'healthy' as const,
          latency: 3,
          uptime: 99.8,
          lastChecked: new Date().toISOString(),
        },
        {
          component: 'File Storage',
          status: 'healthy' as const,
          latency: 120,
          uptime: 99.7,
          lastChecked: new Date().toISOString(),
        },
      ],
    }

    return successResponse(health)
  } catch (error) {
    return handleError(error)
  }
}

