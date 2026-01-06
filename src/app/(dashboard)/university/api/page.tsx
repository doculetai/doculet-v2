'use client'

/**
 * University API Key Management Page
 *
 * API key management for university integrations with:
 * - List of API keys with masked display
 * - Create new key (show once then mask)
 * - Revoke/delete keys
 * - Copy key to clipboard
 * - Usage stats per key
 */

import { useState, useCallback } from 'react'
import { Button, Badge, Card, Modal, Input } from '@/interface/components/ui'
import {
  useApiKeys,
  useCreateApiKey,
  useRevokeApiKey,
  useDeleteApiKey,
  type ApiKeyDTO,
  type CreateApiKeyRequest,
} from '@/lib/react-query/hooks/index'

// Type aliases for backwards compatibility
type ApiKey = ApiKeyDTO
type ApiKeyStatus = 'active' | 'revoked' | 'expired'
type CreateApiKeyData = CreateApiKeyRequest

// ============================================================================
// Types
// ============================================================================

interface NewKeyModalState {
  isOpen: boolean
  newKey: string | null
  keyName: string | null
}

// ============================================================================
// Available API Scopes
// ============================================================================

const availableScopes = [
  { id: 'applications:read', label: 'Read Applications', description: 'View student applications' },
  { id: 'applications:write', label: 'Write Applications', description: 'Update application status' },
  { id: 'verifications:read', label: 'Read Verifications', description: 'View document verifications' },
  { id: 'verifications:write', label: 'Write Verifications', description: 'Process verifications' },
  { id: 'students:read', label: 'Read Students', description: 'View student information' },
  { id: 'programs:read', label: 'Read Programs', description: 'View program information' },
  { id: 'analytics:read', label: 'Read Analytics', description: 'View analytics data' },
]

// ============================================================================
// Loading Skeletons
// ============================================================================

function ApiKeyCardSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div
      className="bg-surface rounded-xl border border-border-light p-5 animate-pulse"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex-1">
          <div className="h-5 w-32 bg-surface-tertiary rounded mb-2" />
          <div className="h-4 w-48 bg-surface-tertiary rounded" />
        </div>
        <div className="h-6 w-16 bg-surface-tertiary rounded-full" />
      </div>
      <div className="flex items-center gap-4">
        <div className="h-4 w-24 bg-surface-tertiary rounded" />
        <div className="h-4 w-32 bg-surface-tertiary rounded" />
      </div>
    </div>
  )
}

// ============================================================================
// Error State
// ============================================================================

function ErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div className="py-16 text-center">
      <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
        <ExclamationIcon className="w-8 h-8 text-danger" />
      </div>
      <h3 className="text-heading-md text-fg mb-2">Failed to load API keys</h3>
      <p className="text-body-md text-fg-muted mb-6">{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}

// ============================================================================
// API Key Card
// ============================================================================

interface ApiKeyCardProps {
  apiKey: ApiKey
  onRevoke: (id: string) => void
  onDelete: (id: string) => void
  isRevoking: boolean
  isDeleting: boolean
}

