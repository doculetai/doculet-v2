'use client'

/**
 * Status Page
 *
 * Enhanced system status page showing:
 * - Overall status banner
 * - Service status grid (6 services)
 * - 90-day uptime charts
 * - Active incidents
 * - Incident history (past 30 days)
 * - Subscribe form for status updates
 *
 * Uses Brex-style clean design with status indicators.
 */

import { useState, useEffect, useCallback } from 'react'
import { CheckCircle2, AlertCircle, XCircle, Clock, RefreshCw, AlertTriangle } from 'lucide-react'
import { UptimeChart, UptimeChartSkeleton, IncidentTimeline, IncidentTimelineSkeleton, SubscribeForm } from '@/interface/components/status'

// Types for API responses
interface ServiceStatus {
  name: string
  displayName: string
  description: string
  status: 'operational' | 'degraded' | 'down' | 'maintenance'
  lastCheckedAt: string
  responseTimeMs: number | null
}

interface IncidentUpdate {
  id: string
  status: string
  message: string
  createdAt: string
}

interface Incident {
  id: string
  title: string
  status: 'investigating' | 'identified' | 'monitoring' | 'resolved'
  impact: 'none' | 'minor' | 'major' | 'critical'
  affectedServices: string[]
  startedAt: string
  resolvedAt: string | null
  updates: IncidentUpdate[]
}

interface UptimeDay {
  date: string
  uptimePercentage: number
  totalChecks: number
  successfulChecks: number
}

interface ServiceUptime {
  name: string
  displayName: string
  overallUptime: number
  history: UptimeDay[]
}

interface StatusData {
  overall: {
    status: string
    message: string
  }
  services: ServiceStatus[]
  activeIncidents: Incident[]
}

interface UptimeData {
  systemUptime: number
  days: number
  services: ServiceUptime[]
}

// Status display configuration
const statusConfig = {
  operational: {
    icon: CheckCircle2,
    color: 'var(--status-success)',
    bgColor: 'var(--status-success-bg)',
    label: 'Operational',
  },
  degraded: {
    icon: AlertCircle,
    color: 'var(--status-warning)',
    bgColor: 'var(--status-warning-bg)',
    label: 'Degraded Performance',
  },
  down: {
    icon: XCircle,
    color: 'var(--status-error)',
    bgColor: 'var(--status-error-bg)',
    label: 'Service Disruption',
  },
  maintenance: {
    icon: Clock,
    color: 'var(--status-info)',
    bgColor: 'var(--status-info-bg)',
    label: 'Maintenance',
  },
}

// Overall status banner configuration
const overallStatusConfig = {
  operational: {
    icon: CheckCircle2,
    message: 'All Systems Operational',
    bgClass: 'bg-emerald-50 border-emerald-200',
    textClass: 'text-emerald-800',
    iconClass: 'text-emerald-600',
  },
  degraded: {
    icon: AlertCircle,
    message: 'Some Systems Degraded',
    bgClass: 'bg-yellow-50 border-yellow-200',
    textClass: 'text-yellow-800',
    iconClass: 'text-yellow-600',
  },
  down: {
    icon: AlertTriangle,
    message: 'Major System Outage',
    bgClass: 'bg-red-50 border-red-200',
    textClass: 'text-red-800',
    iconClass: 'text-red-600',
  },
  maintenance: {
    icon: Clock,
    message: 'Scheduled Maintenance',
    bgClass: 'bg-blue-50 border-blue-200',
    textClass: 'text-blue-800',
    iconClass: 'text-blue-600',
  },
}

