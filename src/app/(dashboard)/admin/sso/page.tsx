'use client'

/**
 * SSO Configuration Page
 *
 * Single Sign-On administration dashboard:
 * - SAML/OAuth provider configuration
 * - Identity provider list
 * - Add/edit/remove providers
 * - Test connection
 * - User mapping rules
 */

import { useState, useMemo } from 'react'
import { Button, Badge, Input, Modal, ModalFooter, useToast } from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import type { Intent } from '@/interface/components/ui/types'
import {
  useSSOProviders,
  useSSOProviderStats,
  useCreateSSOProvider,
  useUpdateSSOProvider,
  useDeleteSSOProvider,
  useTestSSOConnection,
  type SSOProviderFilters,
} from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type ProviderType = 'saml' | 'oauth2' | 'oidc'
type ProviderStatus = 'active' | 'inactive' | 'pending' | 'error'

interface AttributeMapping {
  sourceAttribute: string
  targetAttribute: string
  required: boolean
}

interface SSOProvider {
  id: string
  name: string
  type: ProviderType
  status: ProviderStatus
  domain: string
  entityId?: string
  metadataUrl?: string
  clientId?: string
  issuer?: string
  loginUrl?: string
  logoutUrl?: string
  certificate?: string
  usersCount: number
  lastSync: Date | null
  createdAt: Date
  updatedAt: Date
  attributeMappings: AttributeMapping[]
  autoProvision: boolean
  defaultRole: string
}

// ============================================================================
// Configuration
// ============================================================================

const statusConfig: Record<ProviderStatus, { label: string; variant: Intent }> = {
  active: { label: 'Active', variant: 'success' },
  inactive: { label: 'Inactive', variant: 'secondary' },
  pending: { label: 'Pending Setup', variant: 'warning' },
  error: { label: 'Error', variant: 'danger' },
}

const typeConfig: Record<ProviderType, { label: string; variant: Intent }> = {
  saml: { label: 'SAML 2.0', variant: 'info' },
  oauth2: { label: 'OAuth 2.0', variant: 'brand' },
  oidc: { label: 'OpenID Connect', variant: 'primary' },
}

// ============================================================================
// SSO Page
// ============================================================================

