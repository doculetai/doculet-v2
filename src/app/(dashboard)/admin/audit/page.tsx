'use client'

/**
 * Admin Audit Logs Page
 *
 * Comprehensive audit trail dashboard with:
 * - Filterable audit log list
 * - Severity indicators (info, warning, critical)
 * - Actor and resource details
 * - Date range filtering
 * - Export capabilities
 */

import { useState, useMemo } from 'react'
import { Button, Badge, Input, DataTable, type ColumnDef, type RowAction } from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import type { Intent } from '@/interface/components/ui/types'
import {
  useAuditLogs,
  useAuditStats,
  type AuditLogFilters,
  type AuditLog,
} from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type AuditSeverity = 'info' | 'warning' | 'critical'
type AuditCategory = 'user' | 'document' | 'verification' | 'payment' | 'admin' | 'system'

// ============================================================================
// Mock Data (removed - using API now)
// ============================================================================


// ============================================================================
// Configuration
// ============================================================================

const severityConfig: Record<AuditSeverity, { label: string; variant: Intent }> = {
  info: { label: 'Info', variant: 'info' },
  warning: { label: 'Warning', variant: 'warning' },
  critical: { label: 'Critical', variant: 'danger' },
}

const categoryConfig: Record<AuditCategory, { label: string; variant: Intent }> = {
  user: { label: 'User', variant: 'info' },
  document: { label: 'Document', variant: 'brand' },
  verification: { label: 'Verification', variant: 'success' },
  payment: { label: 'Payment', variant: 'primary' },
  admin: { label: 'Admin', variant: 'warning' },
  system: { label: 'System', variant: 'secondary' },
}

// ============================================================================
// Audit Logs Page
// ============================================================================