function ApiKeyCard({
  apiKey,
  onRevoke,
  onDelete,
  isRevoking,
  isDeleting,
}: ApiKeyCardProps) {
  const [showConfirmRevoke, setShowConfirmRevoke] = useState(false)
  const [showConfirmDelete, setShowConfirmDelete] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(apiKey.maskedKey)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }, [apiKey.maskedKey])

  const statusConfig: Record<ApiKeyStatus, { variant: 'success' | 'danger' | 'warning'; label: string }> = {
    active: { variant: 'success', label: 'Active' },
    revoked: { variant: 'danger', label: 'Revoked' },
    expired: { variant: 'warning', label: 'Expired' },
  }

  const status = statusConfig[apiKey.status]

  return (
    <>
      <Card className="animate-fade-up">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-label-md text-fg font-medium truncate">
                {apiKey.name}
              </h3>
              <Badge variant={status.variant} size="sm">
                {status.label}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <code className="text-body-sm text-fg-muted font-mono bg-surface-tertiary px-2 py-0.5 rounded">
                {apiKey.maskedKey}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="p-1 text-fg-muted hover:text-fg transition-colors rounded hover:bg-surface-hover"
                aria-label="Copy API key prefix"
              >
                {copied ? (
                  <CheckIcon className="w-4 h-4 text-success" />
                ) : (
                  <CopyIcon className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Scopes */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {apiKey.scopes.map((scope) => (
            <span
              key={scope}
              className="px-2 py-0.5 text-label-xs text-fg-muted bg-surface-tertiary rounded"
            >
              {scope}
            </span>
          ))}
        </div>

        {/* Stats and Meta */}
        <div className="flex flex-wrap items-center gap-4 text-body-xs text-fg-muted mb-4">
          <span className="flex items-center gap-1">
            <ChartIcon className="w-3.5 h-3.5" />
            {apiKey.usageCount.toLocaleString()} requests
            {apiKey.usageLimit && ` / ${apiKey.usageLimit.toLocaleString()}`}
          </span>
          {apiKey.lastUsedAt && (
            <span className="flex items-center gap-1">
              <ClockIcon className="w-3.5 h-3.5" />
              Last used {formatRelativeTime(new Date(apiKey.lastUsedAt))}
            </span>
          )}
          <span className="flex items-center gap-1">
            <CalendarIcon className="w-3.5 h-3.5" />
            Created {formatRelativeTime(new Date(apiKey.createdAt))}
          </span>
          {apiKey.expiresAt && (
            <span className="flex items-center gap-1">
              <ExpiryIcon className="w-3.5 h-3.5" />
              Expires {formatRelativeTime(new Date(apiKey.expiresAt))}
            </span>
          )}
        </div>

        {/* Actions */}
        {apiKey.status === 'active' && (
          <div className="flex items-center gap-2 pt-4 border-t border-border-light">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowConfirmRevoke(true)}
              disabled={isRevoking}
            >
              <LockIcon className="w-4 h-4 mr-1" />
              {isRevoking ? 'Revoking...' : 'Revoke'}
            </Button>
          </div>
        )}

        {apiKey.status !== 'active' && (
          <div className="flex items-center gap-2 pt-4 border-t border-border-light">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowConfirmDelete(true)}
              disabled={isDeleting}
            >
              <TrashIcon className="w-4 h-4 mr-1" />
              {isDeleting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        )}
      </Card>

      {/* Revoke Confirmation Modal */}
      <Modal
        isOpen={showConfirmRevoke}
        onClose={() => setShowConfirmRevoke(false)}
        title="Revoke API Key"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-body-md text-fg-muted">
            Are you sure you want to revoke <strong>{apiKey.name}</strong>? This
            action cannot be undone and will immediately stop all API requests
            using this key.
          </p>
          <div className="flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={() => setShowConfirmRevoke(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                onRevoke(apiKey.id)
                setShowConfirmRevoke(false)
              }}
              loading={isRevoking}
            >
              Revoke Key
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showConfirmDelete}
        onClose={() => setShowConfirmDelete(false)}
        title="Delete API Key"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-body-md text-fg-muted">
            Are you sure you want to permanently delete <strong>{apiKey.name}</strong>?
            This action cannot be undone.
          </p>
          <div className="flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={() => setShowConfirmDelete(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                onDelete(apiKey.id)
                setShowConfirmDelete(false)
              }}
              loading={isDeleting}
            >
              Delete Key
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}

// ============================================================================
// Create API Key Modal
// ============================================================================

interface CreateApiKeyModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (keyName: string, secretKey: string) => void
}

