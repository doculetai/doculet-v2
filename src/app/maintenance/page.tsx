/**
 * Maintenance Mode Page
 *
 * Displayed when the site is in maintenance mode.
 * Shows a user-friendly message with estimated end time if available.
 */

import { Settings } from 'lucide-react'
import { AuthCard } from '@/interface/components/auth/AuthCard'
import { AuthHeader } from '@/interface/components/auth/AuthHeader'
import { LogoServer } from '@/interface/components/branding'

async function getMaintenanceStatus() {
  // In a real implementation, this would check Edge Config or environment variable
  // For now, we'll return a default status
  const maintenanceEnabled = process.env.MAINTENANCE_MODE === 'true'
  const maintenanceMessage = process.env.MAINTENANCE_MESSAGE || "We're upgrading our systems to serve you better. Please check back soon."
  const estimatedEndTime = process.env.MAINTENANCE_ESTIMATED_END

  return {
    enabled: maintenanceEnabled,
    message: maintenanceMessage,
    estimatedEndTime: estimatedEndTime || null,
  }
}

export default async function MaintenancePage() {
  // Double-check maintenance mode is still active
  // This prevents cached pages from showing after maintenance ends
  const maintenance = await getMaintenanceStatus()

  if (!maintenance?.enabled) {
    // Redirect to home if maintenance is not enabled
    return null
  }

  const estimatedEnd = maintenance.estimatedEndTime
    ? new Date(maintenance.estimatedEndTime)
    : null

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface px-4 py-12">
      <AuthCard maxWidth="md">
        {/* Logo */}
        <div className="mb-8 flex justify-center">
          <LogoServer context="error" location="header" showText />
        </div>

        {/* Icon */}
        <div className="mx-auto w-20 h-20 bg-brand/10 rounded-full flex items-center justify-center mb-8">
          <Settings className="w-10 h-10 text-brand" />
        </div>

        {/* Title */}
        <AuthHeader
          title="Under Maintenance"
          subtitle={
            maintenance.message ||
            "We're upgrading our systems to serve you better. Please check back soon."
          }
          showLogo={false}
        />

        {/* Estimated End Time */}
        {estimatedEnd && (
          <div className="bg-surface-tertiary rounded-xl border border-border-light p-4 mb-6">
            <p className="text-body-sm text-fg-muted mb-1">Estimated completion</p>
            <p className="text-heading-md font-medium text-fg">
              {estimatedEnd.toLocaleString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
                timeZoneName: 'short',
              })}
            </p>
          </div>
        )}

        {/* Status Updates */}
        <div className="text-body-sm text-fg-muted text-center">
          <p>
            For updates, follow us on{' '}
            <a
              href="https://twitter.com/doculet"
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand hover:underline"
            >
              Twitter
            </a>
          </p>
        </div>
      </AuthCard>
    </div>
  )
}

