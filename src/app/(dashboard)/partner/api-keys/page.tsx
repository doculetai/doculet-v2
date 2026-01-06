'use client'

/**
 * Partner API Keys Page
 *
 * Enhanced API key management for partners with:
 * - Scopes selection
 * - Rate limit configuration
 * - Expiry date picker
 * - One-time secret reveal
 */

import { useState, useMemo, useCallback } from 'react'
import { Button, Card, CardHeader, CardContent, Badge, Input, Modal, ModalFooter, ErrorState } from '@/interface/components/ui'
import { useToast } from '@/interface/components/ui'
import {
  Key,
  Plus,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  AlertTriangle,
  Shield,
  Clock,
  Activity,
  CheckCircle,
  XCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatDistanceToNow, format } from 'date-fns'
import {
  usePartnerApiKeys,
  useCreatePartnerApiKey,
  useRevokePartnerApiKey,
  useDeletePartnerApiKey,
} from '@/interface/api/hooks'
import {
  API_KEY_SCOPES,
  API_KEY_SCOPE_LABELS,
  API_KEY_SCOPE_DESCRIPTIONS,
  type ApiKeyScope,
} from '@/domain/partner/value-objects'

// ============================================================================
// Types
// ============================================================================

interface ApiKeyFormData {
  name: string
  environment: 'production' | 'sandbox'
  scopes: ApiKeyScope[]
  rateLimitPerMinute: number
  expiresAt: string | null
}

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_RATE_LIMITS = [60, 100, 200, 500, 1000]

// ============================================================================
// Sub Components
// ============================================================================

function ScopeCheckbox({
  scope,
  checked,
  onChange,
  disabled,
}: {
  scope: ApiKeyScope
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}) {
  return (
    <label
      className={cn(
        'flex items-start gap-3 p-3 rounded-lg border transition-colors cursor-pointer',
        checked ? 'border-brand bg-brand-primary-subtle' : 'border-border-light hover:bg-surface-hover',
        disabled && 'opacity-50 cursor-not-allowed'
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        className="mt-0.5 rounded border-border-medium text-brand accent-brand focus:ring-brand/20"
      />
      <div className="flex-1 min-w-0">
        <div className="text-body-sm font-medium text-fg">
          {API_KEY_SCOPE_LABELS[scope]}
        </div>
        <div className="text-body-xs text-fg-muted mt-0.5">
          {API_KEY_SCOPE_DESCRIPTIONS[scope]}
        </div>
      </div>
    </label>
  )
}

function RateLimitSlider({
  value,
  onChange,
}: {
  value: number
  onChange: (value: number) => void
}) {
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange(parseInt(e.target.value, 10))
    },
    [onChange]
  )

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-body-sm font-medium text-fg">
          Rate Limit (requests/minute)
        </label>
        <span className="text-body-sm font-medium text-brand">{value}</span>
      </div>
      <input
        type="range"
        min="10"
        max="1000"
        step="10"
        value={value}
        onChange={handleChange}
        className="w-full h-2 bg-surface-tertiary rounded-lg appearance-none cursor-pointer accent-brand"
      />
      <div className="flex justify-between text-body-xs text-fg-muted">
        {DEFAULT_RATE_LIMITS.map((limit) => (
          <button
            key={limit}
            type="button"
            onClick={() => onChange(limit)}
            className={cn(
              'px-2 py-1 rounded transition-colors',
              value === limit
                ? 'bg-brand text-white'
                : 'hover:bg-surface-hover'
            )}
          >
            {limit}
          </button>
        ))}
      </div>
    </div>
  )
}

function NewKeyModal({
  isOpen,
  onClose,
  secretKey,
  onCopy,
}: {
  isOpen: boolean
  onClose: () => void
  secretKey: string
  onCopy: () => void
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="API Key Created"
      description="Save your API key now. You won't be able to see it again!"
      size="md"
    >
      <div className="space-y-4">
        <div className="p-4 rounded-lg bg-status-warning-subtle border border-status-warning/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-status-warning flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-body-sm font-medium text-fg">
                This is the only time you'll see this key
              </p>
              <p className="text-body-xs text-fg-muted mt-1">
                Please copy and store it securely. For security reasons, we cannot show it again.
              </p>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-body-sm font-medium text-fg mb-2">
            Your API Key
          </label>
          <div className="flex items-center gap-2">
            <Input
              type="text"
              value={secretKey}
              readOnly
              className="font-mono text-sm"
            />
            <Button variant="outline" size="sm" onClick={onCopy}>
              <Copy className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      <ModalFooter>
        <Button onClick={onClose}>
          I've Saved My Key
        </Button>
      </ModalFooter>
    </Modal>
  )
}

