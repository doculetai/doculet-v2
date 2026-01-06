'use client'

/**
 * AI Agent Management Page
 *
 * Admin dashboard for AI agent/model management:
 * - List of AI agents/models
 * - Agent status (active, paused)
 * - Configuration (prompts, thresholds)
 * - Performance metrics (accuracy, processing time)
 * - Enable/disable agents
 */

import { useState, useMemo } from 'react'
import { Button, Badge, Input, Modal, ModalFooter, useToast } from '@/interface/components/ui'
import { StatsGrid } from '@/interface/components/layout'
import type { Intent } from '@/interface/components/ui/types'
import {
  useAIAgents,
  useAIAgentStats,
  useToggleAIAgentStatus,
  useUpdateAIAgentConfig,
  type AIAgentFilters,
} from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type AgentStatus = 'active' | 'paused' | 'error' | 'training' | 'deprecated'
type AgentType = 'document_verification' | 'fraud_detection' | 'ocr' | 'identity_verification' | 'data_extraction'

interface AgentMetrics {
  accuracy: number
  avgProcessingTime: number // in milliseconds
  totalProcessed: number
  successRate: number
  lastHourProcessed: number
  errorRate: number
}

interface AgentConfig {
  confidenceThreshold: number
  maxRetries: number
  timeoutMs: number
  batchSize: number
  customPrompt?: string
}

interface AIAgent {
  id: string
  name: string
  type: AgentType
  version: string
  status: AgentStatus
  description: string
  model: string
  provider: string
  metrics: AgentMetrics
  config: AgentConfig
  createdAt: string | Date
  updatedAt: string | Date
  lastActiveAt: string | Date | null
}

// ============================================================================
// Configuration
// ============================================================================

const statusConfig: Record<AgentStatus, { label: string; variant: Intent }> = {
  active: { label: 'Active', variant: 'success' },
  paused: { label: 'Paused', variant: 'warning' },
  error: { label: 'Error', variant: 'danger' },
  training: { label: 'Training', variant: 'info' },
  deprecated: { label: 'Deprecated', variant: 'secondary' },
}

const typeConfig: Record<AgentType, { label: string; color: string }> = {
  document_verification: { label: 'Document Verification', color: 'bg-brand' },
  fraud_detection: { label: 'Fraud Detection', color: 'bg-error' },
  ocr: { label: 'OCR', color: 'bg-info' },
  identity_verification: { label: 'Identity Verification', color: 'bg-warning' },
  data_extraction: { label: 'Data Extraction', color: 'bg-success' },
}

// ============================================================================
// Agents Page
// ============================================================================

