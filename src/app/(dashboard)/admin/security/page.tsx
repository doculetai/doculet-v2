'use client'

/**
 * Admin Security Page
 *
 * Security settings and monitoring for administrators.
 */

import { useState } from 'react'
import { Button, Card, CardHeader, CardContent, Badge, Input } from '@/interface/components/ui'
import {
  Shield,
  AlertTriangle,
  CheckCircle2,
  Users,
  Eye,
  EyeOff,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { securitySeverityConfig } from '@/lib/utils/status'
import {
  useSecurityEvents,
  useSecurityStats,
  useSecuritySettings,
} from '@/lib/react-query/hooks'

// ============================================================================
// Config
// ============================================================================

const severityConfig = securitySeverityConfig

// ============================================================================
// Main Component
// ============================================================================

export default function AdminSecurityPage() {
  const [showApiKey, setShowApiKey] = useState(false)

  const { data: securityEvents = [], isLoading: eventsLoading } = useSecurityEvents()
  const { data: stats, isLoading: statsLoading } = useSecurityStats()
  const { data: settings, isLoading: settingsLoading } = useSecuritySettings()

  const isLoading = eventsLoading || statsLoading || settingsLoading

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-heading-xl font-semibold text-fg mb-1">Security</h1>
        <p className="text-body-md text-fg-muted">Monitor security events and configure settings</p>
      </div>

      {/* Security Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-success-subtle flex items-center justify-center">
                <Shield className="w-5 h-5 text-status-success" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Security Score</p>
                <p className="text-heading-md font-semibold text-fg">
                  {stats?.securityScore ?? 0}/100
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-warning-subtle flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-status-warning" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Active Threats</p>
                <p className="text-heading-md font-semibold text-fg">
                  {stats?.activeThreats ?? 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <Users className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Blocked IPs</p>
                <p className="text-heading-md font-semibold text-fg">
                  {stats?.blockedIPs ?? 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-success-subtle flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-status-success" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">2FA Enabled</p>
                <p className="text-heading-md font-semibold text-fg">
                  {stats?.twoFactorAdoption ?? 0}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Security Settings */}
      <Card>
        <CardHeader>
          <h2 className="text-heading-md font-semibold text-fg">Security Settings</h2>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg">
              <div>
                <h4 className="font-medium text-fg mb-1">Require 2FA for Admins</h4>
                <p className="text-body-sm text-fg-muted">
                  All admin accounts must have 2FA enabled
                </p>
              </div>
              <Button variant="primary">Enabled</Button>
            </div>
            <div className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg">
              <div>
                <h4 className="font-medium text-fg mb-1">Session Timeout</h4>
                <p className="text-body-sm text-fg-muted">Automatic logout after inactivity</p>
              </div>
              <Input
                type="number"
                defaultValue={settings?.sessionTimeoutHours ?? 24}
                className="w-24"
                readOnly
              />
            </div>
            <div className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg">
              <div>
                <h4 className="font-medium text-fg mb-1">API Key</h4>
                <p className="text-body-sm text-fg-muted">Platform API key for integrations</p>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  type={showApiKey ? 'text' : 'password'}
                  defaultValue={settings?.apiKey ?? 'sk_live_...'}
                  readOnly
                  className="w-64"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowApiKey(!showApiKey)}
                >
                  {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Security Events */}
      <Card>
        <CardHeader>
          <h2 className="text-heading-md font-semibold text-fg">Recent Security Events</h2>
          <p className="text-body-sm text-fg-muted">Monitor platform security activity</p>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {isLoading ? (
              <div className="text-center py-8 text-body-sm text-fg-muted">
                Loading security events...
              </div>
            ) : securityEvents.length === 0 ? (
              <div className="text-center py-8 text-body-sm text-fg-muted">
                No security events found
              </div>
            ) : (
              securityEvents.map((event) => {
              const config = severityConfig[event.severity]
              if (!config) return null
              const SeverityIcon = config.icon
              return (
                <div
                  key={event.id}
                  className="flex items-start justify-between p-4 bg-surface-tertiary rounded-lg"
                >
                  <div className="flex items-start gap-3 flex-1">
                    <div
                      className={cn(
                        'w-8 h-8 rounded-lg flex items-center justify-center',
                        event.severity === 'low'
                          ? 'bg-status-success-subtle'
                          : event.severity === 'medium'
                            ? 'bg-status-warning-subtle'
                            : 'bg-status-error-subtle'
                      )}
                    >
                      <SeverityIcon className={cn('w-4 h-4', config.color)} />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-fg mb-1">{event.description}</h4>
                      <div className="flex items-center gap-4 text-body-sm text-fg-muted">
                        {event.user && <span>User: {event.user}</span>}
                        {event.ipAddress && <span>IP: {event.ipAddress}</span>}
                        <span>
                          {new Date(event.timestamp).toLocaleDateString()} at{' '}
                          {new Date(event.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Badge variant={config.variant}>{config.label}</Badge>
                </div>
              )
            })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