function CreateApiKeyModal({ isOpen, onClose, onSuccess }: CreateApiKeyModalProps) {
  const [name, setName] = useState('')
  const [selectedScopes, setSelectedScopes] = useState<string[]>([])
  const [expiresIn, setExpiresIn] = useState<string>('')
  const [usageLimit, setUsageLimit] = useState<string>('')

  const createApiKeyMutation = useCreateApiKey()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || selectedScopes.length === 0) return

    const data: CreateApiKeyData = {
      name: name.trim(),
      scopes: selectedScopes,
      expiresIn: expiresIn ? parseInt(expiresIn, 10) : undefined,
      usageLimit: usageLimit ? parseInt(usageLimit, 10) : undefined,
    }

    try {
      const result = await createApiKeyMutation.mutateAsync(data)
      onSuccess(result.key.name, result.secretKey)
      handleClose()
    } catch (err) {
      console.error('Failed to create API key:', err)
    }
  }

  const handleClose = () => {
    setName('')
    setSelectedScopes([])
    setExpiresIn('')
    setUsageLimit('')
    onClose()
  }

  const toggleScope = (scopeId: string) => {
    setSelectedScopes((prev) =>
      prev.includes(scopeId)
        ? prev.filter((s) => s !== scopeId)
        : [...prev, scopeId]
    )
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Create API Key" size="lg">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Key Name */}
        <Input
          label="Key Name"
          placeholder="e.g., Production Integration"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          description="A descriptive name to identify this API key"
        />

        {/* Scopes */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Permissions <span className="text-error">*</span>
          </label>
          <p className="text-body-xs text-fg-muted mb-3">
            Select the permissions this API key should have
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {availableScopes.map((scope) => (
              <button
                key={scope.id}
                type="button"
                onClick={() => toggleScope(scope.id)}
                className={`
                  flex items-start gap-3 p-3 rounded-lg border text-left transition-all
                  ${
                    selectedScopes.includes(scope.id)
                      ? 'border-brand bg-brand-primary-subtle'
                      : 'border-border-light hover:border-border hover:bg-surface-hover'
                  }
                `}
              >
                <span
                  className={`
                    w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5
                    ${
                      selectedScopes.includes(scope.id)
                        ? 'bg-brand border-brand'
                        : 'border-border'
                    }
                  `}
                >
                  {selectedScopes.includes(scope.id) && (
                    <CheckIcon className="w-3 h-3 text-white" />
                  )}
                </span>
                <div>
                  <span className="text-label-sm text-fg block">{scope.label}</span>
                  <span className="text-body-xs text-fg-muted">{scope.description}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Optional Settings */}
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Expires In (days)"
            type="number"
            placeholder="No expiration"
            value={expiresIn}
            onChange={(e) => setExpiresIn(e.target.value)}
            description="Leave empty for no expiration"
          />
          <Input
            label="Usage Limit"
            type="number"
            placeholder="Unlimited"
            value={usageLimit}
            onChange={(e) => setUsageLimit(e.target.value)}
            description="Maximum number of requests"
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-border-light">
          <Button type="button" variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!name.trim() || selectedScopes.length === 0}
            loading={createApiKeyMutation.isPending}
          >
            Create API Key
          </Button>
        </div>
      </form>
    </Modal>
  )
}

// ============================================================================
// New Key Display Modal
// ============================================================================

interface NewKeyDisplayModalProps {
  isOpen: boolean
  onClose: () => void
  keyName: string | null
  secretKey: string | null
}

function NewKeyDisplayModal({
  isOpen,
  onClose,
  keyName,
  secretKey,
}: NewKeyDisplayModalProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    if (!secretKey) return
    try {
      await navigator.clipboard.writeText(secretKey)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }, [secretKey])

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="API Key Created" size="md">
      <div className="space-y-4">
        <div className="p-4 bg-warning-bg border border-warning/20 rounded-lg">
          <div className="flex items-start gap-3">
            <WarningIcon className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-label-sm text-fg font-medium">
                Save this key now
              </p>
              <p className="text-body-sm text-fg-muted mt-1">
                This is the only time you will see this key. Store it securely -
                you will not be able to view it again.
              </p>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-label-sm text-fg mb-2">
            {keyName}
          </label>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-body-sm text-fg font-mono bg-surface-tertiary px-3 py-2 rounded-lg break-all">
              {secretKey}
            </code>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopy}
              className="flex-shrink-0"
            >
              {copied ? (
                <>
                  <CheckIcon className="w-4 h-4 mr-1 text-success" />
                  Copied
                </>
              ) : (
                <>
                  <CopyIcon className="w-4 h-4 mr-1" />
                  Copy
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-border-light">
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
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

  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 30) return `${diffDays}d ago`
  return date.toLocaleDateString()
}

// ============================================================================
// API Keys Page Component
// ============================================================================

