'use client'

/**
 * Partner Dashboard Page
 *
 * Partner portal overview with:
 * - API usage stats
 * - Recent activity
 * - Quick actions
 */

import Link from 'next/link'
import { Button, Card, CardHeader, CardContent, Badge, ErrorState } from '@/interface/components/ui'
import {
  Key,
  Webhook,
  Activity,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react'
import { usePartnerDashboard, usePartnerApiKeys, useWebhooks } from '@/interface/api/hooks'

// ============================================================================
// Main Component
// ============================================================================

export default function PartnerDashboardPage() {
  // Fetch dashboard stats
  const { data: dashboardData, isLoading, error } = usePartnerDashboard()
  const { data: apiKeysData } = usePartnerApiKeys()
  useWebhooks() // Prefetch webhooks data

  // Map API data to page format
  const apiStats = dashboardData ? {
    totalRequests: dashboardData.totalRequests,
    successRate: dashboardData.successRate,
    averageLatency: dashboardData.averageLatency,
    activeKeys: dashboardData.activeKeys,
  } : {
    totalRequests: 0,
    successRate: 0,
    averageLatency: 0,
    activeKeys: apiKeysData?.keys.filter(k => k.status === 'active').length || 0,
  }

  const recentActivity = dashboardData?.recentActivity || []

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-surface-raised rounded w-48 mb-4" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-surface-raised rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="py-12 text-center">
        <ErrorState
          title="Failed to load dashboard"
          message={error instanceof Error ? error.message : 'An error occurred'}
        />
      </div>
    )
  }
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Partner Dashboard</h1>
          <p className="text-body-md text-fg-muted">
            Monitor your API usage and manage integrations
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/partner/api-keys">
            <Button variant="outline" className="flex items-center gap-2">
              <Key className="w-4 h-4" />
              API Keys
            </Button>
          </Link>
          <Link href="/partner/webhooks">
            <Button className="flex items-center gap-2">
              <Webhook className="w-4 h-4" />
              Webhooks
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <Activity className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Total Requests</p>
                <p className="text-heading-md font-semibold text-fg">
                  {apiStats.totalRequests.toLocaleString()}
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
                <p className="text-body-xs text-fg-muted">Success Rate</p>
                <p className="text-heading-md font-semibold text-fg">{apiStats.successRate}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Avg Latency</p>
                <p className="text-heading-md font-semibold text-fg">{apiStats.averageLatency}ms</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <Key className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Active Keys</p>
                <p className="text-heading-md font-semibold text-fg">
                  {apiKeysData?.keys.filter(k => k.status === 'active').length || apiStats.activeKeys}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/partner/api-keys">
          <Card className="hover:border-brand-primary transition-colors cursor-pointer">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                  <Key className="w-5 h-5 text-brand" />
                </div>
                <h3 className="font-medium text-fg">API Keys</h3>
              </div>
              <p className="text-body-sm text-fg-muted mb-4">
                Manage your API keys and access tokens
              </p>
              <div className="flex items-center gap-2 text-body-sm text-brand">
                <span>Manage keys</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/partner/webhooks">
          <Card className="hover:border-brand-primary transition-colors cursor-pointer">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                  <Webhook className="w-5 h-5 text-brand" />
                </div>
                <h3 className="font-medium text-fg">Webhooks</h3>
              </div>
              <p className="text-body-sm text-fg-muted mb-4">
                Configure webhook endpoints for events
              </p>
              <div className="flex items-center gap-2 text-body-sm text-brand">
                <span>Configure</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/partner/sandbox">
          <Card className="hover:border-brand-primary transition-colors cursor-pointer">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                  <Activity className="w-5 h-5 text-brand" />
                </div>
                <h3 className="font-medium text-fg">Sandbox</h3>
              </div>
              <p className="text-body-sm text-fg-muted mb-4">
                Test your integrations in a safe environment
              </p>
              <div className="flex items-center gap-2 text-body-sm text-brand">
                <span>Open sandbox</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <h2 className="text-heading-md font-semibold text-fg">Recent Activity</h2>
          <p className="text-body-sm text-fg-muted">Latest API and webhook events</p>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentActivity.length > 0 ? (
              recentActivity.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-start justify-between p-4 bg-surface-tertiary rounded-lg"
                >
                  <div className="flex items-start gap-3 flex-1">
                    <div className="w-8 h-8 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                      {activity.type === 'api' ? (
                        <Activity className="w-4 h-4 text-brand" />
                      ) : activity.type === 'webhook' ? (
                        <Webhook className="w-4 h-4 text-brand" />
                      ) : (
                        <Key className="w-4 h-4 text-brand" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-fg mb-1">{activity.title}</h4>
                      <p className="text-body-sm text-fg-muted">{activity.description}</p>
                      <p className="text-body-xs text-fg-muted mt-1">
                        {new Date(activity.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  {activity.status === 'success' ? (
                    <Badge variant="success" className="flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Success
                    </Badge>
                  ) : (
                    <Badge variant="danger" className="flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      Error
                    </Badge>
                  )}
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-fg-muted">
                <p>No recent activity</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

