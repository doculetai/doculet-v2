/**
 * Health Check Scheduled Function
 *
 * Runs every 5 minutes to:
 * 1. Check health of all external services
 * 2. Update service_health table
 * 3. Update uptime_history
 * 4. Send alerts if a service goes down
 *
 * Uses Inngest cron for reliable scheduling.
 */

import { inngest } from '../../client'
import { runAllHealthChecks, getServiceDisplayName } from '@/infrastructure/status'
import { getVerifiedSubscribers } from '@/infrastructure/status/status-repository'
import { createAdminClient } from '@/infrastructure/persistence/supabase'

/**
 * Scheduled health check function
 * Runs every 5 minutes to monitor all services
 */
export const healthCheck = inngest.createFunction(
  {
    id: 'status-health-check',
    name: 'Status Health Check',
    retries: 2,
    concurrency: {
      limit: 1, // Only one health check at a time
    },
  },
  { cron: '*/5 * * * *' }, // Every 5 minutes
  async ({ step }) => {
    const startTime = new Date()
    console.info('[HealthCheck] Starting scheduled health check', {
      startedAt: startTime.toISOString(),
    })

    // Step 1: Run all health checks
    const results = await step.run('run-health-checks', async () => {
      const healthResults = await runAllHealthChecks()

      console.info('[HealthCheck] Health check results', {
        overall: healthResults.overallStatus,
        services: healthResults.results.map((r) => ({
          service: r.service,
          status: r.status,
          responseTime: r.responseTimeMs,
        })),
      })

      return {
        overall: healthResults.overallStatus,
        results: healthResults.results.map((r) => ({
          service: r.service,
          status: r.status,
          responseTimeMs: r.responseTimeMs,
          error: r.error,
        })),
        checkedAt: healthResults.checkedAt.toISOString(),
      }
    })

    // Step 2: Check for status changes and send alerts
    await step.run('check-status-changes', async () => {
      const supabase = createAdminClient()

      // Get previous status from database
      const { data: previousStatuses } = await (supabase as any).from('service_health').select('service_name, status')

      const previousMap = new Map(
        ((previousStatuses || []) as Array<{ service_name: string; status: string }>).map((s) => [s.service_name, s.status])
      )

      // Find services that went down or recovered
      const downgradedServices: string[] = []
      const recoveredServices: string[] = []

      for (const result of results.results) {
        const previousStatus = previousMap.get(result.service)

        // Service went down
        if (result.status === 'down' && previousStatus !== 'down') {
          downgradedServices.push(result.service)
        }

        // Service recovered
        if (result.status === 'operational' && (previousStatus === 'down' || previousStatus === 'degraded')) {
          recoveredServices.push(result.service)
        }
      }

      return { downgradedServices, recoveredServices }
    })

    // Step 3: Send alert notifications if services went down
    const statusChanges = await step.run('get-status-changes', async () => {
      const supabase = createAdminClient()

      // Get previous status from database
      const { data: previousStatuses } = await (supabase as any).from('service_health').select('service_name, status')

      const previousMap = new Map(
        ((previousStatuses || []) as Array<{ service_name: string; status: string }>).map((s) => [s.service_name, s.status])
      )

      const downgradedServices: string[] = []
      const recoveredServices: string[] = []

      for (const result of results.results) {
        const previousStatus = previousMap.get(result.service)

        if (result.status === 'down' && previousStatus !== 'down') {
          downgradedServices.push(result.service)
        }

        if (result.status === 'operational' && (previousStatus === 'down' || previousStatus === 'degraded')) {
          recoveredServices.push(result.service)
        }
      }

      return { downgradedServices, recoveredServices }
    })

    // Step 4: Send notifications for service status changes
    if (statusChanges.downgradedServices.length > 0 || statusChanges.recoveredServices.length > 0) {
      await step.run('send-status-notifications', async () => {
        const subscribers = await getVerifiedSubscribers()

        if (subscribers.length === 0) {
          console.info('[HealthCheck] No subscribers to notify')
          return { notified: 0 }
        }

        // For now, we'll just log the notification intent
        // In production, this would send emails via Resend
        console.info('[HealthCheck] Would notify subscribers about status changes', {
          subscriberCount: subscribers.length,
          downgradedServices: statusChanges.downgradedServices.map(getServiceDisplayName),
          recoveredServices: statusChanges.recoveredServices.map(getServiceDisplayName),
        })

        // Emit event for notification sending
        if (statusChanges.downgradedServices.length > 0) {
          await inngest.send({
            name: 'doculet/status.service_down',
            data: {
              eventId: `service_down_${Date.now()}`,
              services: statusChanges.downgradedServices,
              serviceNames: statusChanges.downgradedServices.map(getServiceDisplayName),
              occurredAt: new Date().toISOString(),
            },
          })
        }

        if (statusChanges.recoveredServices.length > 0) {
          await inngest.send({
            name: 'doculet/status.service_recovered',
            data: {
              eventId: `service_recovered_${Date.now()}`,
              services: statusChanges.recoveredServices,
              serviceNames: statusChanges.recoveredServices.map(getServiceDisplayName),
              occurredAt: new Date().toISOString(),
            },
          })
        }

        return { notified: subscribers.length }
      })
    }

    // Step 5: Clean up old uptime history
    await step.run('cleanup-old-history', async () => {
      const supabase = createAdminClient()

      try {
        await (supabase as any).rpc('cleanup_old_uptime_history')
        console.info('[HealthCheck] Cleaned up old uptime history')
      } catch (error) {
        console.warn('[HealthCheck] Failed to cleanup old history', {
          error: error instanceof Error ? error.message : 'Unknown error',
        })
      }

      return { cleaned: true }
    })

    // Step 6: Log summary
    const duration = Date.now() - startTime.getTime()
    console.info('[HealthCheck] Health check completed', {
      overall: results.overall,
      durationMs: duration,
      servicesChecked: results.results.length,
      completedAt: new Date().toISOString(),
    })

    return {
      success: true,
      overall: results.overall,
      durationMs: duration,
      servicesChecked: results.results.length,
      statusChanges: {
        downgraded: statusChanges.downgradedServices.length,
        recovered: statusChanges.recoveredServices.length,
      },
      completedAt: new Date().toISOString(),
    }
  }
)

/**
 * Manual health check trigger
 * Can be called via API to trigger an immediate health check
 */
export const manualHealthCheck = inngest.createFunction(
  {
    id: 'status-manual-health-check',
    name: 'Manual Status Health Check',
    retries: 1,
  },
  { event: 'doculet/status.check_requested' },
  async ({ event, step }) => {
    console.info('[HealthCheck] Manual health check requested', {
      requestedBy: event.data.requestedBy,
      requestedAt: event.data.occurredAt,
    })

    // Run health checks
    const results = await step.run('run-manual-health-checks', async () => {
      const healthResults = await runAllHealthChecks()

      return {
        overall: healthResults.overallStatus,
        results: healthResults.results.map((r) => ({
          service: r.service,
          status: r.status,
          responseTimeMs: r.responseTimeMs,
          error: r.error,
        })),
        checkedAt: healthResults.checkedAt.toISOString(),
      }
    })

    return {
      success: true,
      ...results,
    }
  }
)
