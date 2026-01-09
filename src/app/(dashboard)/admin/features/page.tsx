'use client'

/**
 * Feature Flags Management Page
 *
 * Admin dashboard for feature flag management:
 * - List of feature flags with toggle controls
 * - Flag details: name, description, enabled status, rollout percentage
 * - Create new flags
 * - Edit rollout percentage
 * - Environment-specific flags (dev, staging, prod)
 */

import { useState, useMemo } from 'react'
import { Button, Badge, Input, Modal, ModalFooter, useToast } from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import type { Intent } from '@/interface/components/ui/types'
import {
  useFeatureFlags,
  useFeatureFlagStats,
  useCreateFeatureFlag,
  useUpdateFeatureFlag,
  useDeleteFeatureFlag,
  type FeatureFlagFilters,
  type FeatureFlag,
  type CreateFeatureFlagData,
  type UpdateFeatureFlagData,
} from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type Environment = 'development' | 'staging' | 'production'
type FlagStatus = 'enabled' | 'disabled' | 'partial'

// ============================================================================
// Mock Data (removed - using API now)
// ============================================================================
// Mock data removed - using API hooks now
// Commented out to avoid TypeScript errors
/*
const _mockFeatureFlags: Array<{
  id: string
  key: string
  name: string
  description: string
  enabled: boolean
  rolloutPercentage: number
  environment: Environment
  status: FlagStatus
  createdAt: Date
  updatedAt: Date
}> = [
  {
    id: '1',
    key: 'ai_document_verification',
    name: 'AI Document Verification',
    description: 'Enable AI-powered document verification using machine learning models',
    status: 'enabled',
    rolloutPercentage: 100,
    environments: { development: true, staging: true, production: true },
    createdAt: new Date('2024-06-15'),
    updatedAt: new Date('2024-11-20'),
    createdBy: 'admin@doculet.com',
    tags: ['ai', 'verification', 'core'],
  },
  {
    id: '2',
    key: 'sponsor_bulk_disbursements',
    name: 'Sponsor Bulk Disbursements',
    description: 'Allow sponsors to make bulk disbursements to multiple students at once',
    status: 'partial',
    rolloutPercentage: 50,
    environments: { development: true, staging: true, production: false },
    createdAt: new Date('2024-08-10'),
    updatedAt: new Date('2024-12-01'),
    createdBy: 'admin@doculet.com',
    tags: ['sponsor', 'payments'],
  },
  {
    id: '3',
    key: 'university_api_v2',
    name: 'University API v2',
    description: 'New university integration API with enhanced verification endpoints',
    status: 'partial',
    rolloutPercentage: 25,
    environments: { development: true, staging: true, production: false },
    createdAt: new Date('2024-09-05'),
    updatedAt: new Date('2024-11-15'),
    createdBy: 'dev@doculet.com',
    tags: ['api', 'university'],
  },
  {
    id: '4',
    key: 'mobile_app_notifications',
    name: 'Mobile App Notifications',
    description: 'Push notifications for mobile app users',
    status: 'disabled',
    rolloutPercentage: 0,
    environments: { development: true, staging: false, production: false },
    createdAt: new Date('2024-10-01'),
    updatedAt: new Date('2024-10-01'),
    createdBy: 'dev@doculet.com',
    tags: ['mobile', 'notifications'],
  },
  {
    id: '5',
    key: 'advanced_analytics',
    name: 'Advanced Analytics Dashboard',
    description: 'Enhanced analytics with AI insights and predictive metrics',
    status: 'enabled',
    rolloutPercentage: 100,
    environments: { development: true, staging: true, production: true },
    createdAt: new Date('2024-07-20'),
    updatedAt: new Date('2024-12-05'),
    createdBy: 'admin@doculet.com',
    tags: ['analytics', 'ai'],
  },
  {
    id: '6',
    key: 'document_ocr_enhancement',
    name: 'Document OCR Enhancement',
    description: 'Improved OCR accuracy with multi-language support',
    status: 'partial',
    rolloutPercentage: 75,
    environments: { development: true, staging: true, production: true },
    createdAt: new Date('2024-08-25'),
    updatedAt: new Date('2024-11-30'),
    createdBy: 'dev@doculet.com',
    tags: ['ocr', 'documents'],
  },
  {
    id: '7',
    key: 'blockchain_verification',
    name: 'Blockchain Verification',
    description: 'Store document hashes on blockchain for immutable verification',
    status: 'disabled',
    rolloutPercentage: 0,
    environments: { development: true, staging: false, production: false },
    createdAt: new Date('2024-11-01'),
    updatedAt: new Date('2024-11-01'),
    createdBy: 'admin@doculet.com',
    tags: ['blockchain', 'verification', 'experimental'],
  },
  {
    id: '8',
    key: 'biometric_kyc',
    name: 'Biometric KYC Verification',
    description: 'Face recognition and liveness detection for KYC',
    status: 'partial',
    rolloutPercentage: 30,
    environments: { development: true, staging: true, production: false },
    createdAt: new Date('2024-09-15'),
    updatedAt: new Date('2024-12-01'),
    createdBy: 'admin@doculet.com',
    tags: ['kyc', 'biometric', 'security'],
  },
]
*/

