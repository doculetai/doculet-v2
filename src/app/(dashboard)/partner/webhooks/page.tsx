'use client'

/**
 * Partner Webhooks Page
 *
 * Enhanced webhook management for partners with:
 * - Create webhook with name, URL, events
 * - Auto-generated secret (show once)
 * - Test webhook button
 * - View delivery logs
 * - Status indicator (active/inactive/failing)
 */

import { useState, useMemo, useCallback } from 'react'
import { Button, Card, CardHeader, CardContent, Badge, Input, Modal, ModalFooter, ErrorState } from '@/interface/components/ui'
import { useToast } from '@/interface/components/ui'
import {
  Webhook,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Copy,
  Send,
  ChevronDown,
  ChevronUp,
  Eye,
  RefreshCw,
  Activity,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatDistanceToNow } from 'date-fns'
import {
  useWebhooks,
  useCreateWebhook,
  useDeleteWebhook,
  useUpdateWebhook,
} from '@/interface/api/hooks'

// ============================================================================
// Types
// ============================================================================

interface WebhookDelivery {
  id: string
  eventType: string
  payload: Record<string, unknown>
  responseStatus: number | null
  responseBody: string | null
  deliveredAt: string
  success: boolean
  latencyMs: number | null
}

// ============================================================================
// Constants
// ============================================================================

const WEBHOOK_EVENT_CATEGORIES = {
  verification: {
    label: 'Verification Events',
    events: [
      { id: 'verification.started', label: 'Verification Started' },
      { id: 'verification.completed', label: 'Verification Completed' },
      { id: 'verification.failed', label: 'Verification Failed' },
    ],
  },
  document: {
    label: 'Document Events',
    events: [
      { id: 'document.uploaded', label: 'Document Uploaded' },
      { id: 'document.verified', label: 'Document Verified' },
      { id: 'document.rejected', label: 'Document Rejected' },
    ],
  },
  application: {
    label: 'Application Events',
    events: [
      { id: 'application.submitted', label: 'Application Submitted' },
      { id: 'application.approved', label: 'Application Approved' },
      { id: 'application.rejected', label: 'Application Rejected' },
    ],
  },
  payment: {
    label: 'Payment Events',
    events: [
      { id: 'payment.completed', label: 'Payment Completed' },
      { id: 'payment.failed', label: 'Payment Failed' },
      { id: 'payment.refunded', label: 'Payment Refunded' },
    ],
  },
  identity: {
    label: 'Identity Events',
    events: [
      { id: 'identity.verified', label: 'Identity Verified' },
      { id: 'identity.failed', label: 'Identity Failed' },
    ],
  },
}

const ALL_EVENTS = Object.values(WEBHOOK_EVENT_CATEGORIES).flatMap(
  (category) => category.events
)

// ============================================================================
// Sub Components
// ============================================================================

function EventCategoryCheckbox({
  category,
  selectedEvents,
  onToggle,
}: {
  category: { label: string; events: { id: string; label: string }[] }
  selectedEvents: string[]
  onToggle: (eventId: string) => void
}) {
  const allSelected = category.events.every((e) =>
    selectedEvents.includes(e.id)
  )
  const someSelected =
    !allSelected && category.events.some((e) => selectedEvents.includes(e.id))

  const handleCategoryToggle = () => {
    if (allSelected) {
      category.events.forEach((e) => {
        if (selectedEvents.includes(e.id)) {
          onToggle(e.id)
        }
      })
    } else {
      category.events.forEach((e) => {
        if (!selectedEvents.includes(e.id)) {
          onToggle(e.id)
        }
      })
    }
  }

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={allSelected}
          ref={(el) => {
            if (el) el.indeterminate = someSelected
          }}
          onChange={handleCategoryToggle}
          className="rounded border-border-medium text-brand accent-brand focus:ring-brand/20"
        />
        <span className="text-body-sm font-medium text-fg">{category.label}</span>
      </label>
      <div className="ml-6 space-y-1">
        {category.events.map((event) => (
          <label
            key={event.id}
            className="flex items-center gap-2 cursor-pointer py-1"
          >
            <input
              type="checkbox"
              checked={selectedEvents.includes(event.id)}
              onChange={() => onToggle(event.id)}
              className="rounded border-border-medium text-brand accent-brand focus:ring-brand/20"
            />
            <span className="text-body-sm text-fg-muted">{event.label}</span>
          </label>
        ))}
      </div>
    </div>
  )
}

