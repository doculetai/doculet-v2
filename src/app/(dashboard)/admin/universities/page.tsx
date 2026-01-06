'use client'

/**
 * Admin Universities Page
 *
 * University management and monitoring for administrators.
 */

import { useState } from 'react'
import Link from 'next/link'
import { Button, Card, CardHeader, CardContent, Badge, Input } from '@/interface/components/ui'
import {
  useInstitutions,
  type InstitutionStatus,
} from '@/lib/react-query/hooks'
import {
  Building2,
  GraduationCap,
  CheckCircle2,
  Clock,
  Ban,
  Search,
  Filter,
  Plus,
  ArrowRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

const statusConfig: Record<InstitutionStatus, { icon: typeof CheckCircle2; label: string; variant: 'success' | 'warning' | 'secondary' | 'danger' }> = {
  active: { icon: CheckCircle2, label: 'Active', variant: 'success' },
  pending: { icon: Clock, label: 'Pending', variant: 'warning' },
  suspended: { icon: Ban, label: 'Suspended', variant: 'danger' },
  rejected: { icon: Ban, label: 'Rejected', variant: 'secondary' },
}

// ============================================================================
// Main Component
// ============================================================================

export default function AdminUniversitiesPage() {
  const [filter, setFilter] = useState<InstitutionStatus | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Fetch institutions
  const { data: institutionsData, isLoading, error } = useInstitutions({ page: 1, limit: 50 })
  const institutions = institutionsData?.items ?? []

  // Filter institutions
  const filteredInstitutions = institutions.filter((inst) => {
    if (filter !== 'all' && inst.status !== filter) return false
    if (searchQuery && !inst.name.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false
    }
    return true
  })

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-48 bg-surface-tertiary rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Universities</h1>
          <p className="text-body-md text-fg-muted">Manage university accounts and verifications</p>
        </div>
        <Card className="border-status-error">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-status-error">
              <Building2 className="w-5 h-5" />
              <p className="text-body-sm">{error.message || 'Failed to load universities'}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const filterOptions: { value: InstitutionStatus | 'all'; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: institutions.length },
    {
      value: 'active',
      label: 'Active',
      count: institutions.filter((i) => i.status === 'active').length,
    },
    {
      value: 'pending',
      label: 'Pending',
      count: institutions.filter((i) => i.status === 'pending').length,
    },
    {
      value: 'suspended',
      label: 'Suspended',
      count: institutions.filter((i) => i.status === 'suspended').length,
    },
    {
      value: 'rejected',
      label: 'Rejected',
      count: institutions.filter((i) => i.status === 'rejected').length,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Universities</h1>
          <p className="text-body-md text-fg-muted">Manage university accounts and verifications</p>
        </div>
        <Button className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Add University
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <Building2 className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Total Universities</p>
                <p className="text-heading-md font-semibold text-fg">{institutions.length}</p>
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
                <p className="text-body-xs text-fg-muted">Active</p>
                <p className="text-heading-md font-semibold text-fg">
                  {institutions.filter((i) => i.status === 'active').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-warning-subtle flex items-center justify-center">
                <Clock className="w-5 h-5 text-status-warning" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Pending</p>
                <p className="text-heading-md font-semibold text-fg">
                  {institutions.filter((i) => i.status === 'pending').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Total Students</p>
                <p className="text-heading-md font-semibold text-fg">
                  {institutions.reduce((sum, i) => sum + i.studentCount, 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted" />
              <Input
                type="text"
                placeholder="Search universities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Filter className="w-4 h-4 text-fg-muted" />
              {filterOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setFilter(option.value)}
                  className={cn(
                    'px-4 py-2 rounded-lg text-body-sm font-medium transition-colors',
                    filter === option.value
                      ? 'bg-brand text-white'
                      : 'bg-surface-tertiary text-fg hover:bg-surface-hover'
                  )}
                >
                  {option.label}
                  <Badge variant="secondary" className="ml-2">
                    {option.count}
                  </Badge>
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Universities List */}
      {filteredInstitutions.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <Building2 className="w-12 h-12 text-fg-muted mx-auto mb-4" />
              <h3 className="text-heading-md font-semibold text-fg mb-2">No universities found</h3>
              <p className="text-body-sm text-fg-muted">
                {searchQuery
                  ? 'Try adjusting your search or filters'
                  : 'No universities registered yet'}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredInstitutions.map((institution) => {
            const config = statusConfig[institution.status]
            const StatusIcon = config.icon
            return (
              <Card key={institution.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-brand" />
                      </div>
                      <div>
                        <h3 className="font-medium text-fg">{institution.name}</h3>
                        {institution.shortName && (
                          <p className="text-body-sm text-fg-muted">{institution.shortName}</p>
                        )}
                      </div>
                    </div>
                    <Badge variant={config.variant} className="flex items-center gap-1">
                      <StatusIcon className="w-3 h-3" />
                      {config.label}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-body-xs text-fg-muted">Students</span>
                        <p className="text-body-sm font-medium text-fg">{institution.studentCount}</p>
                      </div>
                      <div>
                        <span className="text-body-xs text-fg-muted">Verifications</span>
                        <p className="text-body-sm font-medium text-fg">
                          {institution.verificationCount}
                        </p>
                      </div>
                    </div>
                    {(institution.city || institution.state) && (
                      <div>
                        <span className="text-body-xs text-fg-muted">Location</span>
                        <p className="text-body-sm font-medium text-fg">
                          {[institution.city, institution.state, institution.country]
                            .filter(Boolean)
                            .join(', ')}
                        </p>
                      </div>
                    )}
                    <Link href={`/admin/institutions/${institution.id}`}>
                      <Button variant="outline" size="sm" className="w-full flex items-center justify-center gap-2">
                        View Details
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

