'use client'

/**
 * Admin Fraud Rules Configuration Page
 *
 * Manage fraud detection rules:
 * - Table of all rules with enable/disable toggles
 * - Adjust weights with slider (0.1 - 3.0)
 * - Edit thresholds (JSON editor)
 * - Save changes with optimistic updates
 */

import { useState, useEffect, useCallback } from 'react'
import {
  Button,
  Badge,
  Input,
  DataTable,
  Modal,
  ModalFooter,
  Card,
  CardContent,
  type ColumnDef,
} from '@/interface/components/ui'
import type { Intent } from '@/interface/components/ui/types'
import { useQueryClient } from '@tanstack/react-query'

// Import new hooks and query keys
import { useFraudRules, useCreateFraudRule, useUpdateFraudRule, useDeleteFraudRule, fraudRulesKeys } from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

interface FraudRuleConfig {
  ruleName: string
  enabled: boolean
  weight: number
  thresholds: Record<string, unknown>
  description?: string
  category?: string
  updatedAt: string
}

interface EditingRule {
  ruleName: string
  enabled: boolean
  weight: number
  thresholds: string // JSON string for editing
}

// ============================================================================
// Configuration
// ============================================================================

const categoryConfig: Record<string, { label: string; variant: Intent }> = {
  document: { label: 'Document', variant: 'primary' },
  behavioral: { label: 'Behavioral', variant: 'info' },
  validation: { label: 'Validation', variant: 'warning' },
  general: { label: 'General', variant: 'secondary' },
}

// ============================================================================
// Page Component
// ============================================================================