export default function UniversityApiPage() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [newKeyModal, setNewKeyModal] = useState<NewKeyModalState>({
    isOpen: false,
    newKey: null,
    keyName: null,
  })

  const { data, isLoading, error, refetch } = useApiKeys()
  const revokeApiKeyMutation = useRevokeApiKey()
  const deleteApiKeyMutation = useDeleteApiKey()

  // Error state
  if (error && !isLoading) {
    return (
      <ErrorState
        message={(error as Error)?.message || 'An error occurred'}
        onRetry={() => refetch()}
      />
    )
  }

  const apiKeys = data?.items ?? []

  const handleKeyCreated = (keyName: string, secretKey: string) => {
    setNewKeyModal({
      isOpen: true,
      newKey: secretKey,
      keyName,
    })
  }

  const handleRevoke = async (keyId: string) => {
    try {
      await revokeApiKeyMutation.mutateAsync(keyId)
    } catch (err) {
      console.error('Failed to revoke API key:', err)
    }
  }

  const handleDelete = async (keyId: string) => {
    try {
      await deleteApiKeyMutation.mutateAsync(keyId)
    } catch (err) {
      console.error('Failed to delete API key:', err)
    }
  }

  const activeKeys = apiKeys.filter((k) => k.status === 'active')
  const inactiveKeys = apiKeys.filter((k) => k.status !== 'active')

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-2 h-8 bg-gradient-to-b from-brand to-brand-gold rounded-full" />
              <h1 className="text-heading-xl text-fg">API Keys</h1>
            </div>
            <p className="text-body-md text-fg-muted ml-5">
              Manage API keys for external integrations
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="secondary" size="md">
              {activeKeys.length} active {activeKeys.length === 1 ? 'key' : 'keys'}
            </Badge>
            <Button
              variant="primary"
              size="md"
              onClick={() => setIsCreateModalOpen(true)}
            >
              <PlusIcon className="w-4 h-4 mr-2" />
              Create API Key
            </Button>
          </div>
        </div>
      </section>

      {/* Security Notice */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <div className="p-4 bg-info-bg border border-info/20 rounded-xl">
          <div className="flex items-start gap-3">
            <ShieldIcon className="w-5 h-5 text-info flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-label-sm text-fg font-medium">
                Keep your API keys secure
              </p>
              <p className="text-body-sm text-fg-muted mt-1">
                API keys provide access to your university data. Never share them publicly,
                commit them to version control, or expose them in client-side code.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Loading State */}
      {isLoading && (
        <section className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <ApiKeyCardSkeleton key={i} delay={i * 50} />
          ))}
        </section>
      )}

      {/* Active Keys */}
      {!isLoading && activeKeys.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-heading-sm text-fg">Active Keys</h2>
          {activeKeys.map((apiKey, index) => (
            <div
              key={apiKey.id}
              className="animate-fade-up"
              style={{ animationDelay: `${(index + 2) * 50}ms` }}
            >
              <ApiKeyCard
                apiKey={apiKey}
                onRevoke={handleRevoke}
                onDelete={handleDelete}
                isRevoking={revokeApiKeyMutation.isPending}
                isDeleting={deleteApiKeyMutation.isPending}
              />
            </div>
          ))}
        </section>
      )}

      {/* Inactive Keys */}
      {!isLoading && inactiveKeys.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-heading-sm text-fg-muted">Revoked / Expired Keys</h2>
          {inactiveKeys.map((apiKey, index) => (
            <div
              key={apiKey.id}
              className="opacity-60 animate-fade-up"
              style={{ animationDelay: `${(index + activeKeys.length + 2) * 50}ms` }}
            >
              <ApiKeyCard
                apiKey={apiKey}
                onRevoke={handleRevoke}
                onDelete={handleDelete}
                isRevoking={revokeApiKeyMutation.isPending}
                isDeleting={deleteApiKeyMutation.isPending}
              />
            </div>
          ))}
        </section>
      )}

      {/* Empty State */}
      {!isLoading && apiKeys.length === 0 && (
        <section className="text-center py-12 animate-fade-up">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface-tertiary flex items-center justify-center">
            <KeyIcon className="w-8 h-8 text-fg-muted" />
          </div>
          <h3 className="text-heading-md text-fg mb-2">No API keys yet</h3>
          <p className="text-body-md text-fg-muted mb-6">
            Create your first API key to integrate with external systems
          </p>
          <Button
            variant="primary"
            onClick={() => setIsCreateModalOpen(true)}
          >
            <PlusIcon className="w-4 h-4 mr-2" />
            Create API Key
          </Button>
        </section>
      )}

      {/* Create Modal */}
      <CreateApiKeyModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleKeyCreated}
      />

      {/* New Key Display Modal */}
      <NewKeyDisplayModal
        isOpen={newKeyModal.isOpen}
        onClose={() => setNewKeyModal({ isOpen: false, newKey: null, keyName: null })}
        keyName={newKeyModal.keyName}
        secretKey={newKeyModal.newKey}
      />
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  )
}

function KeyIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z"
      />
    </svg>
  )
}

function CopyIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184"
      />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  )
}

function LockIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
      />
    </svg>
  )
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
      />
    </svg>
  )
}

function ChartIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"
      />
    </svg>
  )
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  )
}

function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
      />
    </svg>
  )
}

function ExpiryIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  )
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
      />
    </svg>
  )
}

function WarningIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
      />
    </svg>
  )
}

function ExclamationIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
      />
    </svg>
  )
}