export default function StatusPage() {
  const [statusData, setStatusData] = useState<StatusData | null>(null)
  const [uptimeData, setUptimeData] = useState<UptimeData | null>(null)
  const [incidentHistory, setIncidentHistory] = useState<Incident[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(new Date())
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async (showRefreshState = false) => {
    if (showRefreshState) setIsRefreshing(true)
    setError(null)

    try {
      // Fetch all data in parallel
      const [statusRes, uptimeRes, incidentsRes] = await Promise.all([
        fetch('/api/v2/status'),
        fetch('/api/v2/status/uptime?days=90'),
        fetch('/api/v2/status/incidents?days=30'),
      ])

      if (!statusRes.ok || !uptimeRes.ok || !incidentsRes.ok) {
        throw new Error('Failed to fetch status data')
      }

      const [status, uptime, incidents] = await Promise.all([
        statusRes.json(),
        uptimeRes.json(),
        incidentsRes.json(),
      ])

      setStatusData(status)
      setUptimeData(uptime)
      setIncidentHistory(incidents.incidents || [])
      setLastUpdated(new Date())
    } catch (err) {
      console.error('Failed to fetch status data:', err)
      setError('Failed to load status data. Please try again.')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchData()

    // Auto-refresh every 60 seconds
    const interval = setInterval(() => fetchData(false), 60000)

    return () => clearInterval(interval)
  }, [fetchData])

  const refreshStatus = () => {
    fetchData(true)
  }

  // Determine overall status
  const overallStatus = statusData?.overall.status as keyof typeof overallStatusConfig || 'operational'
  const overallConfig = overallStatusConfig[overallStatus]
  const OverallIcon = overallConfig.icon

  // Separate active and resolved incidents
  const activeIncidents = statusData?.activeIncidents || []
  const resolvedIncidents = incidentHistory.filter((i) => i.status === 'resolved')

  return (
    <>
      {/* Hero */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center max-w-[1000px] mx-auto">
            <p
              className="text-[11px] font-medium uppercase tracking-[0.1em] mb-4"
              style={{ color: 'var(--marketing-text-muted)' }}
            >
              SYSTEM STATUS
            </p>
            <h1
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-6"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Service Status
            </h1>
            <p
              className="text-[18px] lg:text-[20px] leading-[1.5] max-w-[600px] mx-auto"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Real-time status of all Doculet services. We monitor our systems 24/7.
            </p>
          </div>
        </div>
      </section>

      {/* Overall Status Banner */}
      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="max-w-[1000px] mx-auto">
            {isLoading ? (
              <div className="bg-white rounded-[12px] p-8 lg:p-12 border animate-pulse" style={{ borderColor: 'var(--marketing-border)' }}>
                <div className="flex items-center justify-center gap-4 mb-6">
                  <div className="w-16 h-16 bg-gray-200 rounded-2xl" />
                  <div className="text-left">
                    <div className="h-8 w-64 bg-gray-200 rounded mb-2" />
                    <div className="h-4 w-48 bg-gray-200 rounded" />
                  </div>
                </div>
              </div>
            ) : error ? (
              <div className="bg-red-50 border border-red-200 rounded-[12px] p-8 text-center">
                <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-red-600" />
                <p className="text-red-800 font-medium mb-4">{error}</p>
                <button
                  onClick={refreshStatus}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-red-100 text-red-700 hover:bg-red-200 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Try Again
                </button>
              </div>
            ) : (
              <div
                className={`rounded-[12px] p-8 lg:p-12 border text-center ${overallConfig.bgClass}`}
              >
                <div className="flex items-center justify-center gap-4 mb-6">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${overallConfig.bgClass}`}>
                    <OverallIcon className={`w-8 h-8 ${overallConfig.iconClass}`} />
                  </div>
                  <div className="text-left">
                    <h2 className={`text-3xl font-semibold mb-1 ${overallConfig.textClass}`}>
                      {overallConfig.message}
                    </h2>
                    <p className="text-sm" style={{ color: 'var(--marketing-text-muted)' }}>
                      Last updated: {lastUpdated.toLocaleTimeString()}
                    </p>
                  </div>
                </div>
                <button
                  onClick={refreshStatus}
                  disabled={isRefreshing}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60"
                  style={{
                    backgroundColor: 'white',
                    color: 'var(--marketing-text-primary)',
                  }}
                >
                  <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                  {isRefreshing ? 'Refreshing...' : 'Refresh Status'}
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Service Status Grid */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="max-w-[1000px] mx-auto">
            <h2
              className="text-2xl font-semibold mb-8"
              style={{ color: 'var(--marketing-text-primary)' }}
            >
              Service Status
            </h2>

            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="bg-white rounded-[12px] p-6 border animate-pulse" style={{ borderColor: 'var(--marketing-border)' }}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-gray-200 rounded-xl" />
                        <div>
                          <div className="h-5 w-32 bg-gray-200 rounded mb-2" />
                          <div className="h-4 w-48 bg-gray-200 rounded" />
                        </div>
                      </div>
                      <div className="h-6 w-24 bg-gray-200 rounded-lg" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {statusData?.services.map((service) => {
                  const config = statusConfig[service.status]
                  const Icon = config.icon

                  return (
                    <div
                      key={service.name}
                      className="bg-white rounded-[12px] p-6 border transition-all duration-500 hover:shadow-marketing-card-hover"
                      style={{ borderColor: 'var(--marketing-border)' }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div
                            className="w-12 h-12 rounded-xl flex items-center justify-center"
                            style={{ backgroundColor: config.bgColor }}
                          >
                            <Icon className="w-6 h-6" style={{ color: config.color }} />
                          </div>
                          <div>
                            <h3
                              className="text-lg font-semibold mb-1"
                              style={{ color: 'var(--marketing-text-primary)' }}
                            >
                              {service.displayName}
                            </h3>
                            <p className="text-sm leading-relaxed" style={{ color: 'var(--marketing-text-muted)' }}>
                              {service.description}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span
                            className="inline-block px-3 py-1 rounded-lg text-xs font-medium mb-1"
                            style={{
                              backgroundColor: config.bgColor,
                              color: config.color,
                            }}
                          >
                            {config.label}
                          </span>
                          {service.responseTimeMs && service.responseTimeMs > 0 && (
                            <p className="text-xs" style={{ color: 'var(--marketing-text-muted)' }}>
                              {service.responseTimeMs}ms
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Uptime Charts */}
      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="max-w-[1000px] mx-auto">
            <div className="flex items-center justify-between mb-8">
              <h2
                className="text-2xl font-semibold"
                style={{ color: 'var(--marketing-text-primary)' }}
              >
                90-Day Uptime
              </h2>
              {uptimeData && (
                <span className="text-lg font-medium" style={{ color: 'var(--status-success)' }}>
                  {uptimeData.systemUptime.toFixed(2)}% average
                </span>
              )}
            </div>

            {isLoading ? (
              <div className="space-y-8 bg-white rounded-[12px] p-6 border" style={{ borderColor: 'var(--marketing-border)' }}>
                {[1, 2, 3].map((i) => (
                  <UptimeChartSkeleton key={i} />
                ))}
              </div>
            ) : uptimeData && uptimeData.services.length > 0 ? (
              <div className="bg-white rounded-[12px] p-6 border space-y-8" style={{ borderColor: 'var(--marketing-border)' }}>
                {uptimeData.services.map((service) => (
                  <UptimeChart
                    key={service.name}
                    serviceName={service.name}
                    displayName={service.displayName}
                    history={service.history}
                    overallUptime={service.overallUptime}
                    days={90}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-[12px] p-8 border text-center" style={{ borderColor: 'var(--marketing-border)' }}>
                <p style={{ color: 'var(--marketing-text-muted)' }}>
                  Uptime data will be available after health checks have run.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Active Incidents */}
      {activeIncidents.length > 0 && (
        <section className="py-[72px] lg:py-[96px] bg-white">
          <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
            <div className="max-w-[1000px] mx-auto">
              <h2
                className="text-2xl font-semibold mb-8"
                style={{ color: 'var(--marketing-text-primary)' }}
              >
                Active Incidents
              </h2>
              <IncidentTimeline incidents={activeIncidents} showEmpty={false} />
            </div>
          </div>
        </section>
      )}

      {/* Incident History */}
      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: activeIncidents.length > 0 ? 'var(--marketing-bg-light)' : 'white' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="max-w-[1000px] mx-auto">
            <h2
              className="text-2xl font-semibold mb-8"
              style={{ color: 'var(--marketing-text-primary)' }}
            >
              Past Incidents
            </h2>

            {isLoading ? (
              <IncidentTimelineSkeleton count={2} />
            ) : (
              <IncidentTimeline
                incidents={resolvedIncidents}
                emptyMessage="No incidents in the past 30 days."
              />
            )}
          </div>
        </div>
      </section>

      {/* Subscribe */}
      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: activeIncidents.length > 0 ? 'white' : 'var(--marketing-bg-light)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div
            className="max-w-[1000px] mx-auto rounded-[12px] p-8 lg:p-12 text-center"
            style={{
              backgroundColor: 'white',
              border: '1px solid var(--marketing-border)',
            }}
          >
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Stay Updated
            </h2>
            <p
              className="text-[18px] lg:text-[20px] mb-8 max-w-[600px] mx-auto"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Subscribe to status updates and get notified when incidents occur.
            </p>
            <div className="flex justify-center">
              <SubscribeForm />
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