export default function AdminFraudRulesPage() {
  const queryClient = useQueryClient()

  const [rules, setRules] = useState<FraudRuleConfig[]>([])
  const [_error, setError] = useState<string | null>(null)
  const [editModal, setEditModal] = useState<{
    open: boolean
    rule?: EditingRule
    originalRule?: FraudRuleConfig
  }>({ open: false })
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [filter, setFilter] = useState<string>('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')

  // Fetch rules using the new hook
  const {
    data: fetchedRules,
    isLoading,
    error: fetchError,
    refetch,
  } = useFraudRules()

  // Mutation hooks
  const _createFraudRuleMutation = useCreateFraudRule()
  const updateFraudRuleMutation = useUpdateFraudRule()
  const deleteFraudRuleMutation = useDeleteFraudRule()

  // Set local state from fetched data
  useEffect(() => {
    if (fetchedRules) {
      setRules(fetchedRules)
    }
    if (fetchError) {
      setError(fetchError.message || 'Failed to load rules')
    }
  }, [fetchedRules, fetchError])

  // Toggle rule enabled state
  const toggleRule = useCallback(
    async (ruleName: string, enabled: boolean) => {
      // Optimistic update
      setRules((prev) =>
        prev.map((r) =>
          r.ruleName === ruleName ? { ...r, enabled } : r
        )
      )

      try {
        // Use PATCH for toggling
        await updateFraudRuleMutation.mutateAsync({
          ruleName,
          data: { enabled },
        })
        // Invalidate queries to refetch
        queryClient.invalidateQueries({ queryKey: fraudRulesKeys.all })
      } catch (err: unknown) {
        // Revert on error
        setRules((prev) =>
          prev.map((r) =>
            r.ruleName === ruleName ? { ...r, enabled: !enabled } : r
          )
        )
        console.error('Failed to toggle rule:', err)
      }
    },
    [updateFraudRuleMutation, queryClient]
  )

  // Open edit modal
  const openEditModal = useCallback((rule: FraudRuleConfig) => {
    setEditModal({
      open: true,
      rule: {
        ruleName: rule.ruleName,
        enabled: rule.enabled,
        weight: rule.weight,
        thresholds: JSON.stringify(rule.thresholds, null, 2),
      },
      originalRule: rule,
    })
    setSaveError(null)
  }, [])

  // Save rule changes
  const saveRule = useCallback(async () => {
    if (!editModal.rule) return

    // Validate JSON
    let parsedThresholds: Record<string, unknown>
    try {
      parsedThresholds = JSON.parse(editModal.rule.thresholds)
    } catch {
      setSaveError('Invalid JSON in thresholds field')
      return
    }

    setIsSaving(true)
    setSaveError(null)

    try {
      // Use the update mutation
      const updatedRule = await updateFraudRuleMutation.mutateAsync({
        ruleName: editModal.rule.ruleName,
        data: {
          enabled: editModal.rule.enabled,
          weight: editModal.rule.weight,
          thresholds: parsedThresholds,
        },
      })

      // Update local state with the response from the mutation
      setRules((prev) =>
        prev.map((r) => (r.ruleName === editModal.rule?.ruleName ? updatedRule : r))
      )

      setEditModal({ open: false })
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save changes')
    } finally {
      setIsSaving(false)
    }
  }, [editModal.rule, updateFraudRuleMutation])

  // Delete rule
  const deleteRule = useCallback(
    async (ruleName: string) => {
      if (!window.confirm('Are you sure you want to delete this rule?')) return

      try {
        await deleteFraudRuleMutation.mutateAsync(ruleName)
        // Remove from local state
        setRules((prev) => prev.filter((r) => r.ruleName !== ruleName))
      } catch (err: unknown) {
        console.error('Failed to delete rule:', err)
        alert(`Failed to delete rule: ${err instanceof Error ? err.message : 'Unknown error'}`)
      }
    },
    [deleteFraudRuleMutation]
  )

  // Filter rules
  const filteredRules = rules.filter((rule) => {
    const matchesSearch =
      filter === '' ||
      rule.ruleName.toLowerCase().includes(filter.toLowerCase()) ||
      rule.description?.toLowerCase().includes(filter.toLowerCase())
    const matchesCategory =
      categoryFilter === 'all' || rule.category === categoryFilter

    return matchesSearch && matchesCategory
  })

  // Table columns
  const columns: ColumnDef<FraudRuleConfig>[] = [
    {
      id: 'status',
      header: 'Status',
      width: '100px',
      cell: ({ row }) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            toggleRule(row.ruleName, !row.enabled)
          }}
          className={`
            relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent
            transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2
            ${row.enabled ? 'bg-brand' : 'bg-surface-tertiary'}
          `}
          role="switch"
          aria-checked={row.enabled}
          aria-label={`${row.enabled ? 'Disable' : 'Enable'} ${row.ruleName}`}
        >
          <span
            className={`
              pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0
              transition duration-200 ease-in-out
              ${row.enabled ? 'translate-x-5' : 'translate-x-0'}
            `}
          />
        </button>
      ),
    },
    {
      id: 'ruleName',
      header: 'Rule Name',
      cell: ({ row }) => (
        <div>
          <p className="text-label-sm text-fg font-medium">
            {formatRuleName(row.ruleName)}
          </p>
          {row.description && (
            <p className="text-body-xs text-fg-muted mt-0.5 line-clamp-1">
              {row.description}
            </p>
          )}
        </div>
      ),
      sortable: true,
    },
    {
      id: 'category',
      header: 'Category',
      width: '120px',
      cell: ({ row }) => {
        const category = row.category ?? 'general'
        const config = categoryConfig[category]
        if (!config) {
          return <Badge variant="secondary" size="sm">{category}</Badge>
        }
        return (
          <Badge variant={config.variant} size="sm">
            {config.label}
          </Badge>
        )
      },
      sortable: true,
    },
    {
      id: 'weight',
      header: 'Weight',
      width: '100px',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <div
            className="h-2 rounded-full bg-brand"
            style={{ width: `${(row.weight / 3) * 100}%`, minWidth: '10px', maxWidth: '60px' }}
          />
          <span className="text-body-sm text-fg-muted">{row.weight.toFixed(2)}</span>
        </div>
      ),
      sortable: true,
    },
    {
      id: 'thresholds',
      header: 'Thresholds',
      cell: ({ row }) => {
        const thresholdCount = Object.keys(row.thresholds).length
        return (
          <span className="text-body-sm text-fg-muted">
            {thresholdCount} {thresholdCount === 1 ? 'threshold' : 'thresholds'}
          </span>
        )
      },
    },
    {
      id: 'actions',
      header: '',
      width: '120px', // Increased width for edit and delete
      cell: ({ row }) => (
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              openEditModal(row)
            }}
          >
            Edit
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              deleteRule(row.ruleName)
            }}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ]

  // Error state
  if (fetchError && !isLoading) {
    return (
      <div className="py-16 text-center">
        <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertIcon className="w-8 h-8 text-danger" />
        </div>
        <h3 className="text-heading-md text-fg mb-2">Failed to load rules</h3>
        <p className="text-body-md text-fg-muted mb-6">{fetchError?.message || 'An error occurred'}</p>
        <Button variant="secondary" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">
              Fraud <span className="text-brand">Rule Configuration</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Manage fraud detection rules, weights, and thresholds
            </p>
          </div>
          <Button variant="secondary" onClick={() => refetch()} disabled={isLoading}>
            <RefreshIcon className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-fade-up" style={{ animationDelay: '50ms' }}>
        <Card>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-label-sm text-fg-muted">Total Rules</p>
                <p className="text-heading-lg text-fg">{rules.length}</p>
              </div>
              <div className="p-3 bg-brand/10 rounded-lg">
                <RulesIcon className="w-6 h-6 text-brand" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-label-sm text-fg-muted">Enabled</p>
                <p className="text-heading-lg text-success">
                  {rules.filter((r) => r.enabled).length}
                </p>
              </div>
              <div className="p-3 bg-success/10 rounded-lg">
                <CheckIcon className="w-6 h-6 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-label-sm text-fg-muted">Disabled</p>
                <p className="text-heading-lg text-fg-muted">
                  {rules.filter((r) => !r.enabled).length}
                </p>
              </div>
              <div className="p-3 bg-surface-tertiary rounded-lg">
                <PauseIcon className="w-6 h-6 text-fg-muted" />
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Filters */}
      <section
        className="bg-surface rounded-xl border border-border-light shadow-card p-4 animate-fade-up"
        style={{ animationDelay: '100ms' }}
      >
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <Input
              placeholder="Search rules..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              startIcon={<SearchIcon className="w-4 h-4" />}
              aria-label="Search fraud rules"
            />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="category-filter" className="text-label-sm text-fg-muted">
              Category:
            </label>
            <select
              id="category-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Categories</option>
              <option value="document">Document</option>
              <option value="behavioral">Behavioral</option>
              <option value="validation">Validation</option>
              <option value="general">General</option>
            </select>
          </div>
        </div>
      </section>

      {/* Rules Table */}
      <section className="animate-fade-up" style={{ animationDelay: '150ms' }}>
        <DataTable
          data={filteredRules}
          columns={columns}
          getRowId={(row) => row.ruleName}
          hoverable
          isLoading={isLoading}
          emptyMessage="No rules found matching your criteria"
          emptyIcon={<RulesIcon className="w-12 h-12" />}
          onRowClick={(row) => openEditModal(row)}
        />
      </section>

      {/* Edit Modal */}
      <Modal
        open={editModal.open}
        onClose={() => setEditModal({ open: false })}
        title={`Edit Rule: ${formatRuleName(editModal.rule?.ruleName ?? '')}`}
        size="lg"
      >
        {editModal.rule && (
          <div className="space-y-6">
            {/* Enable/Disable */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-label-sm text-fg font-medium">Enabled</p>
                <p className="text-body-sm text-fg-muted">
                  Toggle this rule on or off
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditModal((prev) => ({
                    ...prev,
                    rule: prev.rule
                      ? { ...prev.rule, enabled: !prev.rule.enabled }
                      : prev.rule,
                  }))
                }
                className={`
                  relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent
                  transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2
                  ${editModal.rule.enabled ? 'bg-brand' : 'bg-surface-tertiary'}
                `}
                role="switch"
                aria-checked={editModal.rule.enabled}
              >
                <span
                  className={`
                    pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0
                    transition duration-200 ease-in-out
                    ${editModal.rule.enabled ? 'translate-x-5' : 'translate-x-0'}
                  `}
                />
              </button>
            </div>

            {/* Weight Slider */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="weight-slider" className="text-label-sm text-fg font-medium">
                  Weight
                </label>
                <span className="text-body-sm text-fg-muted">
                  {editModal.rule.weight.toFixed(2)}
                </span>
              </div>
              <input
                id="weight-slider"
                type="range"
                min="0.1"
                max="3.0"
                step="0.1"
                value={editModal.rule.weight}
                onChange={(e) =>
                  setEditModal((prev) => ({
                    ...prev,
                    rule: prev.rule
                      ? { ...prev.rule, weight: parseFloat(e.target.value) }
                      : prev.rule,
                  }))
                }
                className="w-full h-2 bg-surface-tertiary rounded-lg appearance-none cursor-pointer accent-brand"
              />
              <div className="flex justify-between text-body-xs text-fg-muted mt-1">
                <span>0.1 (Low)</span>
                <span>1.5 (Normal)</span>
                <span>3.0 (High)</span>
              </div>
            </div>

            {/* Thresholds JSON Editor */}
            <div>
              <label
                htmlFor="thresholds-editor"
                className="text-label-sm text-fg font-medium mb-2 block"
              >
                Thresholds (JSON)
              </label>
              <textarea
                id="thresholds-editor"
                rows={8}
                value={editModal.rule.thresholds}
                onChange={(e) =>
                  setEditModal((prev) => ({
                    ...prev,
                    rule: prev.rule
                      ? { ...prev.rule, thresholds: e.target.value }
                      : prev.rule,
                  }))
                }
                placeholder='{"key": "value"}'
                className="w-full px-3 py-2 bg-surface-tertiary border border-border rounded-md text-body-sm text-fg font-mono placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
              />
              <p className="text-body-xs text-fg-muted mt-1">
                Configure rule-specific thresholds and parameters
              </p>
            </div>

            {/* Error message */}
            {saveError && (
              <div className="p-3 bg-error-bg border border-error/20 rounded-lg">
                <p className="text-body-sm text-error">{saveError}</p>
              </div>
            )}

            {/* Actions */}
            <ModalFooter>
              <Button
                variant="secondary"
                onClick={() => setEditModal({ open: false })}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={saveRule}
                loading={isSaving}
              >
                Save Changes
              </Button>
            </ModalFooter>
          </div>
        )}
      </Modal>
    </div>
  )
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatRuleName(name: string): string {
  return name
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

// ============================================================================
// Icons
// ============================================================================

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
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

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}

function RulesIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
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

function PauseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.25 9v6m-4.5 0V9M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}