export default function AdminAgentsPage() {
  const { success, error: showError } = useToast()
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<AgentStatus | 'all'>('all')
  const [typeFilter, setTypeFilter] = useState<AgentType | 'all'>('all')
  const [selectedAgent, setSelectedAgent] = useState<any>(null)
  const [editingConfig, setEditingConfig] = useState<any>(null)

  const filters: AIAgentFilters = useMemo(() => ({
    search: searchQuery || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    type: typeFilter !== 'all' ? typeFilter : undefined,
    page: 1,
    limit: 50,
  }), [searchQuery, statusFilter, typeFilter])

  const { data: agentsData } = useAIAgents(filters)
  const { data: stats } = useAIAgentStats()
  const toggleStatusMutation = useToggleAIAgentStatus()
  const updateConfigMutation = useUpdateAIAgentConfig()

  const agents = agentsData?.items ?? []
  const filteredAgents = agents // API handles filtering

  // Toggle agent status
  const handleToggleStatus = async (agentId: string) => {
    try {
      await toggleStatusMutation.mutateAsync(agentId)
      success('Status updated', 'Agent status has been toggled')
    } catch (err) {
      showError('Update failed', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }

  // Update agent config
  const handleUpdateConfig = async (agentId: string, config: AgentConfig) => {
    try {
      await updateConfigMutation.mutateAsync({ agentId, config })
      success('Config updated', 'Agent configuration has been updated')
      setEditingConfig(null)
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
              AI <span className="text-brand">Agents</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Manage AI models for document verification and analysis
            </p>
          </div>

          <Button variant="secondary" size="lg">
            <RefreshIcon className="w-4 h-4 mr-2" />
            Refresh Metrics
          </Button>
        </div>
      </section>

      {/* Stats Grid */}
      {stats && (
        <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
          <StatsGrid
            stats={[
              {
                label: 'Active Agents',
                value: stats.activeAgents.toString(),
                icon: <AgentIcon className="w-5 h-5" />,
              },
              {
                label: 'Total Processed',
                value: stats.totalProcessed.toLocaleString(),
                icon: <ProcessedIcon className="w-5 h-5" />,
                change: { value: 12, type: 'increase', period: 'this week' },
              },
              {
                label: 'Avg Accuracy',
                value: `${stats.avgAccuracy.toFixed(1)}%`,
                icon: <AccuracyIcon className="w-5 h-5" />,
                change: { value: 2, type: 'increase', period: 'this month' },
              },
              {
                label: 'Avg Processing Time',
                value: `${(stats.avgProcessingTime / 1000).toFixed(1)}s`,
                icon: <TimeIcon className="w-5 h-5" />,
                change: { value: 15, type: 'decrease', period: 'this month' },
              },
            ]}
            columns={4}
          />
        </section>
      )}

      {/* Filters */}
      <section
        className="bg-surface rounded-xl border border-border-light shadow-card p-4 animate-fade-up"
        style={{ animationDelay: '100ms' }}
      >
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <Input
              placeholder="Search agents by name, model, or provider..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              startIcon={<SearchIcon className="w-4 h-4" />}
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as AgentStatus | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="training">Training</option>
              <option value="error">Error</option>
              <option value="deprecated">Deprecated</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Type:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as AgentType | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Types</option>
              {Object.entries(typeConfig).map(([key, { label }]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Agents Grid */}
      <section className="animate-fade-up" style={{ animationDelay: '150ms' }}>
        {filteredAgents.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredAgents.map((agent, index) => (
              <AgentCard
                key={agent.id}
                agent={agent}
                onToggleStatus={() => handleToggleStatus(agent.id)}
                onViewDetails={() => setSelectedAgent(agent)}
                onEditConfig={() => setEditingConfig(agent)}
                style={{ animationDelay: `${(index + 4) * 50}ms` }}
              />
            ))}
          </div>
        ) : (
          <div className="bg-surface rounded-xl border border-border-light p-12 text-center">
            <AgentIcon className="w-12 h-12 text-fg-muted mx-auto mb-4" />
            <h3 className="text-heading-md text-fg mb-2">No agents found</h3>
            <p className="text-body-md text-fg-muted">
              Try adjusting your filters to find what you are looking for
            </p>
          </div>
        )}

        {filteredAgents.length > 0 && (
          <div className="mt-4 text-body-sm text-fg-muted">
            Showing {filteredAgents.length} of {agents.length} agents
          </div>
        )}
      </section>

      {/* Agent Details Modal */}
      {selectedAgent && (
        <AgentDetailsModal
          agent={selectedAgent}
          isOpen={!!selectedAgent}
          onClose={() => setSelectedAgent(null)}
        />
      )}

      {/* Edit Config Modal */}
      {editingConfig && (
        <ConfigModal
          agent={editingConfig}
          isOpen={!!editingConfig}
          onClose={() => setEditingConfig(null)}
          onSave={(config) => handleUpdateConfig(editingConfig.id, config)}
        />
      )}
    </div>
  )
}

// ============================================================================
// Agent Card
// ============================================================================

interface AgentCardProps {
  agent: AIAgent
  onToggleStatus: () => void
  onViewDetails: () => void
  onEditConfig: () => void
  style?: React.CSSProperties
}

function AgentCard({ agent, onToggleStatus, onViewDetails, onEditConfig, style }: AgentCardProps) {
  const isOperational = agent.status === 'active' || agent.status === 'training'

  return (
    <div
      className={`
        bg-surface rounded-xl border shadow-card p-5 animate-fade-up
        ${agent.status === 'error' ? 'border-error/30' : 'border-border-light'}
      `}
      style={style}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-label-md text-fg font-medium">{agent.name}</h3>
            <Badge variant={statusConfig[agent.status].variant} size="sm" dot>
              {statusConfig[agent.status].label}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${typeConfig[agent.type].color}`} />
            <span className="text-body-xs text-fg-muted">{typeConfig[agent.type].label}</span>
            <span className="text-body-xs text-fg-muted">v{agent.version}</span>
          </div>
        </div>

        {/* Toggle Switch */}
        {agent.status !== 'deprecated' && agent.status !== 'training' && (
          <button
            type="button"
            onClick={onToggleStatus}
            className={`
              relative inline-flex h-6 w-11 items-center rounded-full transition-colors
              ${isOperational ? 'bg-success' : 'bg-surface-tertiary'}
            `}
          >
            <span
              className={`
                inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                ${isOperational ? 'translate-x-6' : 'translate-x-1'}
              `}
            />
          </button>
        )}
      </div>

      {/* Description */}
      <p className="text-body-sm text-fg-muted mb-4 line-clamp-2">{agent.description}</p>

      {/* Model Info */}
      <div className="flex items-center gap-4 mb-4 text-body-xs">
        <div>
          <span className="text-fg-muted">Model:</span>{' '}
          <span className="text-fg font-medium">{agent.model}</span>
        </div>
        <div>
          <span className="text-fg-muted">Provider:</span>{' '}
          <span className="text-fg font-medium">{agent.provider}</span>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-4 gap-3 mb-4">
        <MetricBox label="Accuracy" value={`${agent.metrics.accuracy}%`} highlight={agent.metrics.accuracy >= 97} />
        <MetricBox label="Avg Time" value={`${(agent.metrics.avgProcessingTime / 1000).toFixed(1)}s`} />
        <MetricBox label="Success" value={`${agent.metrics.successRate}%`} highlight={agent.metrics.successRate >= 99} />
        <MetricBox label="Errors" value={`${agent.metrics.errorRate}%`} warning={agent.metrics.errorRate > 2} />
      </div>

      {/* Footer Stats */}
      <div className="flex items-center justify-between text-body-xs text-fg-muted border-t border-border-light pt-4">
        <span>
          {agent.metrics.totalProcessed.toLocaleString()} total processed
        </span>
        {agent.lastActiveAt && (
          <span>Last active {formatRelativeTime(new Date(agent.lastActiveAt))}</span>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2 mt-4">
        <Button variant="secondary" size="sm" fullWidth onClick={onViewDetails}>
          <MetricsIcon className="w-4 h-4 mr-1" />
          Details
        </Button>
        <Button variant="secondary" size="sm" fullWidth onClick={onEditConfig}>
          <ConfigIcon className="w-4 h-4 mr-1" />
          Configure
        </Button>
      </div>
    </div>
  )
}

// ============================================================================
// Metric Box
// ============================================================================

interface MetricBoxProps {
  label: string
  value: string
  highlight?: boolean
  warning?: boolean
}

function MetricBox({ label, value, highlight, warning }: MetricBoxProps) {
  return (
    <div className="bg-surface-tertiary rounded-lg p-2 text-center">
      <p className="text-body-xs text-fg-muted">{label}</p>
      <p
        className={`text-label-sm font-semibold ${
          warning ? 'text-error' : highlight ? 'text-success' : 'text-fg'
        }`}
      >
        {value}
      </p>
    </div>
  )
}

// ============================================================================
// Agent Details Modal
// ============================================================================

interface AgentDetailsModalProps {
  agent: AIAgent
  isOpen: boolean
  onClose: () => void
}

function AgentDetailsModal({ agent, isOpen, onClose }: AgentDetailsModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={agent.name} size="lg">
      <div className="space-y-6">
        {/* Status & Type */}
        <div className="flex items-center gap-3">
          <Badge variant={statusConfig[agent.status].variant} size="sm" dot>
            {statusConfig[agent.status].label}
          </Badge>
          <Badge variant="secondary" size="sm">
            {typeConfig[agent.type].label}
          </Badge>
          <span className="text-body-sm text-fg-muted">Version {agent.version}</span>
        </div>

        {/* Description */}
        <div>
          <h4 className="text-label-sm text-fg-muted mb-1">Description</h4>
          <p className="text-body-md text-fg">{agent.description}</p>
        </div>

        {/* Model Info */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-surface-tertiary rounded-lg p-4">
            <h4 className="text-label-sm text-fg-muted mb-1">Model</h4>
            <p className="text-body-md text-fg font-medium">{agent.model}</p>
          </div>
          <div className="bg-surface-tertiary rounded-lg p-4">
            <h4 className="text-label-sm text-fg-muted mb-1">Provider</h4>
            <p className="text-body-md text-fg font-medium">{agent.provider}</p>
          </div>
        </div>

        {/* Performance Metrics */}
        <div>
          <h4 className="text-label-sm text-fg-muted mb-3">Performance Metrics</h4>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-surface-tertiary rounded-lg p-4 text-center">
              <p className="text-display-sm text-success font-bold">{agent.metrics.accuracy}%</p>
              <p className="text-body-xs text-fg-muted">Accuracy</p>
            </div>
            <div className="bg-surface-tertiary rounded-lg p-4 text-center">
              <p className="text-display-sm text-fg font-bold">
                {(agent.metrics.avgProcessingTime / 1000).toFixed(2)}s
              </p>
              <p className="text-body-xs text-fg-muted">Avg Processing Time</p>
            </div>
            <div className="bg-surface-tertiary rounded-lg p-4 text-center">
              <p className="text-display-sm text-brand font-bold">{agent.metrics.successRate}%</p>
              <p className="text-body-xs text-fg-muted">Success Rate</p>
            </div>
          </div>
        </div>

        {/* Volume Stats */}
        <div>
          <h4 className="text-label-sm text-fg-muted mb-3">Volume Statistics</h4>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-surface-tertiary rounded-lg p-4 text-center">
              <p className="text-display-sm text-fg font-bold">
                {agent.metrics.totalProcessed.toLocaleString()}
              </p>
              <p className="text-body-xs text-fg-muted">Total Processed</p>
            </div>
            <div className="bg-surface-tertiary rounded-lg p-4 text-center">
              <p className="text-display-sm text-fg font-bold">
                {agent.metrics.lastHourProcessed}
              </p>
              <p className="text-body-xs text-fg-muted">Last Hour</p>
            </div>
            <div className="bg-surface-tertiary rounded-lg p-4 text-center">
              <p className={`text-display-sm font-bold ${agent.metrics.errorRate > 2 ? 'text-error' : 'text-fg'}`}>
                {agent.metrics.errorRate}%
              </p>
              <p className="text-body-xs text-fg-muted">Error Rate</p>
            </div>
          </div>
        </div>

        {/* Configuration Summary */}
        <div>
          <h4 className="text-label-sm text-fg-muted mb-3">Current Configuration</h4>
          <div className="bg-surface-tertiary rounded-lg p-4 space-y-2 text-body-sm">
            <div className="flex justify-between">
              <span className="text-fg-muted">Confidence Threshold</span>
              <span className="text-fg font-medium">{agent.config.confidenceThreshold}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-fg-muted">Max Retries</span>
              <span className="text-fg font-medium">{agent.config.maxRetries}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-fg-muted">Timeout</span>
              <span className="text-fg font-medium">{agent.config.timeoutMs / 1000}s</span>
            </div>
            <div className="flex justify-between">
              <span className="text-fg-muted">Batch Size</span>
              <span className="text-fg font-medium">{agent.config.batchSize}</span>
            </div>
          </div>
        </div>

        {/* Timestamps */}
        <div className="text-body-xs text-fg-muted border-t border-border-light pt-4">
          <p>Created: {formatDate(new Date(agent.createdAt))}</p>
          <p>Last Updated: {formatDate(new Date(agent.updatedAt))}</p>
          {agent.lastActiveAt && <p>Last Active: {formatRelativeTime(new Date(agent.lastActiveAt))}</p>}
        </div>
      </div>

      <ModalFooter>
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </ModalFooter>
    </Modal>
  )
}

// ============================================================================
// Config Modal
// ============================================================================

interface ConfigModalProps {
  agent: AIAgent
  isOpen: boolean
  onClose: () => void
  onSave: (config: AgentConfig) => void
}

function ConfigModal({ agent, isOpen, onClose, onSave }: ConfigModalProps) {
  const [config, setConfig] = useState<AgentConfig>(agent.config)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(config)
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Configure ${agent.name}`} size="md">
      <form onSubmit={handleSubmit}>
        <div className="space-y-4">
          <div>
            <label className="block text-label-sm text-fg mb-1">
              Confidence Threshold
            </label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="0.5"
                max="1"
                step="0.01"
                value={config.confidenceThreshold}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    confidenceThreshold: parseFloat(e.target.value),
                  }))
                }
                className="flex-1 h-2 bg-surface-tertiary rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-brand [&::-webkit-slider-thumb]:rounded-full"
              />
              <span className="text-label-sm text-fg font-medium w-12 text-right">
                {config.confidenceThreshold.toFixed(2)}
              </span>
            </div>
            <p className="text-body-xs text-fg-muted mt-1">
              Minimum confidence score required to accept a result
            </p>
          </div>

          <div>
            <label className="block text-label-sm text-fg mb-1">Max Retries</label>
            <Input
              type="number"
              min="0"
              max="10"
              value={config.maxRetries}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, maxRetries: parseInt(e.target.value) || 0 }))
              }
            />
            <p className="text-body-xs text-fg-muted mt-1">
              Number of retry attempts on failure
            </p>
          </div>

          <div>
            <label className="block text-label-sm text-fg mb-1">Timeout (seconds)</label>
            <Input
              type="number"
              min="5"
              max="120"
              value={config.timeoutMs / 1000}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  timeoutMs: (parseInt(e.target.value) || 30) * 1000,
                }))
              }
            />
            <p className="text-body-xs text-fg-muted mt-1">
              Maximum time allowed for processing
            </p>
          </div>

          <div>
            <label className="block text-label-sm text-fg mb-1">Batch Size</label>
            <Input
              type="number"
              min="1"
              max="50"
              value={config.batchSize}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, batchSize: parseInt(e.target.value) || 1 }))
              }
            />
            <p className="text-body-xs text-fg-muted mt-1">
              Number of items to process in parallel
            </p>
          </div>

          {agent.type === 'data_extraction' && (
            <div>
              <label className="block text-label-sm text-fg mb-1">Custom Prompt</label>
              <textarea
                value={config.customPrompt ?? ''}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, customPrompt: e.target.value }))
                }
                placeholder="Enter custom extraction instructions..."
                className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
                rows={4}
              />
              <p className="text-body-xs text-fg-muted mt-1">
                Custom instructions for data extraction
              </p>
            </div>
          )}
        </div>

        <ModalFooter>
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Save Configuration
          </Button>
        </ModalFooter>
      </form>
    </Modal>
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
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return formatDate(date)
}

// ============================================================================
// Icons
// ============================================================================

function AgentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
    </svg>
  )
}

function ProcessedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5m.75-9l3-3 2.148 2.148A12.061 12.061 0 0116.5 7.605" />
    </svg>
  )
}

function AccuracyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function TimeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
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

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}

function MetricsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
  )
}

function ConfigIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}