// Static feature stats - removed as we use dynamic stats from API

// ============================================================================
// Configuration
// ============================================================================

const statusConfig: Record<FlagStatus, { label: string; variant: Intent }> = {
  enabled: { label: 'Enabled', variant: 'success' },
  disabled: { label: 'Disabled', variant: 'secondary' },
  partial: { label: 'Partial', variant: 'warning' },
}

const environmentConfig: Record<Environment, { label: string; color: string }> = {
  development: { label: 'Dev', color: 'bg-info' },
  staging: { label: 'Staging', color: 'bg-warning' },
  production: { label: 'Prod', color: 'bg-success' },
}

// ============================================================================
// Feature Flags Page
// ============================================================================

export default function AdminFeaturesPage() {
  const { success, error: showError } = useToast()
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<FlagStatus | 'all'>('all')
  const [environmentFilter, setEnvironmentFilter] = useState<Environment | 'all'>('all')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingFlag, setEditingFlag] = useState<any>(null)

  const filters: FeatureFlagFilters = useMemo(() => ({
    search: searchQuery || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    environment: environmentFilter !== 'all' ? environmentFilter : undefined,
    page: 1,
    limit: 50,
  }), [searchQuery, statusFilter, environmentFilter])

  const { data: flagsData } = useFeatureFlags(filters)
  const { data: stats } = useFeatureFlagStats()
  const createFlagMutation = useCreateFeatureFlag()
  const updateFlagMutation = useUpdateFeatureFlag()
  // Kept for future use
  void useDeleteFeatureFlag()

  const flags = useMemo(() => flagsData?.items ?? [], [flagsData?.items])
  const filteredFlags = flags // API handles filtering

  // Stats
  const featureStats: StatItem[] = useMemo(() => {
    if (!stats) return []

    const totalFlags = flags.length
    const enabledCount = flags.filter((f) => f.status === 'enabled').length
    const partialCount = flags.filter((f) => f.status === 'partial').length
    const disabledCount = flags.filter((f) => f.status === 'disabled').length

    return [
      {
        label: 'Total Flags',
        value: totalFlags.toString(),
        icon: <FlagIcon className="w-5 h-5" />,
      },
      {
        label: 'Enabled',
        value: enabledCount.toString(),
        icon: <CheckIcon className="w-5 h-5" />,
        change: { value: 2, type: 'increase', period: 'this month' },
      },
      {
        label: 'Partial Rollout',
        value: partialCount.toString(),
        icon: <PartialIcon className="w-5 h-5" />,
      },
      {
        label: 'Disabled',
        value: disabledCount.toString(),
        icon: <DisabledIcon className="w-5 h-5" />,
      },
    ]
  }, [stats, flags])

  // Toggle flag in environment
  const handleToggleEnvironment = async (flagId: string, env: Environment) => {
    try {
      const flag = flags.find((f) => f.id === flagId)
      if (!flag) return

      const newEnvs = { ...flag.environments, [env]: !flag.environments[env] }
      await updateFlagMutation.mutateAsync({
        id: flagId,
        environments: newEnvs,
      })
      success('Flag updated', `Flag ${flag.name} updated in ${env}`)
    } catch (err) {
      showError('Update failed', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }

  // Update rollout percentage
  const handleUpdateRollout = async (flagId: string, percentage: number) => {
    try {
      await updateFlagMutation.mutateAsync({
        id: flagId,
        rolloutPercentage: percentage,
      })
      success('Rollout updated', `Rollout percentage updated to ${percentage}%`)
    } catch (err) {
      showError('Update failed', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">
              Feature <span className="text-brand">Flags</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Control feature rollouts and environment configurations
            </p>
          </div>

          <Button variant="primary" size="lg" onClick={() => setShowCreateModal(true)}>
            <PlusIcon className="w-4 h-4 mr-2" />
            Create Flag
          </Button>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <StatsGrid stats={featureStats} columns={4} />
      </section>

      {/* Filters */}
      <section
        className="bg-surface rounded-xl border border-border-light shadow-card p-4 animate-fade-up"
        style={{ animationDelay: '100ms' }}
      >
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <Input
              placeholder="Search flags by name, key, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              startIcon={<SearchIcon className="w-4 h-4" />}
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as FlagStatus | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Status</option>
              <option value="enabled">Enabled</option>
              <option value="partial">Partial</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Environment:</span>
            <select
              value={environmentFilter}
              onChange={(e) => setEnvironmentFilter(e.target.value as Environment | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Environments</option>
              <option value="development">Development</option>
              <option value="staging">Staging</option>
              <option value="production">Production</option>
            </select>
          </div>
        </div>
      </section>

      {/* Feature Flags List */}
      <section className="space-y-4 animate-fade-up" style={{ animationDelay: '150ms' }}>
        {filteredFlags.length > 0 ? (
          filteredFlags.map((flag, index) => (
            <FeatureFlagCard
              key={flag.id}
              flag={flag}
              onToggleEnvironment={handleToggleEnvironment}
              onUpdateRollout={handleUpdateRollout}
              onEdit={() => setEditingFlag(flag)}
              style={{ animationDelay: `${(index + 4) * 50}ms` }}
            />
          ))
        ) : (
          <div className="bg-surface rounded-xl border border-border-light p-12 text-center">
            <FlagIcon className="w-12 h-12 text-fg-muted mx-auto mb-4" />
            <h3 className="text-heading-md text-fg mb-2">No feature flags found</h3>
            <p className="text-body-md text-fg-muted mb-6">
              Try adjusting your filters or create a new flag
            </p>
            <Button variant="primary" onClick={() => setShowCreateModal(true)}>
              <PlusIcon className="w-4 h-4 mr-2" />
              Create Flag
            </Button>
          </div>
        )}

        {filteredFlags.length > 0 && (
          <div className="text-body-sm text-fg-muted">
            Showing {filteredFlags.length} of {flags.length} flags
          </div>
        )}
      </section>

      {/* Create Modal */}
      <CreateFlagModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={async (data) => {
          try {
            await createFlagMutation.mutateAsync(data)
            setShowCreateModal(false)
            success('Flag created', 'Feature flag created successfully')
            // Data will be refetched automatically via React Query
          } catch (err) {
            showError('Creation failed', err instanceof Error ? err.message : 'An unexpected error occurred')
          }
        }}
      />

      {/* Edit Modal */}
      {editingFlag && (
        <EditFlagModal
          flag={editingFlag}
          isOpen={!!editingFlag}
          onClose={() => setEditingFlag(null)}
          onSubmit={async (data) => {
            try {
              await updateFlagMutation.mutateAsync(data)
              setEditingFlag(null)
              success('Flag updated', 'Feature flag updated successfully')
              // Data will be refetched automatically via React Query
            } catch (err) {
              showError('Update failed', err instanceof Error ? err.message : 'An unexpected error occurred')
            }
          }}
        />
      )}
    </div>
  )
}

// ============================================================================
// Feature Flag Card
// ============================================================================

interface FeatureFlagCardProps {
  flag: FeatureFlag
  onToggleEnvironment: (flagId: string, env: Environment) => void
  onUpdateRollout: (flagId: string, percentage: number) => void
  onEdit: () => void
  style?: React.CSSProperties
}

function FeatureFlagCard({
  flag,
  onToggleEnvironment,
  onUpdateRollout,
  onEdit,
  style,
}: FeatureFlagCardProps) {
  const [localRollout, setLocalRollout] = useState(flag.rolloutPercentage)

  return (
    <div
      className="bg-surface rounded-xl border border-border-light shadow-card p-5 animate-fade-up"
      style={style}
    >
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        {/* Info */}
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap mb-2">
            <h3 className="text-label-md text-fg font-medium">{flag.name}</h3>
            {(() => {
              const config = statusConfig[flag.status as FlagStatus] ?? statusConfig.disabled
              return (
                <Badge variant={config.variant} size="sm" dot>
                  {config.label}
                </Badge>
              )
            })()}
            {flag.tags.map((tag: string) => (
              <Badge key={tag} variant="secondary" size="sm">
                {tag}
              </Badge>
            ))}
          </div>

          <p className="text-body-sm text-fg-muted mb-2">{flag.description}</p>

          <code className="text-body-xs text-brand bg-brand-primary-subtle px-2 py-1 rounded">
            {flag.key}
          </code>

          <div className="mt-3 text-body-xs text-fg-muted">
            Created by {flag.createdBy} on {formatDate(new Date(flag.createdAt))} / Updated{' '}
            {formatRelativeTime(new Date(flag.updatedAt))}
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col gap-4 lg:items-end">
          {/* Environment Toggles */}
          <div className="flex items-center gap-3">
            {(Object.keys(flag.environments) as Environment[]).map((env) => (
              <button
                key={env}
                type="button"
                onClick={() => onToggleEnvironment(flag.id, env)}
                className={`
                  px-3 py-1.5 rounded-md text-label-xs font-medium transition-all
                  ${
                    flag.environments[env]
                      ? `${environmentConfig[env].color} text-white`
                      : 'bg-surface-tertiary text-fg-muted hover:bg-surface-hover'
                  }
                `}
              >
                {environmentConfig[env].label}
              </button>
            ))}
          </div>

          {/* Rollout Slider */}
          <div className="flex items-center gap-3 w-full lg:w-64">
            <span className="text-body-xs text-fg-muted whitespace-nowrap">Rollout:</span>
            <input
              type="range"
              min="0"
              max="100"
              value={localRollout}
              onChange={(e) => setLocalRollout(Number(e.target.value))}
              onMouseUp={() => onUpdateRollout(flag.id, localRollout)}
              onTouchEnd={() => onUpdateRollout(flag.id, localRollout)}
              className="flex-1 h-2 bg-surface-tertiary rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-brand [&::-webkit-slider-thumb]:rounded-full"
            />
            <span className="text-label-sm text-fg font-medium w-12 text-right">
              {localRollout}%
            </span>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={onEdit}>
              <EditIcon className="w-4 h-4 mr-1" />
              Edit
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Create Flag Modal
// ============================================================================

interface CreateFlagModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: CreateFeatureFlagData) => void
}

function CreateFlagModal({ isOpen, onClose, onSubmit }: CreateFlagModalProps) {
  const [formData, setFormData] = useState({
    key: '',
    name: '',
    description: '',
    tags: '',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: CreateFeatureFlagData = {
      key: formData.key,
      name: formData.name,
      description: formData.description,
      tags: formData.tags.split(',').map((t) => t.trim()).filter(Boolean),
    }
    onSubmit(data)
    setFormData({ key: '', name: '', description: '', tags: '' })
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create Feature Flag" size="md">
      <form onSubmit={handleSubmit}>
        <div className="space-y-4">
          <div>
            <label className="block text-label-sm text-fg mb-1">Flag Key</label>
            <Input
              placeholder="e.g., my_new_feature"
              value={formData.key}
              onChange={(e) => setFormData((prev) => ({ ...prev, key: e.target.value }))}
              required
            />
            <p className="text-body-xs text-fg-muted mt-1">
              Use snake_case for the flag key
            </p>
          </div>

          <div>
            <label className="block text-label-sm text-fg mb-1">Display Name</label>
            <Input
              placeholder="e.g., My New Feature"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              required
            />
          </div>

          <div>
            <label className="block text-label-sm text-fg mb-1">Description</label>
            <textarea
              placeholder="Describe what this feature flag controls..."
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, description: e.target.value }))
              }
              className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
              rows={3}
              required
            />
          </div>

          <div>
            <label className="block text-label-sm text-fg mb-1">Tags</label>
            <Input
              placeholder="e.g., api, experimental, beta"
              value={formData.tags}
              onChange={(e) => setFormData((prev) => ({ ...prev, tags: e.target.value }))}
            />
            <p className="text-body-xs text-fg-muted mt-1">
              Comma-separated list of tags
            </p>
          </div>
        </div>

        <ModalFooter>
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Create Flag
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  )
}

// ============================================================================
// Edit Flag Modal
// ============================================================================

interface EditFlagModalProps {
  flag: FeatureFlag
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: UpdateFeatureFlagData) => void
}

function EditFlagModal({ flag, isOpen, onClose, onSubmit }: EditFlagModalProps) {
  const [formData, setFormData] = useState({
    name: flag.name,
    description: flag.description,
    tags: flag.tags.join(', '),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: UpdateFeatureFlagData = {
      id: flag.id,
      name: formData.name,
      description: formData.description,
      tags: formData.tags.split(',').map((t) => t.trim()).filter(Boolean),
    }
    onSubmit(data)
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Feature Flag" size="md">
      <form onSubmit={handleSubmit}>
        <div className="space-y-4">
          <div>
            <label className="block text-label-sm text-fg mb-1">Flag Key</label>
            <Input value={flag.key} disabled />
            <p className="text-body-xs text-fg-muted mt-1">
              Flag key cannot be changed after creation
            </p>
          </div>

          <div>
            <label className="block text-label-sm text-fg mb-1">Display Name</label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              required
            />
          </div>

          <div>
            <label className="block text-label-sm text-fg mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, description: e.target.value }))
              }
              className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
              rows={3}
              required
            />
          </div>

          <div>
            <label className="block text-label-sm text-fg mb-1">Tags</label>
            <Input
              value={formData.tags}
              onChange={(e) => setFormData((prev) => ({ ...prev, tags: e.target.value }))}
            />
          </div>
        </div>

        <ModalFooter>
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Save Changes
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  )
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d)
}

function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return formatDate(d)
}

// ============================================================================
// Icons
// ============================================================================

function FlagIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function PartialIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 9.563C9 9.252 9.252 9 9.563 9h4.874c.311 0 .563.252.563.563v4.874c0 .311-.252.563-.563.563H9.564A.562.562 0 019 14.437V9.564z" />
    </svg>
  )
}

function DisabledIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
    </svg>
  )
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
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

function EditIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
    </svg>
  )
}