// ============================================================================
// Main Component
// ============================================================================

export default function PartnerApiKeysPage() {
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showNewKeyModal, setShowNewKeyModal] = useState(false)
  const [newSecretKey, setNewSecretKey] = useState<string | null>(null)
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({})
  const [formData, setFormData] = useState<ApiKeyFormData>({
    name: '',
    environment: 'sandbox',
    scopes: [],
    rateLimitPerMinute: 60,
    expiresAt: null,
  })
  const toast = useToast()

  // Fetch API keys from API
  const {
    data: apiKeysData,
    isLoading,
    error,
  } = usePartnerApiKeys()

  const createKeyMutation = useCreatePartnerApiKey()
  const revokeKeyMutation = useRevokePartnerApiKey()
  const deleteKeyMutation = useDeletePartnerApiKey()

  // Map API keys to page format
  const apiKeys = useMemo(() => {
    if (!apiKeysData?.keys) return []
    return apiKeysData.keys.map((apiKey) => ({
      id: apiKey.id,
      name: apiKey.name,
      keyPrefix: apiKey.keyPrefix,
      maskedKey: apiKey.maskedKey,
      environment: apiKey.environment,
      status: apiKey.status,
      scopes: (apiKey as any).scopes || [],
      rateLimitPerMinute: (apiKey as any).rateLimitPerMinute || 60,
      createdAt: new Date(apiKey.createdAt),
      lastUsed: apiKey.lastUsedAt ? new Date(apiKey.lastUsedAt) : undefined,
      expiresAt: (apiKey as any).expiresAt ? new Date((apiKey as any).expiresAt) : undefined,
      requestCount: apiKey.requestCount,
      isExpiringSoon: (apiKey as any).isExpiringSoon || false,
    }))
  }, [apiKeysData])

  const resetForm = useCallback(() => {
    setFormData({
      name: '',
      environment: 'sandbox',
      scopes: [],
      rateLimitPerMinute: 60,
      expiresAt: null,
    })
  }, [])

  const handleCreateKey = async () => {
    if (!formData.name.trim()) return

    try {
      const response = await createKeyMutation.mutateAsync({
        name: formData.name.trim(),
        environment: formData.environment,
        scopes: formData.scopes,
        rateLimitPerMinute: formData.rateLimitPerMinute,
        expiresAt: formData.expiresAt,
      } as any)

      setNewSecretKey(response.secretKey)
      setShowCreateModal(false)
      setShowNewKeyModal(true)
      resetForm()
      toast.success('API key created successfully')
    } catch (error) {
      console.error('Failed to create API key:', error)
      toast.error('Failed to create API key')
    }
  }

  const handleCopyKey = useCallback(() => {
    if (newSecretKey) {
      navigator.clipboard.writeText(newSecretKey)
      toast.success('API key copied to clipboard')
    }
  }, [newSecretKey, toast])

  const handleCopyMaskedKey = (key: string) => {
    navigator.clipboard.writeText(key)
    toast.success('Masked key copied to clipboard')
  }

  const handleRevokeKey = async (keyId: string) => {
    if (!confirm('Are you sure you want to revoke this API key? This action cannot be undone.')) {
      return
    }
    try {
      await revokeKeyMutation.mutateAsync(keyId)
      toast.success('API key revoked successfully')
    } catch (error) {
      console.error('Failed to revoke API key:', error)
      toast.error('Failed to revoke API key')
    }
  }

  const handleDeleteKey = async (keyId: string) => {
    if (!confirm('Are you sure you want to delete this API key? This action cannot be undone.')) {
      return
    }
    try {
      await deleteKeyMutation.mutateAsync(keyId)
      toast.success('API key deleted successfully')
    } catch (error) {
      console.error('Failed to delete API key:', error)
      toast.error('Failed to delete API key')
    }
  }

  const toggleShowKey = (keyId: string) => {
    setShowKeys((prev) => ({ ...prev, [keyId]: !prev[keyId] }))
  }

  const toggleScope = useCallback((scope: ApiKeyScope) => {
    setFormData((prev) => ({
      ...prev,
      scopes: prev.scopes.includes(scope)
        ? prev.scopes.filter((s) => s !== scope)
        : [...prev.scopes, scope],
    }))
  }, [])

  const selectAllScopes = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      scopes: [...API_KEY_SCOPES],
    }))
  }, [])

  const clearAllScopes = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      scopes: [],
    }))
  }, [])

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-surface-raised rounded w-48 mb-4" />
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-48 bg-surface-raised rounded-xl" />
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
          title="Failed to load API keys"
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
          <h1 className="text-heading-xl font-semibold text-fg mb-1">API Keys</h1>
          <p className="text-body-md text-fg-muted">
            Manage your API keys with granular permissions and rate limits
          </p>
        </div>
        <Button onClick={() => setShowCreateModal(true)} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Create API Key
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-success-subtle flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-status-success" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Active Keys</p>
                <p className="text-heading-md font-semibold text-fg">
                  {apiKeys.filter((k) => k.status === 'active').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <Activity className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Total Requests</p>
                <p className="text-heading-md font-semibold text-fg">
                  {apiKeys.reduce((sum, k) => sum + k.requestCount, 0).toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-warning-subtle flex items-center justify-center">
                <Clock className="w-5 h-5 text-status-warning" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Expiring Soon</p>
                <p className="text-heading-md font-semibold text-fg">
                  {apiKeys.filter((k) => k.isExpiringSoon).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* API Keys List */}
      <div className="space-y-4">
        {apiKeys.length > 0 ? (
          apiKeys.map((apiKey) => (
            <Card key={apiKey.id} className={cn(apiKey.isExpiringSoon && 'border-status-warning')}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                      <Key className="w-5 h-5 text-brand" />
                    </div>
                    <div>
                      <h3 className="font-medium text-fg">{apiKey.name}</h3>
                      <p className="text-body-sm text-fg-muted">
                        Created {formatDistanceToNow(apiKey.createdAt, { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {apiKey.isExpiringSoon && (
                      <Badge variant="warning" className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Expiring Soon
                      </Badge>
                    )}
                    <Badge
                      variant={apiKey.environment === 'production' ? 'success' : 'secondary'}
                    >
                      {apiKey.environment}
                    </Badge>
                    <Badge
                      variant={
                        apiKey.status === 'active'
                          ? 'success'
                          : apiKey.status === 'revoked'
                          ? 'danger'
                          : 'secondary'
                      }
                    >
                      {apiKey.status}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* API Key */}
                  <div>
                    <label className="block text-body-sm font-medium text-fg mb-2">API Key</label>
                    <div className="flex items-center gap-2">
                      <Input
                        type={showKeys[apiKey.id] ? 'text' : 'password'}
                        value={apiKey.maskedKey}
                        readOnly
                        className="font-mono"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleShowKey(apiKey.id)}
                      >
                        {showKeys[apiKey.id] ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopyMaskedKey(apiKey.maskedKey)}
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Scopes */}
                  {apiKey.scopes.length > 0 && (
                    <div>
                      <label className="block text-body-xs text-fg-muted mb-2">Scopes</label>
                      <div className="flex flex-wrap gap-2">
                        {apiKey.scopes.map((scope: string) => (
                          <Badge key={scope} variant="secondary" className="text-body-xs">
                            <Shield className="w-3 h-3 mr-1" />
                            {API_KEY_SCOPE_LABELS[scope as ApiKeyScope] || scope}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <span className="text-body-xs text-fg-muted">Requests</span>
                      <p className="text-body-sm font-medium text-fg">
                        {apiKey.requestCount.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <span className="text-body-xs text-fg-muted">Rate Limit</span>
                      <p className="text-body-sm font-medium text-fg">
                        {apiKey.rateLimitPerMinute}/min
                      </p>
                    </div>
                    {apiKey.lastUsed && (
                      <div>
                        <span className="text-body-xs text-fg-muted">Last Used</span>
                        <p className="text-body-sm font-medium text-fg">
                          {formatDistanceToNow(apiKey.lastUsed, { addSuffix: true })}
                        </p>
                      </div>
                    )}
                    {apiKey.expiresAt && (
                      <div>
                        <span className="text-body-xs text-fg-muted">Expires</span>
                        <p className={cn(
                          'text-body-sm font-medium',
                          apiKey.isExpiringSoon ? 'text-status-warning' : 'text-fg'
                        )}>
                          {format(apiKey.expiresAt, 'MMM d, yyyy')}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  {apiKey.status === 'active' && (
                    <div className="flex gap-2 pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRevokeKey(apiKey.id)}
                        className="flex-1 flex items-center justify-center gap-2 text-status-warning"
                        disabled={revokeKeyMutation.isPending}
                      >
                        <XCircle className="w-4 h-4" />
                        Revoke
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteKey(apiKey.id)}
                        className="flex-1 flex items-center justify-center gap-2 text-status-error"
                        disabled={deleteKeyMutation.isPending}
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </Button>
                    </div>
                  )}
                  {apiKey.status !== 'active' && (
                    <div className="flex gap-2 pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteKey(apiKey.id)}
                        className="flex-1 flex items-center justify-center gap-2 text-status-error"
                        disabled={deleteKeyMutation.isPending}
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="pt-6 text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface-tertiary flex items-center justify-center">
                <Key className="w-8 h-8 text-fg-muted" />
              </div>
              <h3 className="text-label-lg text-fg mb-2">No API keys</h3>
              <p className="text-body-md text-fg-muted mb-4">
                Create your first API key to start integrating
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create API Key
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Create Key Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false)
          resetForm()
        }}
        title="Create API Key"
        description="Generate a new API key with custom permissions"
        size="lg"
      >
        <div className="space-y-6">
          {/* Name */}
          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">Key Name</label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g., Production Integration, Mobile App"
            />
          </div>

          {/* Environment */}
          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">Environment</label>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFormData((prev) => ({ ...prev, environment: 'sandbox' }))}
                className={cn(
                  'flex-1 px-4 py-2 rounded-lg text-body-sm font-medium transition-colors',
                  formData.environment === 'sandbox'
                    ? 'bg-brand text-white'
                    : 'bg-surface-tertiary text-fg hover:bg-surface-hover'
                )}
              >
                Sandbox
              </button>
              <button
                onClick={() => setFormData((prev) => ({ ...prev, environment: 'production' }))}
                className={cn(
                  'flex-1 px-4 py-2 rounded-lg text-body-sm font-medium transition-colors',
                  formData.environment === 'production'
                    ? 'bg-brand text-white'
                    : 'bg-surface-tertiary text-fg hover:bg-surface-hover'
                )}
              >
                Production
              </button>
            </div>
          </div>

          {/* Scopes */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-body-sm font-medium text-fg">Permissions</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={selectAllScopes}
                  className="text-body-xs text-brand hover:underline"
                >
                  Select All
                </button>
                <span className="text-fg-muted">/</span>
                <button
                  type="button"
                  onClick={clearAllScopes}
                  className="text-body-xs text-fg-muted hover:text-fg"
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-64 overflow-y-auto">
              {API_KEY_SCOPES.map((scope) => (
                <ScopeCheckbox
                  key={scope}
                  scope={scope}
                  checked={formData.scopes.includes(scope)}
                  onChange={() => toggleScope(scope)}
                />
              ))}
            </div>
          </div>

          {/* Rate Limit */}
          <RateLimitSlider
            value={formData.rateLimitPerMinute}
            onChange={(value) =>
              setFormData((prev) => ({ ...prev, rateLimitPerMinute: value }))
            }
          />

          {/* Expiry Date */}
          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">
              Expiration Date (Optional)
            </label>
            <Input
              type="date"
              value={formData.expiresAt || ''}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  expiresAt: e.target.value || null,
                }))
              }
              min={new Date().toISOString().split('T')[0]}
            />
            <p className="text-body-xs text-fg-muted mt-1">
              Leave empty for a non-expiring key
            </p>
          </div>
        </div>

        <ModalFooter>
          <Button
            variant="secondary"
            onClick={() => {
              setShowCreateModal(false)
              resetForm()
            }}
            disabled={createKeyMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleCreateKey}
            loading={createKeyMutation.isPending}
            loadingText="Creating..."
            disabled={!formData.name.trim() || createKeyMutation.isPending}
          >
            Create Key
          </Button>
        </ModalFooter>
      </Modal>

      {/* New Key Modal */}
      <NewKeyModal
        isOpen={showNewKeyModal}
        onClose={() => {
          setShowNewKeyModal(false)
          setNewSecretKey(null)
        }}
        secretKey={newSecretKey || ''}
        onCopy={handleCopyKey}
      />

      {/* Info Card */}
      <Card className="bg-brand-primary-subtle border-brand-primary/20">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-brand flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-fg mb-1">Security Best Practices</h3>
              <ul className="text-body-sm text-fg-muted space-y-1 list-disc list-inside">
                <li>Never share your API keys publicly or commit them to source control</li>
                <li>Use the minimum required scopes for each key</li>
                <li>Set expiration dates for keys used in temporary integrations</li>
                <li>Use sandbox keys for testing and development</li>
                <li>Revoke unused or compromised keys immediately</li>
                <li>Monitor request counts for unusual activity</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
