'use client'

/**
 * Admin Status Management Page
 *
 * Admin interface for managing system status:
 * - Create new incidents
 * - Update incident status
 * - Add incident updates
 * - View incident history
 * - Manual service status overrides
 */

import { useState, useEffect, useCallback } from 'react'
import {
  Plus,
  AlertTriangle,
  Search,
  Eye,
  CheckCircle2,
  Clock,
  RefreshCw,
  ChevronDown,
  Send,
  XCircle,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// Types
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

// Status badge configuration
const statusConfig = {
  investigating: { icon: Search, color: 'text-yellow-600', bgColor: 'bg-yellow-50', label: 'Investigating' },
  identified: { icon: AlertTriangle, color: 'text-orange-600', bgColor: 'bg-orange-50', label: 'Identified' },
  monitoring: { icon: Eye, color: 'text-blue-600', bgColor: 'bg-blue-50', label: 'Monitoring' },
  resolved: { icon: CheckCircle2, color: 'text-emerald-600', bgColor: 'bg-emerald-50', label: 'Resolved' },
}

const impactConfig = {
  none: { label: 'No Impact', color: 'text-gray-600', bgColor: 'bg-gray-50' },
  minor: { label: 'Minor', color: 'text-yellow-600', bgColor: 'bg-yellow-50' },
  major: { label: 'Major', color: 'text-orange-600', bgColor: 'bg-orange-50' },
  critical: { label: 'Critical', color: 'text-red-600', bgColor: 'bg-red-50' },
}

const serviceOptions = [
  { value: 'api', label: 'API' },
  { value: 'document_processing', label: 'Document Processing' },
  { value: 'bank_integration', label: 'Bank Integration' },
  { value: 'identity_verification', label: 'Identity Verification' },
  { value: 'payment_processing', label: 'Payment Processing' },
  { value: 'email_service', label: 'Email Service' },
]

function formatDateTime(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function AdminStatusPage() {
  // State
  const [services, setServices] = useState<ServiceStatus[]>([])
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null)
  const [showUpdateModal, setShowUpdateModal] = useState(false)

  // Form states
  const [createForm, setCreateForm] = useState({
    title: '',
    status: 'investigating' as Incident['status'],
    impact: 'minor' as Incident['impact'],
    affectedServices: [] as string[],
  })
  const [updateForm, setUpdateForm] = useState({
    status: '',
    message: '',
    incidentStatus: '' as Incident['status'] | '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch data
  const fetchData = useCallback(async (showRefresh = false) => {
    if (showRefresh) setIsRefreshing(true)
    setError(null)

    try {
      const [statusRes, incidentsRes] = await Promise.all([
        fetch('/api/v2/status'),
        fetch('/api/v2/status/incidents?days=90'),
      ])

      if (!statusRes.ok || !incidentsRes.ok) {
        throw new Error('Failed to fetch data')
      }

      const [status, incidentsData] = await Promise.all([statusRes.json(), incidentsRes.json()])

      setServices(status.services || [])
      setIncidents(incidentsData.incidents || [])
    } catch (err) {
      console.error('Failed to fetch status data:', err)
      setError('Failed to load status data')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Create incident
  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/v2/status/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(createForm),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to create incident')
      }

      setShowCreateModal(false)
      setCreateForm({
        title: '',
        status: 'investigating',
        impact: 'minor',
        affectedServices: [],
      })
      fetchData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create incident')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Update incident status
  const handleQuickStatusUpdate = async (incidentId: string, newStatus: Incident['status']) => {
    try {
      const response = await fetch(`/api/v2/status/incidents/${incidentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })

      if (!response.ok) {
        throw new Error('Failed to update incident')
      }

      fetchData()
    } catch (err) {
      console.error('Failed to update incident:', err)
      setError('Failed to update incident')
    }
  }

  // Add incident update
  const handleAddUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedIncident) return

    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch(`/api/v2/status/incidents/${selectedIncident.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: updateForm.status,
          message: updateForm.message,
          incidentStatus: updateForm.incidentStatus || undefined,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to add update')
      }

      setShowUpdateModal(false)
      setUpdateForm({ status: '', message: '', incidentStatus: '' })
      setSelectedIncident(null)
      fetchData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add update')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Service status badge
  const getServiceStatusBadge = (status: ServiceStatus['status']) => {
    const config = {
      operational: { icon: CheckCircle2, color: 'text-emerald-600', bgColor: 'bg-emerald-50' },
      degraded: { icon: AlertCircle, color: 'text-yellow-600', bgColor: 'bg-yellow-50' },
      down: { icon: XCircle, color: 'text-red-600', bgColor: 'bg-red-50' },
      maintenance: { icon: Clock, color: 'text-blue-600', bgColor: 'bg-blue-50' },
    }
    return config[status]
  }

  // Separate active and resolved incidents
  const activeIncidents = incidents.filter((i) => i.status !== 'resolved')
  const resolvedIncidents = incidents.filter((i) => i.status === 'resolved')

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-gray-200 rounded" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-24 bg-gray-200 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 lg:p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-fg">Status Management</h1>
          <p className="text-fg-muted mt-1">Manage system status and incidents</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchData(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-surface border border-border hover:bg-surface-secondary transition-colors disabled:opacity-60"
          >
            <RefreshCw className={cn('w-4 h-4', isRefreshing && 'animate-spin')} />
            Refresh
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-brand text-white hover:bg-brand-hover transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create Incident
          </button>
        </div>
      </div>

      {/* Error display */}
      {error && (
        <div className="bg-error-bg border border-error/20 rounded-lg p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-error" />
          <p className="text-error text-sm">{error}</p>
          <button onClick={() => setError(null)} className="ml-auto text-error hover:text-error/80">
            <XCircle className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Service Status Grid */}
      <div>
        <h2 className="text-lg font-semibold text-fg mb-4">Current Service Status</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((service) => {
            const badge = getServiceStatusBadge(service.status)
            const Icon = badge.icon
            return (
              <div key={service.name} className="bg-surface border border-border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium text-fg">{service.displayName}</h3>
                  <span className={cn('inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium', badge.bgColor, badge.color)}>
                    <Icon className="w-3 h-3" />
                    {service.status}
                  </span>
                </div>
                <p className="text-sm text-fg-muted">{service.description}</p>
                {service.responseTimeMs && (
                  <p className="text-xs text-fg-muted mt-2">{service.responseTimeMs}ms response time</p>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Active Incidents */}
      <div>
        <h2 className="text-lg font-semibold text-fg mb-4">
          Active Incidents ({activeIncidents.length})
        </h2>
        {activeIncidents.length === 0 ? (
          <div className="bg-surface border border-border rounded-lg p-8 text-center">
            <CheckCircle2 className="w-12 h-12 mx-auto mb-4 text-success" />
            <p className="text-fg font-medium">No active incidents</p>
            <p className="text-fg-muted text-sm mt-1">All systems are operating normally</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activeIncidents.map((incident) => {
              const status = statusConfig[incident.status]
              const impact = impactConfig[incident.impact]
              const StatusIcon = status.icon

              return (
                <div key={incident.id} className="bg-surface border border-border rounded-lg p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-fg">{incident.title}</h3>
                        <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium', status.bgColor, status.color)}>
                          <StatusIcon className="w-3 h-3" />
                          {status.label}
                        </span>
                        <span className={cn('px-2 py-0.5 rounded text-xs font-medium', impact.bgColor, impact.color)}>
                          {impact.label}
                        </span>
                      </div>
                      <p className="text-sm text-fg-muted mb-2">
                        Started {formatDateTime(incident.startedAt)}
                        {incident.affectedServices.length > 0 && (
                          <> - Affected: {incident.affectedServices.join(', ')}</>
                        )}
                      </p>
                      {incident.updates.length > 0 && incident.updates[0] && (
                        <div className="mt-3 pt-3 border-t border-border">
                          <p className="text-xs text-fg-muted mb-1">Latest update:</p>
                          <p className="text-sm text-fg">{incident.updates[0].message}</p>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      {/* Quick status buttons */}
                      <div className="relative group">
                        <button className="inline-flex items-center gap-1 px-3 py-1.5 rounded text-sm font-medium bg-surface-secondary hover:bg-surface-tertiary transition-colors">
                          Update Status
                          <ChevronDown className="w-4 h-4" />
                        </button>
                        <div className="absolute right-0 mt-1 w-40 bg-surface border border-border rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                          {(['investigating', 'identified', 'monitoring', 'resolved'] as const).map((s) => (
                            <button
                              key={s}
                              onClick={() => handleQuickStatusUpdate(incident.id, s)}
                              className={cn(
                                'w-full text-left px-3 py-2 text-sm hover:bg-surface-secondary first:rounded-t-lg last:rounded-b-lg',
                                incident.status === s && 'bg-surface-secondary'
                              )}
                            >
                              {statusConfig[s].label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedIncident(incident)
                          setShowUpdateModal(true)
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded text-sm font-medium bg-brand text-white hover:bg-brand-hover transition-colors"
                      >
                        <Send className="w-3 h-3" />
                        Add Update
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Incident History */}
      <div>
        <h2 className="text-lg font-semibold text-fg mb-4">
          Resolved Incidents ({resolvedIncidents.length})
        </h2>
        {resolvedIncidents.length === 0 ? (
          <div className="bg-surface border border-border rounded-lg p-8 text-center">
            <p className="text-fg-muted">No resolved incidents in the past 90 days</p>
          </div>
        ) : (
          <div className="space-y-3">
            {resolvedIncidents.slice(0, 10).map((incident) => (
              <div key={incident.id} className="bg-surface border border-border rounded-lg p-4 flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-fg">{incident.title}</h3>
                  <p className="text-sm text-fg-muted">
                    {formatDateTime(incident.startedAt)} - {incident.resolvedAt ? formatDateTime(incident.resolvedAt) : 'N/A'}
                  </p>
                </div>
                <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium', statusConfig.resolved.bgColor, statusConfig.resolved.color)}>
                  <CheckCircle2 className="w-3 h-3" />
                  Resolved
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Incident Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-surface rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-border">
              <h2 className="text-lg font-semibold text-fg">Create New Incident</h2>
            </div>
            <form onSubmit={handleCreateIncident} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-fg mb-1">Title</label>
                <input
                  type="text"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                  placeholder="Brief description of the incident"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-fg mb-1">Status</label>
                  <select
                    value={createForm.status}
                    onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as Incident['status'] })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                  >
                    <option value="investigating">Investigating</option>
                    <option value="identified">Identified</option>
                    <option value="monitoring">Monitoring</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-fg mb-1">Impact</label>
                  <select
                    value={createForm.impact}
                    onChange={(e) => setCreateForm({ ...createForm, impact: e.target.value as Incident['impact'] })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                  >
                    <option value="none">No Impact</option>
                    <option value="minor">Minor</option>
                    <option value="major">Major</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-fg mb-1">Affected Services</label>
                <div className="grid grid-cols-2 gap-2">
                  {serviceOptions.map((service) => (
                    <label key={service.value} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={createForm.affectedServices.includes(service.value)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setCreateForm({
                              ...createForm,
                              affectedServices: [...createForm.affectedServices, service.value],
                            })
                          } else {
                            setCreateForm({
                              ...createForm,
                              affectedServices: createForm.affectedServices.filter((s) => s !== service.value),
                            })
                          }
                        }}
                        className="rounded border-border"
                      />
                      {service.label}
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-surface-secondary hover:bg-surface-tertiary transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !createForm.title}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-brand text-white hover:bg-brand-hover transition-colors disabled:opacity-60"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Create Incident
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Update Modal */}
      {showUpdateModal && selectedIncident && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-surface rounded-xl shadow-xl max-w-lg w-full">
            <div className="p-6 border-b border-border">
              <h2 className="text-lg font-semibold text-fg">Add Update</h2>
              <p className="text-sm text-fg-muted mt-1">{selectedIncident.title}</p>
            </div>
            <form onSubmit={handleAddUpdate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-fg mb-1">Update Type</label>
                <input
                  type="text"
                  value={updateForm.status}
                  onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                  placeholder="e.g., Update, Fix deployed, Monitoring"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-fg mb-1">Message</label>
                <textarea
                  value={updateForm.message}
                  onChange={(e) => setUpdateForm({ ...updateForm, message: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
                  rows={3}
                  placeholder="Describe the update..."
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-fg mb-1">
                  Change Incident Status (optional)
                </label>
                <select
                  value={updateForm.incidentStatus}
                  onChange={(e) => setUpdateForm({ ...updateForm, incidentStatus: e.target.value as Incident['status'] | '' })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                >
                  <option value="">Keep current status</option>
                  <option value="investigating">Investigating</option>
                  <option value="identified">Identified</option>
                  <option value="monitoring">Monitoring</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowUpdateModal(false)
                    setSelectedIncident(null)
                    setUpdateForm({ status: '', message: '', incidentStatus: '' })
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-surface-secondary hover:bg-surface-tertiary transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !updateForm.status || !updateForm.message}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-brand text-white hover:bg-brand-hover transition-colors disabled:opacity-60"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Post Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
