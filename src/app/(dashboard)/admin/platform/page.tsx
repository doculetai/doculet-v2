'use client'

/**
 * Admin Platform Page
 *
 * Platform integrations and system health monitoring.
 */

import { useState } from 'react'
import { Button, Card, CardHeader, CardContent, Badge } from '@/interface/components/ui'
import {
  RefreshCw,
  Settings,
  Server,
  Cloud,
  Shield,
  CreditCard,
  Mail,
  Database,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { getStatusConfig, integrationStatusConfig, systemHealthStatusConfig } from '@/lib/utils/status'
import { usePlatformHealth, type Integration, type SystemHealth } from '@/lib/react-query/hooks'

// ============================================================================
// Icon Mapping
// ============================================================================

const iconMap: Record<string, LucideIcon> = {
  server: Server,
  cloud: Cloud,
  shield: Shield,
  creditCard: CreditCard,
  mail: Mail,
  database: Database,
  settings: Settings,
}

function getIconComponent(iconName: string): LucideIcon {
  return iconMap[iconName] || Server
}

// ============================================================================
// Mock Data (removed - using API now)
// ============================================================================

// ============================================================================
// Components
// ============================================================================

function IntegrationCard({ integration }: { integration: Integration }) {
  const Icon = getIconComponent(integration.icon)
  const config = getStatusConfig(integration.status, integrationStatusConfig)
  const StatusIcon = config.icon

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
              <Icon className="w-5 h-5 text-brand" />
            </div>
            <div>
              <h3 className="font-medium text-fg">{integration.name}</h3>
              <p className="text-body-sm text-fg-muted">{integration.description}</p>
            </div>
          </div>
          <Badge variant={config.variant} className="flex items-center gap-1">
            <StatusIcon className="w-3 h-3" />
            {config.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {integration.lastSync && (
            <div>
              <span className="text-body-xs text-fg-muted">Last Sync</span>
              <p className="text-body-sm font-medium text-fg">{integration.lastSync}</p>
            </div>
          )}
          {integration.apiVersion && (
            <div>
              <span className="text-body-xs text-fg-muted">API Version</span>
              <p className="text-body-sm font-medium text-fg">{integration.apiVersion}</p>
            </div>
          )}
          <Button variant="outline" size="sm" className="w-full mt-2">
            <Settings className="w-4 h-4 mr-2" />
            Configure
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function HealthCard({ health }: { health: SystemHealth }) {
  const config = getStatusConfig(health.status, systemHealthStatusConfig)
  const StatusIcon = config.icon

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'w-10 h-10 rounded-lg flex items-center justify-center',
                health.status === 'healthy'
                  ? 'bg-status-success-subtle'
                  : health.status === 'degraded'
                    ? 'bg-status-warning-subtle'
                    : 'bg-status-error-subtle'
              )}
            >
              <StatusIcon
                className={cn(
                  'w-5 h-5',
                  health.status === 'healthy'
                    ? 'text-status-success'
                    : health.status === 'degraded'
                      ? 'text-status-warning'
                      : 'text-status-error'
                )}
              />
            </div>
            <div>
              <h4 className="font-medium text-fg">{health.component}</h4>
              {health.latency && (
                <p className="text-body-sm text-fg-muted">{health.latency}ms latency</p>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="text-heading-sm font-semibold text-fg">{health.uptime}%</p>
            <p className="text-body-xs text-fg-muted">Uptime</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Main Component
// ============================================================================

export default function AdminPlatformPage() {
  const { data: health, isLoading } = usePlatformHealth()

  const integrations = health?.integrations ?? []
  const systemHealth = health?.systemHealth ?? []
  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleRefresh = async () => {
    setIsRefreshing(true)
    // TODO: Implement API call to refresh platform data
    await new Promise((resolve) => setTimeout(resolve, 1000))
    setIsRefreshing(false)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Platform</h1>
          <p className="text-body-md text-fg-muted">
            Monitor integrations and system health
          </p>
        </div>
        <Button
          variant="outline"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-2"
        >
          <RefreshCw className={cn('w-4 h-4', isRefreshing && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {/* System Health */}
      <Card>
        <CardHeader>
          <h2 className="text-heading-md font-semibold text-fg">System Health</h2>
          <p className="text-body-sm text-fg-muted">Real-time status of platform components</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {isLoading ? (
            <div className="text-center py-8 text-body-sm text-fg-muted">
              Loading system health...
            </div>
          ) : systemHealth.length === 0 ? (
            <div className="text-center py-8 text-body-sm text-fg-muted">
              No health data available
            </div>
          ) : (
            systemHealth.map((health) => (
              <HealthCard key={health.component} health={health} />
            ))
          )}
          </div>
        </CardContent>
      </Card>

      {/* Integrations */}
      <Card>
        <CardHeader>
          <h2 className="text-heading-md font-semibold text-fg">Integrations</h2>
          <p className="text-body-sm text-fg-muted">
            Manage third-party service connections
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {isLoading ? (
            <div className="text-center py-8 text-body-sm text-fg-muted">
              Loading integrations...
            </div>
          ) : integrations.length === 0 ? (
            <div className="text-center py-8 text-body-sm text-fg-muted">
              No integrations configured
            </div>
          ) : (
            integrations.map((integration) => (
              <IntegrationCard key={integration.id} integration={integration} />
            ))
          )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