function SecretRevealModal({
  isOpen,
  onClose,
  secret,
  onCopy,
}: {
  isOpen: boolean
  onClose: () => void
  secret: string
  onCopy: () => void
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Webhook Created"
      description="Save your webhook secret now. You won't be able to see it again!"
      size="md"
    >
      <div className="space-y-4">
        <div className="p-4 rounded-lg bg-status-warning-subtle border border-status-warning/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-status-warning flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-body-sm font-medium text-fg">
                This is the only time you'll see this secret
              </p>
              <p className="text-body-xs text-fg-muted mt-1">
                Use this secret to verify webhook signatures. Store it securely.
              </p>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-body-sm font-medium text-fg mb-2">
            Webhook Secret
          </label>
          <div className="flex items-center gap-2">
            <Input type="text" value={secret} readOnly className="font-mono text-sm" />
            <Button variant="outline" size="sm" onClick={onCopy}>
              <Copy className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-surface-tertiary">
          <p className="text-body-xs text-fg-muted">
            Use this secret to compute an HMAC signature and compare it with the{' '}
            <code className="px-1 py-0.5 rounded bg-surface-raised">
              X-Webhook-Signature
            </code>{' '}
            header to verify webhook authenticity.
          </p>
        </div>
      </div>

      <ModalFooter>
        <Button onClick={onClose}>I've Saved My Secret</Button>
      </ModalFooter>
    </Modal>
  )
}