export default function AdminSSOPage() {
  const { success, error: showError } = useToast()
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<ProviderType | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState<ProviderStatus | 'all'>('all')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingProvider, setEditingProvider] = useState<any>(null)
  const [testingProvider, setTestingProvider] = useState<string | null>(null)
  const [viewMappings, setViewMappings] = useState<any>(null)

  const filters: SSOProviderFilters = useMemo(() => ({
    search: searchQuery || undefined,
    type: typeFilter !== 'all' ? typeFilter : undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    page: 1,
    limit: 50,
  }), [searchQuery, typeFilter, statusFilter])

  const { data: providersData, refetch: refetchProviders } = useSSOProviders(filters)
  const { data: stats } = useSSOProviderStats()
  const testConnectionMutation = useTestSSOConnection()
  const createProviderMutation = useCreateSSOProvider()
  const updateProviderMutation = useUpdateSSOProvider()
  const deleteProviderMutation = useDeleteSSOProvider()

  const providers = providersData?.items ?? []
  const filteredProviders = providers // API handles filtering

  // Helper to map API provider to local SSOProvider type
  const mapToLocalProvider = (apiProvider: (typeof providers)[number]): SSOProvider => ({
    id: apiProvider.id,
    name: apiProvider.name,
    type: apiProvider.type as ProviderType,
    status: apiProvider.status as ProviderStatus,
    domain: apiProvider.domain,
    entityId: apiProvider.entityId,
    metadataUrl: apiProvider.metadataUrl,
    clientId: apiProvider.clientId,
    issuer: apiProvider.issuer,
    loginUrl: apiProvider.loginUrl,
    logoutUrl: apiProvider.logoutUrl,
    usersCount: apiProvider.usersCount,
    lastSync: apiProvider.lastSync ? new Date(apiProvider.lastSync) : null,
    createdAt: new Date(apiProvider.createdAt),
    updatedAt: new Date(apiProvider.updatedAt),
    attributeMappings: apiProvider.attributeMappings ?? [],
    autoProvision: apiProvider.autoProvision,
    defaultRole: apiProvider.defaultRole,
  })

  // Stats
  const ssoStats: StatItem[] = useMemo(() => {
    if (!stats) return []

    return [
      {
        label: 'Total Providers',
        value: stats.totalProviders.toString(),
        icon: <ProvidersIcon className="w-5 h-5" />,
      },
      {
        label: 'Active Providers',
        value: stats.activeProviders.toString(),
        icon: <ActiveIcon className="w-5 h-5" />,
        change: { value: 1, type: 'increase', period: 'this month' },
      },
      {
        label: 'SSO Users',
        value: stats.totalSSOUsers.toLocaleString(),
        icon: <UsersIcon className="w-5 h-5" />,
        change: { value: 8, type: 'increase', period: 'this month' },
      },
      {
        label: 'Authentications Today',
        value: stats.authenticationsToday.toLocaleString(),
        icon: <AuthIcon className="w-5 h-5" />,
        change: { value: 12, type: 'increase', period: 'vs yesterday' },
      },
    ]
  }, [stats])

  // Test connection
  const handleTestConnection = async (providerId: string) => {
    setTestingProvider(providerId)
    try {
      await testConnectionMutation.mutateAsync(providerId)
      success('Connection test', 'Connection test successful')
    } catch (err) {
      showError('Connection test failed', err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setTestingProvider(null)
    }
  }

  // Delete provider
  const handleDeleteProvider = async (providerId: string) => {
    if (confirm('Are you sure you want to delete this SSO provider? This action cannot be undone.')) {
      try {
        await deleteProviderMutation.mutateAsync(providerId)
        success('Provider deleted', 'SSO provider has been deleted')
        void refetchProviders()
      } catch (err) {
        showError('Delete failed', err instanceof Error ? err.message : 'An unexpected error occurred')
      }
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">
              SSO <span className="text-brand">Configuration</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Manage Single Sign-On providers and identity federation
            </p>
          </div>

          <Button variant="primary" size="lg" onClick={() => setShowCreateModal(true)}>
            <PlusIcon className="w-4 h-4 mr-2" />
            Add Provider
          </Button>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <StatsGrid stats={ssoStats} columns={4} />
      </section>

      {/* Filters */}
      <section
        className="bg-surface rounded-xl border border-border-light shadow-card p-4 animate-fade-up"
        style={{ animationDelay: '100ms' }}
      >
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <Input
              placeholder="Search providers by name or domain..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              startIcon={<SearchIcon className="w-4 h-4" />}
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Type:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as ProviderType | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Types</option>
              <option value="saml">SAML 2.0</option>
              <option value="oauth2">OAuth 2.0</option>
              <option value="oidc">OpenID Connect</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ProviderStatus | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="pending">Pending</option>
              <option value="error">Error</option>
            </select>
          </div>
        </div>
      </section>

      {/* Providers List */}
      <section className="space-y-4 animate-fade-up" style={{ animationDelay: '150ms' }}>
        {filteredProviders.length > 0 ? (
          filteredProviders.map((provider, index) => {
            // Map API provider to local SSOProvider type for ProviderCard
            const localProvider = mapToLocalProvider(provider)
            return (
              <ProviderCard
                key={provider.id}
                provider={localProvider}
                isTesting={testingProvider === provider.id}
                onTestConnection={() => handleTestConnection(provider.id)}
                onEdit={() => setEditingProvider(localProvider)}
                onDelete={() => handleDeleteProvider(provider.id)}
                onViewMappings={() => setViewMappings(localProvider)}
                style={{ animationDelay: `${(index + 4) * 50}ms` }}
              />
            )
          })
        ) : (
          <div className="bg-surface rounded-xl border border-border-light p-12 text-center">
            <ProvidersIcon className="w-12 h-12 text-fg-muted mx-auto mb-4" />
            <h3 className="text-heading-md text-fg mb-2">No SSO providers found</h3>
            <p className="text-body-md text-fg-muted mb-6">
              Add your first identity provider to enable Single Sign-On
            </p>
            <Button variant="primary" onClick={() => setShowCreateModal(true)}>
              <PlusIcon className="w-4 h-4 mr-2" />
              Add Provider
            </Button>
          </div>
        )}

        {filteredProviders.length > 0 && (
          <div className="text-body-sm text-fg-muted">
            Showing {filteredProviders.length} of {providers.length} providers
          </div>
        )}
      </section>

      {/* Create Modal */}
      <CreateProviderModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={async (newProvider: SSOProvider) => {
          try {
            await createProviderMutation.mutateAsync({
              name: newProvider.name,
              type: newProvider.type,
              domain: newProvider.domain,
              entityId: newProvider.entityId,
              metadataUrl: newProvider.metadataUrl,
              clientId: newProvider.clientId,
              issuer: newProvider.issuer,
              autoProvision: newProvider.autoProvision,
              defaultRole: newProvider.defaultRole,
            })
            void refetchProviders()
            setShowCreateModal(false)
            success('Provider created', 'SSO provider has been created')
          } catch (err) {
            showError('Create failed', err instanceof Error ? err.message : 'An unexpected error occurred')
          }
        }}
      />

      {/* Edit Modal */}
      {editingProvider && (
        <EditProviderModal
          provider={editingProvider}
          isOpen={!!editingProvider}
          onClose={() => setEditingProvider(null)}
          onSubmit={async (updated: SSOProvider) => {
            try {
              await updateProviderMutation.mutateAsync({
                id: updated.id,
                name: updated.name,
                domain: updated.domain,
                autoProvision: updated.autoProvision,
                defaultRole: updated.defaultRole,
              })
              void refetchProviders()
              setEditingProvider(null)
              success('Provider updated', 'SSO provider has been updated')
            } catch (err) {
              showError('Update failed', err instanceof Error ? err.message : 'An unexpected error occurred')
            }
          }}
        />
      )}

      {/* Mappings Modal */}
      {viewMappings && (
        <MappingsModal
          provider={viewMappings}
          isOpen={!!viewMappings}
          onClose={() => setViewMappings(null)}
          onSave={async (mappings: AttributeMapping[]) => {
            try {
              await updateProviderMutation.mutateAsync({
                id: viewMappings.id,
                attributeMappings: mappings,
              })
              void refetchProviders()
              setViewMappings(null)
              success('Mappings saved', 'Attribute mappings have been updated')
            } catch (err) {
              showError('Save failed', err instanceof Error ? err.message : 'An unexpected error occurred')
            }
          }}
        />
      )}
    </div>
  )
}

// ============================================================================
// Provider Card
// ============================================================================

interface ProviderCardProps {
  provider: SSOProvider
  isTesting: boolean
  onTestConnection: () => void
  onEdit: () => void
  onDelete: () => void
  onViewMappings: () => void
  style?: React.CSSProperties
}

function ProviderCard({
  provider,
  isTesting,
  onTestConnection,
  onEdit,
  onDelete,
  onViewMappings,
  style,
}: ProviderCardProps) {
  return (
    <div
      className={`
        bg-surface rounded-xl border shadow-card p-5 animate-fade-up
        ${provider.status === 'error' ? 'border-error/30' : 'border-border-light'}
      `}
      style={style}
    >
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        {/* Info */}
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap mb-2">
            <h3 className="text-label-md text-fg font-medium">{provider.name}</h3>
            <Badge variant={statusConfig[provider.status].variant} size="sm" dot>
              {statusConfig[provider.status].label}
            </Badge>
            <Badge variant={typeConfig[provider.type].variant} size="sm">
              {typeConfig[provider.type].label}
            </Badge>
          </div>

          <p className="text-body-sm text-fg-muted mb-2">
            Domain: <span className="text-fg font-medium">{provider.domain}</span>
          </p>

          <div className="flex items-center gap-4 text-body-xs text-fg-muted mb-3">
            <span>{provider.usersCount.toLocaleString()} users</span>
            {provider.lastSync && (
              <span>Last sync: {formatRelativeTime(provider.lastSync)}</span>
            )}
            <span>Auto-provision: {provider.autoProvision ? 'Yes' : 'No'}</span>
          </div>

          {/* Provider Details */}
          <div className="bg-surface-tertiary rounded-lg p-3 text-body-xs">
            {provider.type === 'saml' && provider.entityId && (
              <p className="truncate">
                <span className="text-fg-muted">Entity ID:</span>{' '}
                <code className="text-fg">{provider.entityId}</code>
              </p>
            )}
            {(provider.type === 'oauth2' || provider.type === 'oidc') && provider.issuer && (
              <p className="truncate">
                <span className="text-fg-muted">Issuer:</span>{' '}
                <code className="text-fg">{provider.issuer}</code>
              </p>
            )}
            {provider.clientId && (
              <p className="truncate">
                <span className="text-fg-muted">Client ID:</span>{' '}
                <code className="text-fg">{provider.clientId}</code>
              </p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 lg:items-end">
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={onTestConnection}
              loading={isTesting}
              loadingText="Testing..."
            >
              <TestIcon className="w-4 h-4 mr-1" />
              Test
            </Button>
            <Button variant="secondary" size="sm" onClick={onViewMappings}>
              <MappingIcon className="w-4 h-4 mr-1" />
              Mappings
            </Button>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={onEdit}>
              <EditIcon className="w-4 h-4 mr-1" />
              Edit
            </Button>
            <Button variant="danger" size="sm" onClick={onDelete}>
              <DeleteIcon className="w-4 h-4 mr-1" />
              Delete
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Create Provider Modal
// ============================================================================

interface CreateProviderModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (provider: SSOProvider) => void
}

function CreateProviderModal({ isOpen, onClose, onSubmit }: CreateProviderModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    type: 'saml' as ProviderType,
    domain: '',
    entityId: '',
    metadataUrl: '',
    clientId: '',
    clientSecret: '',
    issuer: '',
    autoProvision: true,
    defaultRole: 'student',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newProvider: SSOProvider = {
      id: Math.random().toString(36).substring(7),
      name: formData.name,
      type: formData.type,
      status: 'pending',
      domain: formData.domain,
      entityId: formData.entityId || undefined,
      metadataUrl: formData.metadataUrl || undefined,
      clientId: formData.clientId || undefined,
      issuer: formData.issuer || undefined,
      usersCount: 0,
      lastSync: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      attributeMappings: [
        { sourceAttribute: 'email', targetAttribute: 'email', required: true },
        { sourceAttribute: 'name', targetAttribute: 'name', required: true },
      ],
      autoProvision: formData.autoProvision,
      defaultRole: formData.defaultRole,
    }
    onSubmit(newProvider)
    setFormData({
      name: '',
      type: 'saml',
      domain: '',
      entityId: '',
      metadataUrl: '',
      clientId: '',
      clientSecret: '',
      issuer: '',
      autoProvision: true,
      defaultRole: 'student',
    })
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add SSO Provider" size="lg">
      <form onSubmit={handleSubmit}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-label-sm text-fg mb-1">Provider Name</label>
              <Input
                placeholder="e.g., University SSO"
                value={formData.name}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-label-sm text-fg mb-1">Provider Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData((prev) => ({ ...prev, type: e.target.value as ProviderType }))}
                className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
              >
                <option value="saml">SAML 2.0</option>
                <option value="oauth2">OAuth 2.0</option>
                <option value="oidc">OpenID Connect</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-label-sm text-fg mb-1">Domain</label>
            <Input
              placeholder="e.g., university.edu.ng"
              value={formData.domain}
              onChange={(e) => setFormData((prev) => ({ ...prev, domain: e.target.value }))}
              required
            />
            <p className="text-body-xs text-fg-muted mt-1">
              Users with this email domain will be redirected to this provider
            </p>
          </div>

          {formData.type === 'saml' && (
            <>
              <div>
                <label className="block text-label-sm text-fg mb-1">Entity ID</label>
                <Input
                  placeholder="https://sso.example.com/saml/metadata"
                  value={formData.entityId}
                  onChange={(e) => setFormData((prev) => ({ ...prev, entityId: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-label-sm text-fg mb-1">Metadata URL</label>
                <Input
                  placeholder="https://sso.example.com/saml/metadata"
                  value={formData.metadataUrl}
                  onChange={(e) => setFormData((prev) => ({ ...prev, metadataUrl: e.target.value }))}
                />
              </div>
            </>
          )}

          {(formData.type === 'oauth2' || formData.type === 'oidc') && (
            <>
              <div>
                <label className="block text-label-sm text-fg mb-1">Client ID</label>
                <Input
                  placeholder="Your OAuth client ID"
                  value={formData.clientId}
                  onChange={(e) => setFormData((prev) => ({ ...prev, clientId: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-label-sm text-fg mb-1">Client Secret</label>
                <Input
                  type="password"
                  placeholder="Your OAuth client secret"
                  value={formData.clientSecret}
                  onChange={(e) => setFormData((prev) => ({ ...prev, clientSecret: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-label-sm text-fg mb-1">Issuer URL</label>
                <Input
                  placeholder="https://accounts.google.com"
                  value={formData.issuer}
                  onChange={(e) => setFormData((prev) => ({ ...prev, issuer: e.target.value }))}
                />
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-label-sm text-fg mb-1">Default Role</label>
              <select
                value={formData.defaultRole}
                onChange={(e) => setFormData((prev) => ({ ...prev, defaultRole: e.target.value }))}
                className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
              >
                <option value="student">Student</option>
                <option value="sponsor">Sponsor</option>
                <option value="university">University</option>
              </select>
            </div>
            <div className="flex items-center pt-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.autoProvision}
                  onChange={(e) => setFormData((prev) => ({ ...prev, autoProvision: e.target.checked }))}
                  className="w-4 h-4 rounded border-border text-brand focus:ring-brand"
                />
                <span className="text-label-sm text-fg">Auto-provision users</span>
              </label>
            </div>
          </div>
        </div>

        <ModalFooter>
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Add Provider
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  )
}

// ============================================================================
// Edit Provider Modal
// ============================================================================

interface EditProviderModalProps {
  provider: SSOProvider
  isOpen: boolean
  onClose: () => void
  onSubmit: (provider: SSOProvider) => void
}

function EditProviderModal({ provider, isOpen, onClose, onSubmit }: EditProviderModalProps) {
  const [formData, setFormData] = useState({
    name: provider.name,
    domain: provider.domain,
    autoProvision: provider.autoProvision,
    defaultRole: provider.defaultRole,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      ...provider,
      name: formData.name,
      domain: formData.domain,
      autoProvision: formData.autoProvision,
      defaultRole: formData.defaultRole,
      updatedAt: new Date(),
    })
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit SSO Provider" size="md">
      <form onSubmit={handleSubmit}>
        <div className="space-y-4">
          <div>
            <label className="block text-label-sm text-fg mb-1">Provider Name</label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              required
            />
          </div>

          <div>
            <label className="block text-label-sm text-fg mb-1">Domain</label>
            <Input
              value={formData.domain}
              onChange={(e) => setFormData((prev) => ({ ...prev, domain: e.target.value }))}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-label-sm text-fg mb-1">Default Role</label>
              <select
                value={formData.defaultRole}
                onChange={(e) => setFormData((prev) => ({ ...prev, defaultRole: e.target.value }))}
                className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
              >
                <option value="student">Student</option>
                <option value="sponsor">Sponsor</option>
                <option value="university">University</option>
              </select>
            </div>
            <div className="flex items-center pt-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.autoProvision}
                  onChange={(e) => setFormData((prev) => ({ ...prev, autoProvision: e.target.checked }))}
                  className="w-4 h-4 rounded border-border text-brand focus:ring-brand"
                />
                <span className="text-label-sm text-fg">Auto-provision users</span>
              </label>
            </div>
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
// Mappings Modal
// ============================================================================

interface MappingsModalProps {
  provider: SSOProvider
  isOpen: boolean
  onClose: () => void
  onSave: (mappings: AttributeMapping[]) => void
}

function MappingsModal({ provider, isOpen, onClose, onSave }: MappingsModalProps) {
  const [mappings, setMappings] = useState<AttributeMapping[]>(provider.attributeMappings)

  const handleAddMapping = () => {
    setMappings((prev) => [...prev, { sourceAttribute: '', targetAttribute: '', required: false }])
  }

  const handleRemoveMapping = (index: number) => {
    setMappings((prev) => prev.filter((_, i) => i !== index))
  }

  const handleUpdateMapping = (index: number, field: keyof AttributeMapping, value: string | boolean) => {
    setMappings((prev) =>
      prev.map((m, i) => (i === index ? { ...m, [field]: value } : m))
    )
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="User Attribute Mappings" size="lg">
      <div className="space-y-4">
        <p className="text-body-sm text-fg-muted">
          Configure how user attributes from the identity provider map to Doculet user profiles.
        </p>

        <div className="space-y-3">
          {mappings.map((mapping, index) => (
            <div key={index} className="flex items-center gap-3 bg-surface-tertiary rounded-lg p-3">
              <Input
                placeholder="Source attribute"
                value={mapping.sourceAttribute}
                onChange={(e) => handleUpdateMapping(index, 'sourceAttribute', e.target.value)}
                className="flex-1"
              />
              <ArrowRightIcon className="w-4 h-4 text-fg-muted" />
              <Input
                placeholder="Target attribute"
                value={mapping.targetAttribute}
                onChange={(e) => handleUpdateMapping(index, 'targetAttribute', e.target.value)}
                className="flex-1"
              />
              <label className="flex items-center gap-1 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={mapping.required}
                  onChange={(e) => handleUpdateMapping(index, 'required', e.target.checked)}
                  className="w-4 h-4 rounded border-border text-brand focus:ring-brand"
                />
                <span className="text-body-xs text-fg-muted">Required</span>
              </label>
              <button
                type="button"
                onClick={() => handleRemoveMapping(index)}
                className="p-1 text-fg-muted hover:text-error"
              >
                <DeleteIcon className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <Button variant="secondary" size="sm" onClick={handleAddMapping}>
          <PlusIcon className="w-4 h-4 mr-1" />
          Add Mapping
        </Button>
      </div>

      <ModalFooter>
        <Button variant="secondary" type="button" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" onClick={() => onSave(mappings)}>
          Save Mappings
        </Button>
      </ModalFooter>
    </Modal>
  )
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
  }).format(date)
}

// ============================================================================
// Icons
// ============================================================================

function ProvidersIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 16.875h3.375m0 0h3.375m-3.375 0V13.5m0 3.375v3.375M6 10.5h2.25a2.25 2.25 0 002.25-2.25V6a2.25 2.25 0 00-2.25-2.25H6A2.25 2.25 0 003.75 6v2.25A2.25 2.25 0 006 10.5zm0 9.75h2.25A2.25 2.25 0 0010.5 18v-2.25a2.25 2.25 0 00-2.25-2.25H6a2.25 2.25 0 00-2.25 2.25V18A2.25 2.25 0 006 20.25zm9.75-9.75H18a2.25 2.25 0 002.25-2.25V6A2.25 2.25 0 0018 3.75h-2.25A2.25 2.25 0 0013.5 6v2.25a2.25 2.25 0 002.25 2.25z" />
    </svg>
  )
}

function ActiveIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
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

function AuthIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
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

function TestIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
    </svg>
  )
}

function MappingIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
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

function DeleteIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  )
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
    </svg>
  )
}