export default function AdminAuditPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [severityFilter, setSeverityFilter] = useState<AuditSeverity | 'all'>('all')
  const [categoryFilter, setCategoryFilter] = useState<AuditCategory | 'all'>('all')
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'all'>('all')

  const filters: AuditLogFilters = useMemo(() => ({
    search: searchQuery || undefined,
    severity: severityFilter !== 'all' ? severityFilter : undefined,
    category: categoryFilter !== 'all' ? categoryFilter : undefined,
    dateRange: dateRange !== 'all' ? dateRange : undefined,
    page: 1,
    limit: 50,
  }), [searchQuery, severityFilter, categoryFilter, dateRange])

  const { data: auditData } = useAuditLogs(filters)
  const { data: stats } = useAuditStats()

  const filteredLogs = auditData?.items ?? []

  // Stats
  const auditStats: StatItem[] = useMemo(() => {
    if (!stats) return []

    return [
      {
        label: 'Total Events',
        value: stats.totalEvents.toLocaleString(),
        icon: <ClipboardIcon className="w-5 h-5" />,
        change: { value: 8, type: 'increase', period: 'this week' },
      },
      {
        label: 'Critical Events',
        value: stats.criticalEvents.toString(),
        icon: <AlertIcon className="w-5 h-5" />,
        change: { value: 12, type: 'increase', period: 'this week' },
      },
      {
        label: 'Unique Actors',
        value: stats.uniqueActors.toLocaleString(),
        icon: <UsersIcon className="w-5 h-5" />,
        change: { value: 5, type: 'increase', period: 'this week' },
      },
      {
        label: 'Impersonations',
        value: stats.impersonations.toString(),
        icon: <ShieldIcon className="w-5 h-5" />,
        change: { value: 1, type: 'increase', period: 'this week' },
      },
    ]
  }, [stats])

  // Table columns
  const columns: ColumnDef<AuditLog>[] = [
    {
      id: 'timestamp',
      header: 'Time',
      cell: ({ row }) => {
        const date = new Date(row.occurredAt)
        return (
          <div className="text-body-sm">
            <p className="text-fg font-medium">{formatTime(date)}</p>
            <p className="text-body-xs text-fg-muted">{formatDate(date)}</p>
          </div>
        )
      },
      sortable: true,
    },
    {
      id: 'severity',
      header: 'Severity',
      cell: ({ row }) => (
        <Badge variant={severityConfig[row.severity].variant} size="sm" dot>
          {severityConfig[row.severity].label}
        </Badge>
      ),
      sortable: true,
    },
    {
      id: 'action',
      header: 'Action',
      cell: ({ row }) => (
        <div>
          <p className="text-label-sm text-fg font-medium">{row.actionLabel}</p>
          <Badge variant={categoryConfig[row.category].variant} size="sm" className="mt-1">
            {categoryConfig[row.category].label}
          </Badge>
        </div>
      ),
      sortable: true,
    },
    {
      id: 'actor',
      header: 'Actor',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-brand-primary-subtle flex items-center justify-center">
            <span className="text-body-xs text-brand font-semibold">
              {row.actor.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
            </span>
          </div>
          <div>
            <p className="text-label-sm text-fg">{row.actor.name}</p>
            <p className="text-body-xs text-fg-muted capitalize">{row.actor.role}</p>
            {row.actor.isImpersonated && (
              <Badge variant="warning" size="sm" className="mt-0.5">
                Impersonated
              </Badge>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'resource',
      header: 'Resource',
      cell: ({ row }) => (
        <div className="text-body-sm">
          <p className="text-fg">{row.resourceType}</p>
          {row.resourceName && (
            <p className="text-body-xs text-fg-muted truncate max-w-[150px]">{row.resourceName}</p>
          )}
          <p className="text-body-xs text-fg-muted font-mono">{row.resourceId.slice(0, 8)}...</p>
        </div>
      ),
    },
    {
      id: 'description',
      header: 'Description',
      cell: ({ row }) => (
        <p className="text-body-sm text-fg-muted max-w-[200px] truncate">{row.description}</p>
      ),
    },
    {
      id: 'ip',
      header: 'IP',
      cell: ({ row }) => (
        <span className="text-body-xs text-fg-muted font-mono">
          {row.ipAddress ?? '-'}
        </span>
      ),
    },
  ]

  // Row actions
  const rowActions: RowAction<AuditLog>[] = [
    {
      id: 'view',
      label: 'View Details',
      onClick: (log) => console.warn('View audit log:', log.id),
    },
    {
      id: 'view-actor',
      label: 'View Actor',
      onClick: (log) => console.warn('View actor:', log.actor.id),
    },
    {
      id: 'view-resource',
      label: 'View Resource',
      onClick: (log) => console.warn('View resource:', log.resourceId),
    },
    {
      id: 'export',
      label: 'Export Entry',
      onClick: (log) => console.warn('Export:', log.id),
    },
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">
              Audit <span className="text-brand">Logs</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Complete audit trail of all system activities
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" size="md">
              <DownloadIcon className="w-4 h-4 mr-2" />
              Export
            </Button>
            <Button variant="secondary" size="md" onClick={() => console.warn('Refresh')}>
              <RefreshIcon className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <StatsGrid stats={auditStats} columns={4} />
      </section>

      {/* Filters */}
      <section
        className="bg-surface rounded-xl border border-border-light shadow-card p-4 animate-fade-up"
        style={{ animationDelay: '100ms' }}
      >
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <Input
              placeholder="Search by action, actor, resource, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              startIcon={<SearchIcon className="w-4 h-4" />}
            />
          </div>

          {/* Severity Filter */}
          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Severity:</span>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as AuditSeverity | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All</option>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Category:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as AuditCategory | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All</option>
              <option value="user">User</option>
              <option value="document">Document</option>
              <option value="verification">Verification</option>
              <option value="payment">Payment</option>
              <option value="admin">Admin</option>
              <option value="system">System</option>
            </select>
          </div>

          {/* Date Range Filter */}
          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Period:</span>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as 'today' | 'week' | 'month' | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
            </select>
          </div>
        </div>

        {/* Active filters summary */}
        {(severityFilter !== 'all' || categoryFilter !== 'all' || dateRange !== 'all' || searchQuery) && (
          <div className="mt-4 flex items-center gap-2 flex-wrap">
            <span className="text-body-sm text-fg-muted">Filters:</span>
            {searchQuery && (
              <Badge variant="secondary" size="sm">
                Search: {searchQuery}
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="ml-1 hover:text-error"
                >
                  x
                </button>
              </Badge>
            )}
            {severityFilter !== 'all' && (
              <Badge variant={severityConfig[severityFilter].variant} size="sm">
                {severityConfig[severityFilter].label}
                <button
                  type="button"
                  onClick={() => setSeverityFilter('all')}
                  className="ml-1 hover:text-error"
                >
                  x
                </button>
              </Badge>
            )}
            {categoryFilter !== 'all' && (
              <Badge variant={categoryConfig[categoryFilter].variant} size="sm">
                {categoryConfig[categoryFilter].label}
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className="ml-1 hover:text-error"
                >
                  x
                </button>
              </Badge>
            )}
            {dateRange !== 'all' && (
              <Badge variant="secondary" size="sm">
                {dateRange === 'today' ? 'Today' : dateRange === 'week' ? 'This Week' : 'This Month'}
                <button
                  type="button"
                  onClick={() => setDateRange('all')}
                  className="ml-1 hover:text-error"
                >
                  x
                </button>
              </Badge>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setSeverityFilter('all')
                setCategoryFilter('all')
                setDateRange('all')
              }}
              className="text-label-sm text-brand hover:underline"
            >
              Clear all
            </button>
          </div>
        )}
      </section>

      {/* Quick Filters */}
      <section className="flex items-center gap-2 flex-wrap animate-fade-up" style={{ animationDelay: '125ms' }}>
        <span className="text-label-sm text-fg-muted">Quick filters:</span>
        <Button
          variant={severityFilter === 'critical' ? 'danger' : 'outline'}
          size="sm"
          onClick={() => setSeverityFilter(severityFilter === 'critical' ? 'all' : 'critical')}
        >
          <AlertIcon className="w-3.5 h-3.5 mr-1.5" />
          Critical Only
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCategoryFilter(categoryFilter === 'admin' ? 'all' : 'admin')}
        >
          <ShieldIcon className="w-3.5 h-3.5 mr-1.5" />
          Admin Actions
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCategoryFilter(categoryFilter === 'verification' ? 'all' : 'verification')}
        >
          <VerifyIcon className="w-3.5 h-3.5 mr-1.5" />
          Verifications
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setDateRange(dateRange === 'today' ? 'all' : 'today')}
        >
          <ClockIcon className="w-3.5 h-3.5 mr-1.5" />
          Today
        </Button>
      </section>

      {/* Audit Logs Table */}
      <section className="animate-fade-up" style={{ animationDelay: '150ms' }}>
        <DataTable
          data={filteredLogs}
          columns={columns}
          getRowId={(row) => row.id}
          rowActions={rowActions}
          hoverable
          emptyMessage="No audit logs found matching your criteria"
          emptyIcon={<ClipboardIcon className="w-12 h-12" />}
          onRowClick={(row) => console.warn('View log:', row.id)}
        />

        {/* Results count */}
        {auditData && (
          <div className="mt-4 flex items-center justify-between text-body-sm text-fg-muted">
            <span>Showing {filteredLogs.length} of {auditData.total} audit logs</span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled>
                Previous
              </Button>
              <span className="text-label-sm">Page 1 of 1</span>
              <Button variant="outline" size="sm" disabled>
                Next
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function formatTime(date: Date): string {
  return new Intl.DateTimeFormat('en-NG', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date)
}

// ============================================================================
// Icons
// ============================================================================

function ClipboardIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
    </svg>
  )
}

function AlertIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}

function UsersIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  )
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
  )
}

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}

function VerifyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
    </svg>
  )
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}