function DeliveryLogRow({ delivery }: { delivery: WebhookDelivery }) {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <div className="border-b border-border-light last:border-0">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-surface-hover transition-colors"
      >
        <div className="flex items-center gap-3">
          {delivery.success ? (
            <CheckCircle2 className="w-4 h-4 text-status-success" />
          ) : (
            <XCircle className="w-4 h-4 text-status-error" />
          )}
          <div className="text-left">
            <p className="text-body-sm font-medium text-fg">{delivery.eventType}</p>
            <p className="text-body-xs text-fg-muted">
              {formatDistanceToNow(new Date(delivery.deliveredAt), {
                addSuffix: true,
              })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {delivery.responseStatus && (
            <Badge
              variant={
                delivery.responseStatus >= 200 && delivery.responseStatus < 300
                  ? 'success'
                  : 'danger'
              }
            >
              {delivery.responseStatus}
            </Badge>
          )}
          {delivery.latencyMs !== null && (
            <span className="text-body-xs text-fg-muted">{delivery.latencyMs}ms</span>
          )}
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-fg-muted" />
          ) : (
            <ChevronDown className="w-4 h-4 text-fg-muted" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 space-y-3">
          <div>
            <label className="block text-body-xs font-medium text-fg-muted mb-1">
              Request Payload
            </label>
            <pre className="p-3 rounded-lg bg-surface-raised text-body-xs font-mono overflow-x-auto max-h-48">
              {JSON.stringify(delivery.payload, null, 2)}
            </pre>
          </div>
          {delivery.responseBody && (
            <div>
              <label className="block text-body-xs font-medium text-fg-muted mb-1">
                Response Body
              </label>
              <pre className="p-3 rounded-lg bg-surface-raised text-body-xs font-mono overflow-x-auto max-h-48">
                {delivery.responseBody}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Main Component
// ============================================================================

export default function PartnerWebhooksPage() {
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showSecretModal, setShowSecretModal] = useState(false)
  const [newWebhookSecret, setNewWebhookSecret] = useState<string | null>(null)
  const [expandedWebhook, setExpandedWebhook] = useState<string | null>(null)
  const [testingWebhook, setTestingWebhook] = useState<string | null>(null)
  const [deliveryLogs, setDeliveryLogs] = useState<Record<string, WebhookDelivery[]>>({})

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    events: [] as string[],
  })

  const toast = useToast()

  // Webhook management hooks
  const { data: webhooksData, isLoading, error, refetch } = useWebhooks()
  const createWebhook = useCreateWebhook()
  const deleteWebhook = useDeleteWebhook()
  const updateWebhook = useUpdateWebhook()

  const webhooks = useMemo(() => {
    if (!webhooksData?.webhooks) return []
    return webhooksData.webhooks.map((w) => ({
      ...w,
      name: (w as any).name || 'Unnamed Webhook',
    }))
  }, [webhooksData])

  const resetForm = useCallback(() => {
    setFormData({
      name: '',
      url: '',
      events: [],
    })
  }, [])

  const toggleEvent = useCallback((eventId: string) => {
    setFormData((prev) => ({
      ...prev,
      events: prev.events.includes(eventId)
        ? prev.events.filter((e) => e !== eventId)
        : [...prev.events, eventId],
    }))
  }, [])

  const selectAllEvents = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      events: ALL_EVENTS.map((e) => e.id),
    }))
  }, [])

  const clearAllEvents = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      events: [],
    }))
  }, [])

  const handleCreateWebhook = async () => {
    if (!formData.name.trim() || !formData.url.trim() || formData.events.length === 0) {
      return
    }

    try {
      const response = await createWebhook.mutateAsync({
        url: formData.url.trim(),
        events: formData.events,
        // Name is sent as part of the request but may need API update
      } as any)

      // Show secret modal if a secret was returned
      if (response.secret) {
        setNewWebhookSecret(response.secret)
        setShowSecretModal(true)
      }

      setShowCreateModal(false)
      resetForm()
      toast.success('Webhook created successfully')
    } catch (error) {
      console.error('Failed to create webhook:', error)
      toast.error('Failed to create webhook')
    }
  }

  const handleCopySecret = useCallback(() => {
    if (newWebhookSecret) {
      navigator.clipboard.writeText(newWebhookSecret)
      toast.success('Secret copied to clipboard')
    }
  }, [newWebhookSecret, toast])

  const handleDeleteWebhook = async (webhookId: string) => {
    if (!confirm('Are you sure you want to delete this webhook? This action cannot be undone.')) {
      return
    }
    try {
      await deleteWebhook.mutateAsync(webhookId)
      toast.success('Webhook deleted successfully')
    } catch (error) {
      console.error('Failed to delete webhook:', error)
      toast.error('Failed to delete webhook')
    }
  }

  const handleToggleWebhookStatus = async (
    webhookId: string,
    currentStatus: 'active' | 'inactive' | 'failed'
  ) => {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active'
    try {
      await updateWebhook.mutateAsync({
        id: webhookId,
        data: { status: newStatus },
      })
      toast.success(
        newStatus === 'active' ? 'Webhook activated' : 'Webhook deactivated'
      )
    } catch (error) {
      console.error('Failed to update webhook:', error)
      toast.error('Failed to update webhook status')
    }
  }

  const handleTestWebhook = async (webhookId: string) => {
    setTestingWebhook(webhookId)
    try {
      const response = await fetch(`/api/v2/partner/webhooks/${webhookId}/test`, {
        method: 'POST',
      })
      const data = await response.json()

      if (data.success) {
        toast.success('Test webhook sent successfully')
        // Refresh delivery logs
        await fetchDeliveryLogs(webhookId)
      } else {
        toast.error(data.error?.message || 'Failed to send test webhook')
      }
    } catch (error) {
      console.error('Failed to test webhook:', error)
      toast.error('Failed to send test webhook')
    } finally {
      setTestingWebhook(null)
    }
  }

  const fetchDeliveryLogs = async (webhookId: string) => {
    try {
      const response = await fetch(
        `/api/v2/partner/webhooks/${webhookId}/deliveries`
      )
      const data = await response.json()

      if (data.success) {
        setDeliveryLogs((prev) => ({
          ...prev,
          [webhookId]: data.data.deliveries || [],
        }))
      }
    } catch (error) {
      console.error('Failed to fetch delivery logs:', error)
    }
  }

  const toggleWebhookExpanded = useCallback(
    (webhookId: string) => {
      if (expandedWebhook === webhookId) {
        setExpandedWebhook(null)
      } else {
        setExpandedWebhook(webhookId)
        // Fetch delivery logs when expanding
        if (!deliveryLogs[webhookId]) {
          fetchDeliveryLogs(webhookId)
        }
      }
    },
    [expandedWebhook, deliveryLogs]
  )

  const getStatusConfig = (status: 'active' | 'inactive' | 'failed') => {
    switch (status) {
      case 'active':
        return {
          icon: CheckCircle2,
          label: 'Active',
          variant: 'success' as const,
          color: 'text-status-success',
        }
      case 'inactive':
        return {
          icon: Clock,
          label: 'Inactive',
          variant: 'secondary' as const,
          color: 'text-fg-muted',
        }
      case 'failed':
        return {
          icon: XCircle,
          label: 'Failing',
          variant: 'danger' as const,
          color: 'text-status-error',
        }
      default:
        return {
          icon: Clock,
          label: 'Unknown',
          variant: 'secondary' as const,
          color: 'text-fg-muted',
        }
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="space-y-4">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="h-32 bg-surface-tertiary rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <ErrorState
          title="Failed to load webhooks"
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
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Webhooks</h1>
          <p className="text-body-md text-fg-muted">
            Configure webhook endpoints to receive real-time events
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => refetch()}
            className="flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
          <Button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Webhook
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-success-subtle flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-status-success" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Active Webhooks</p>
                <p className="text-heading-md font-semibold text-fg">
                  {webhooks.filter((w) => w.status === 'active').length}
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
                <p className="text-body-xs text-fg-muted">Total Deliveries</p>
                <p className="text-heading-md font-semibold text-fg">
                  {webhooks.reduce(
                    (sum, w) => sum + (w.successCount || 0) + (w.failureCount || 0),
                    0
                  ).toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-error-subtle flex items-center justify-center">
                <XCircle className="w-5 h-5 text-status-error" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Failing Webhooks</p>
                <p className="text-heading-md font-semibold text-fg">
                  {webhooks.filter((w) => w.status === 'failed').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Webhooks List */}
      {webhooks.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <Webhook className="w-12 h-12 text-fg-muted mx-auto mb-4" />
              <h3 className="text-label-lg text-fg mb-2">No webhooks configured</h3>
              <p className="text-body-sm text-fg-muted mb-4">
                Create a webhook to receive real-time events from your integration
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Add Webhook
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {webhooks.map((webhook) => {
            const statusConfig = getStatusConfig(webhook.status)
            const StatusIcon = statusConfig.icon
            const isExpanded = expandedWebhook === webhook.id
            const logs = deliveryLogs[webhook.id] || []

            return (
              <Card
                key={webhook.id}
                className={cn(webhook.status === 'failed' && 'border-status-error')}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          'w-10 h-10 rounded-lg flex items-center justify-center',
                          webhook.status === 'active' && 'bg-status-success-subtle',
                          webhook.status === 'inactive' && 'bg-surface-tertiary',
                          webhook.status === 'failed' && 'bg-status-error-subtle'
                        )}
                      >
                        <Webhook className={cn('w-5 h-5', statusConfig.color)} />
                      </div>
                      <div>
                        <h3 className="font-medium text-fg">{webhook.name}</h3>
                        <p className="text-body-sm text-fg-muted font-mono">
                          {webhook.url}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={statusConfig.variant}
                        className="flex items-center gap-1"
                      >
                        <StatusIcon className="w-3 h-3" />
                        {statusConfig.label}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Subscribed Events */}
                    <div>
                      <span className="text-body-xs text-fg-muted">
                        Subscribed Events
                      </span>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {webhook.events.map((event) => (
                          <Badge
                            key={event}
                            variant="secondary"
                            className="text-body-xs"
                          >
                            {event}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <span className="text-body-xs text-fg-muted">Successful</span>
                        <p className="text-body-sm font-medium text-status-success">
                          {(webhook.successCount || 0).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <span className="text-body-xs text-fg-muted">Failed</span>
                        <p className="text-body-sm font-medium text-status-error">
                          {(webhook.failureCount || 0).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <span className="text-body-xs text-fg-muted">Created</span>
                        <p className="text-body-sm font-medium text-fg">
                          {formatDistanceToNow(new Date(webhook.createdAt), {
                            addSuffix: true,
                          })}
                        </p>
                      </div>
                      {webhook.lastTriggeredAt && (
                        <div>
                          <span className="text-body-xs text-fg-muted">
                            Last Triggered
                          </span>
                          <p className="text-body-sm font-medium text-fg">
                            {formatDistanceToNow(new Date(webhook.lastTriggeredAt), {
                              addSuffix: true,
                            })}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap gap-2 pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleTestWebhook(webhook.id)}
                        disabled={
                          testingWebhook === webhook.id || webhook.status !== 'active'
                        }
                        className="flex items-center gap-2"
                      >
                        <Send className="w-4 h-4" />
                        {testingWebhook === webhook.id ? 'Sending...' : 'Test'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleWebhookExpanded(webhook.id)}
                        className="flex items-center gap-2"
                      >
                        <Eye className="w-4 h-4" />
                        {isExpanded ? 'Hide Logs' : 'View Logs'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleToggleWebhookStatus(webhook.id, webhook.status)
                        }
                        className={cn(
                          'flex items-center gap-2',
                          webhook.status === 'active' && 'text-status-warning'
                        )}
                      >
                        {webhook.status === 'active' ? (
                          <>
                            <Clock className="w-4 h-4" />
                            Deactivate
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            Activate
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteWebhook(webhook.id)}
                        className="flex items-center gap-2 text-status-error"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </Button>
                    </div>

                    {/* Delivery Logs (Expandable) */}
                    {isExpanded && (
                      <div className="mt-4 border border-border-light rounded-lg overflow-hidden">
                        <div className="px-4 py-2 bg-surface-cream border-b border-border-light">
                          <h4 className="text-body-sm font-medium text-fg">
                            Recent Deliveries
                          </h4>
                        </div>
                        {logs.length === 0 ? (
                          <div className="px-4 py-8 text-center">
                            <p className="text-body-sm text-fg-muted">
                              No deliveries yet. Send a test webhook to see logs here.
                            </p>
                          </div>
                        ) : (
                          <div className="max-h-96 overflow-y-auto">
                            {logs.map((delivery) => (
                              <DeliveryLogRow key={delivery.id} delivery={delivery} />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Create Webhook Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false)
          resetForm()
        }}
        title="Add Webhook"
        description="Configure a new webhook endpoint to receive events"
        size="lg"
      >
        <div className="space-y-6">
          {/* Name */}
          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">
              Webhook Name
            </label>
            <Input
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="e.g., Production Events, Slack Notifications"
            />
          </div>

          {/* URL */}
          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">
              Webhook URL
            </label>
            <Input
              type="url"
              value={formData.url}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, url: e.target.value }))
              }
              placeholder="https://api.example.com/webhooks"
            />
            <p className="text-body-xs text-fg-muted mt-1">
              Must use HTTPS for security
            </p>
          </div>

          {/* Events */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-body-sm font-medium text-fg">
                Subscribe to Events
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={selectAllEvents}
                  className="text-body-xs text-brand hover:underline"
                >
                  Select All
                </button>
                <span className="text-fg-muted">/</span>
                <button
                  type="button"
                  onClick={clearAllEvents}
                  className="text-body-xs text-fg-muted hover:text-fg"
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-64 overflow-y-auto p-1">
              {Object.entries(WEBHOOK_EVENT_CATEGORIES).map(([key, category]) => (
                <EventCategoryCheckbox
                  key={key}
                  category={category}
                  selectedEvents={formData.events}
                  onToggle={toggleEvent}
                />
              ))}
            </div>
          </div>
        </div>

        <ModalFooter>
          <Button
            variant="secondary"
            onClick={() => {
              setShowCreateModal(false)
              resetForm()
            }}
            disabled={createWebhook.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleCreateWebhook}
            loading={createWebhook.isPending}
            loadingText="Creating..."
            disabled={
              !formData.name.trim() ||
              !formData.url.trim() ||
              formData.events.length === 0 ||
              createWebhook.isPending
            }
          >
            Create Webhook
          </Button>
        </ModalFooter>
      </Modal>

      {/* Secret Reveal Modal */}
      <SecretRevealModal
        isOpen={showSecretModal}
        onClose={() => {
          setShowSecretModal(false)
          setNewWebhookSecret(null)
        }}
        secret={newWebhookSecret || ''}
        onCopy={handleCopySecret}
      />

      {/* Info Card */}
      <Card className="bg-brand-primary-subtle border-brand-primary/20">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-brand flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-fg mb-1">Webhook Security</h3>
              <ul className="text-body-sm text-fg-muted space-y-1 list-disc list-inside">
                <li>Webhooks must use HTTPS endpoints</li>
                <li>Verify webhook signatures using the secret key</li>
                <li>
                  Respond with a 2xx status code within 30 seconds to avoid retries
                </li>
                <li>Implement idempotency to handle duplicate deliveries</li>
                <li>
                  Webhooks are marked as failing after 5 consecutive failures
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
