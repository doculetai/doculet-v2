'use client'

/**
 * Admin Transaction Management Page
 *
 * Comprehensive transaction management with:
 * - All platform transactions list
 * - Transaction details: type, user, amount, status, timestamp
 * - Filter by type, status, date range, user
 * - Search by reference
 * - Export functionality
 */

import { useState, useMemo, useCallback } from 'react'
import {
  Button,
  Badge,
  Input,
  DataTable,
  Modal,
  ModalFooter,
  useToast,
  type ColumnDef,
  type RowAction,
} from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import type { Intent } from '@/interface/components/ui/types'
import {
  useAdminTransactions,
  useAdminTransactionStats,
  useRefundTransaction,
  type AdminTransactionFilters,
  type AdminTransaction,
} from '@/lib/react-query/hooks'
import { formatDate, formatDateTime } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

type TransactionType = 'subscription' | 'credit_purchase' | 'verification' | 'refund' | 'withdrawal' | 'deposit'
type TransactionStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'refunded' | 'cancelled'
type UserType = 'student' | 'sponsor' | 'university' | 'admin'

// ============================================================================
// Helper Functions
// ============================================================================

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-NG', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

// Unused helper function - kept for potential future use
// function isToday(date: Date | string): boolean {
//   const d = typeof date === 'string' ? new Date(date) : date
//   const today = new Date()
//   return (
//     d.getDate() === today.getDate() &&
//     d.getMonth() === today.getMonth() &&
//     d.getFullYear() === today.getFullYear()
//   )
// }

// ============================================================================
// ============================================================================
// Configuration
// ============================================================================

const transactionTypeConfig: Record<TransactionType, { label: string; variant: Intent; icon: React.ReactNode }> = {
  subscription: { label: 'Subscription', variant: 'brand', icon: <SubscriptionIcon className="w-4 h-4" /> },
  credit_purchase: { label: 'Credit Purchase', variant: 'info', icon: <CreditIcon className="w-4 h-4" /> },
  verification: { label: 'Verification', variant: 'success', icon: <VerifyIcon className="w-4 h-4" /> },
  refund: { label: 'Refund', variant: 'warning', icon: <RefundIcon className="w-4 h-4" /> },
  withdrawal: { label: 'Withdrawal', variant: 'secondary', icon: <WithdrawalIcon className="w-4 h-4" /> },
  deposit: { label: 'Deposit', variant: 'primary', icon: <DepositIcon className="w-4 h-4" /> },
}

const statusConfig: Record<TransactionStatus, { label: string; variant: Intent }> = {
  pending: { label: 'Pending', variant: 'warning' },
  processing: { label: 'Processing', variant: 'info' },
  completed: { label: 'Completed', variant: 'success' },
  failed: { label: 'Failed', variant: 'danger' },
  refunded: { label: 'Refunded', variant: 'secondary' },
  cancelled: { label: 'Cancelled', variant: 'ghost' },
}

const userTypeConfig: Record<UserType, { label: string; variant: Intent }> = {
  student: { label: 'Student', variant: 'info' },
  sponsor: { label: 'Sponsor', variant: 'brand' },
  university: { label: 'University', variant: 'primary' },
  admin: { label: 'Admin', variant: 'warning' },
}

// ============================================================================
// Transaction Management Page
// ============================================================================

export default function AdminTransactionsPage() {
  const { success, error: showError } = useToast()
  const [filters, setFilters] = useState<AdminTransactionFilters>({
    type: undefined,
    status: undefined,
    userType: undefined,
    dateFrom: undefined,
    dateTo: undefined,
    search: undefined,
    page: 1,
    limit: 50,
    sortBy: 'createdAt',
    sortOrder: 'desc',
  })
  const [selectedTransaction, setSelectedTransaction] = useState<AdminTransaction | null>(null)
  const [refundModal, setRefundModal] = useState<{ open: boolean; transaction?: AdminTransaction }>({
    open: false,
  })
  const [refundReason, setRefundReason] = useState('')

  const { data: transactionsData, isLoading: transactionsLoading, error } = useAdminTransactions(filters)
  const { data: stats, isLoading: statsLoading } = useAdminTransactionStats()
  const refundMutation = useRefundTransaction()

  const transactions = useMemo(() => transactionsData?.items ?? [], [transactionsData?.items])
  const filteredTransactions = transactions // API handles filtering

  // Stats cards
  const statItems: StatItem[] = useMemo(() => {
    if (!stats) return []

    return [
      {
        label: 'Total Transactions',
        value: stats.totalTransactions.toLocaleString(),
        icon: <TransactionIcon className="w-5 h-5" />,
      },
      {
        label: 'Total Volume',
        value: formatCurrency(stats.totalVolume),
        icon: <VolumeIcon className="w-5 h-5" />,
      },
      {
        label: 'Success Rate',
        value: `${stats.successRate.toFixed(1)}%`,
        icon: <SuccessIcon className="w-5 h-5" />,
        change: stats.successRate >= 95 ? { value: 2, type: 'increase' } : undefined,
      },
      {
        label: 'Pending',
        value: stats.pendingCount.toString(),
        icon: <PendingIcon className="w-5 h-5" />,
      },
    ]
  }, [stats])

  // Handle refund
  const handleRefund = useCallback(async () => {
    if (!refundModal.transaction) return

    try {
      await refundMutation.mutateAsync({
        transactionId: refundModal.transaction.id,
        reason: refundReason,
      })
      success('Refund issued', `Transaction ${refundModal.transaction.reference} has been refunded`)
      setRefundModal({ open: false })
      setRefundReason('')
    } catch (err) {
      showError('Refund failed', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }, [refundModal.transaction, refundReason, refundMutation, success, showError])

  // Handle export
  const handleExport = useCallback(() => {
    // TODO: Implement export functionality
    const data = 'id,reference,type,amount,status,date\n' +
      transactions.map((t) => `${t.id},${t.reference},${t.type},${t.amount},${t.status},${t.createdAt}`).join('\n')
    const blob = new Blob([data], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `transactions-${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, [transactions])

  // Table columns
  const columns: ColumnDef<AdminTransaction>[] = [
    {
      id: 'reference',
      header: 'Reference',
      cell: ({ row }) => (
        <div>
          <p className="text-label-sm text-fg font-mono">{row.reference}</p>
          <p className="text-body-xs text-fg-muted">{row.id}</p>
        </div>
      ),
      sortable: true,
    },
    {
      id: 'type',
      header: 'Type',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded bg-surface-tertiary text-fg-muted">
            {transactionTypeConfig[row.type as TransactionType]?.icon}
          </span>
          <span className="text-body-sm text-fg">
            {transactionTypeConfig[row.type as TransactionType]?.label}
          </span>
        </div>
      ),
      sortable: true,
    },
    {
      id: 'user',
      header: 'User',
      cell: ({ row }) => (
        <div>
          <p className="text-label-sm text-fg">{row.userName}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <p className="text-body-xs text-fg-muted">{row.userEmail}</p>
            <Badge variant={userTypeConfig[row.userType as UserType]?.variant} size="sm">
              {userTypeConfig[row.userType as UserType]?.label}
            </Badge>
          </div>
        </div>
      ),
      sortable: true,
    },
    {
      id: 'amount',
      header: 'Amount',
      cell: ({ row }) => (
        <span
          className={`text-label-sm font-medium ${
            row.amount < 0 ? 'text-error' : 'text-fg'
          }`}
        >
          {row.amount < 0 ? '-' : ''}
          {formatCurrency(Math.abs(row.amount))}
        </span>
      ),
      sortable: true,
      align: 'right',
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={statusConfig[row.status as TransactionStatus]?.variant} size="sm" dot>
          {statusConfig[row.status as TransactionStatus]?.label}
        </Badge>
      ),
      sortable: true,
    },
    {
      id: 'date',
      header: 'Date',
      cell: ({ row }) => (
        <div className="text-right">
          <p className="text-body-sm text-fg">{formatDate(new Date(row.createdAt))}</p>
          <p className="text-body-xs text-fg-muted">{formatTime(row.createdAt)}</p>
        </div>
      ),
      sortable: true,
      align: 'right',
    },
  ]

  // Row actions
  const rowActions: RowAction<AdminTransaction>[] = [
    {
      id: 'view',
      label: 'View Details',
      onClick: (transaction) => setSelectedTransaction(transaction),
    },
    {
      id: 'refund',
      label: 'Issue Refund',
      onClick: (transaction) => setRefundModal({ open: true, transaction }),
      hidden: (transaction) =>
        transaction.status !== 'completed' ||
        transaction.type === 'refund' ||
        transaction.amount < 0,
      variant: 'danger',
    },
  ]

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <AlertIcon className="w-12 h-12 text-error mb-4" />
        <h2 className="text-heading-md text-fg mb-2">Error Loading Transactions</h2>
        <p className="text-body-md text-fg-muted">
          {error instanceof Error ? error.message : 'An unexpected error occurred'}
        </p>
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
              Transaction <span className="text-brand">Management</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              View and manage all platform transactions
            </p>
          </div>

          <Button
            variant="secondary"
            size="md"
            onClick={handleExport}
          >
            <ExportIcon className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        {statsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-5 bg-surface rounded-xl border border-border-light shadow-card">
                <div className="space-y-3">
                  <div className="h-4 w-24 bg-surface-tertiary rounded animate-skeleton" />
                  <div className="h-8 w-32 bg-surface-tertiary rounded animate-skeleton" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <StatsGrid stats={statItems} columns={4} />
        )}
      </section>

      {/* Filters */}
      <section
        className="bg-surface rounded-xl border border-border-light shadow-card p-4 animate-fade-up"
        style={{ animationDelay: '100ms' }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          {/* Search */}
          <div className="lg:col-span-2">
            <Input
              placeholder="Search by reference, user..."
              value={filters.search || ''}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value || undefined }))}
              startIcon={<SearchIcon className="w-4 h-4" />}
              aria-label="Search transactions"
            />
          </div>

          {/* Type Filter */}
          <div>
            <label htmlFor="type-filter" className="sr-only">
              Transaction Type
            </label>
            <select
              id="type-filter"
              value={filters.type}
              onChange={(e) =>
                setFilters((f) => ({ ...f, type: e.target.value === 'all' ? undefined : e.target.value }))
              }
              className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Types</option>
              <option value="subscription">Subscription</option>
              <option value="credit_purchase">Credit Purchase</option>
              <option value="verification">Verification</option>
              <option value="refund">Refund</option>
              <option value="withdrawal">Withdrawal</option>
              <option value="deposit">Deposit</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label htmlFor="status-filter" className="sr-only">
              Status
            </label>
            <select
              id="status-filter"
              value={filters.status}
              onChange={(e) =>
                setFilters((f) => ({ ...f, status: e.target.value === 'all' ? undefined : e.target.value }))
              }
              className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Date From */}
          <div>
            <label htmlFor="date-from" className="sr-only">
              Date From
            </label>
            <input
              id="date-from"
              type="date"
              value={filters.dateFrom || ''}
              onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value || undefined }))}
              className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
              placeholder="From date"
            />
          </div>

          {/* Date To */}
          <div>
            <label htmlFor="date-to" className="sr-only">
              Date To
            </label>
            <input
              id="date-to"
              type="date"
              value={filters.dateTo || ''}
              onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value || undefined }))}
              className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
              placeholder="To date"
            />
          </div>
        </div>

        {/* Clear filters */}
        {(filters.type ||
          filters.status ||
          filters.userType ||
          filters.dateFrom ||
          filters.dateTo ||
          filters.search) && (
          <div className="mt-4 flex items-center gap-2">
            <span className="text-body-sm text-fg-muted">
              {filteredTransactions.length} of {transactionsData?.total ?? 0} transactions
            </span>
            <button
              type="button"
              onClick={() =>
                setFilters({
                  type: undefined,
                  status: undefined,
                  userType: undefined,
                  dateFrom: undefined,
                  dateTo: undefined,
                  search: undefined,
                  page: 1,
                  limit: 50,
                  sortBy: 'createdAt',
                  sortOrder: 'desc',
                })
              }
              className="text-label-sm text-brand hover:underline"
            >
              Clear all filters
            </button>
          </div>
        )}
      </section>

      {/* Transactions Table */}
      <section className="animate-fade-up" style={{ animationDelay: '150ms' }}>
        <DataTable
          data={filteredTransactions}
          columns={columns}
          getRowId={(row) => row.id}
          rowActions={rowActions}
          hoverable
          isLoading={transactionsLoading}
          emptyMessage="No transactions found matching your criteria"
          emptyIcon={<TransactionIcon className="w-12 h-12" />}
          onRowClick={(row) => setSelectedTransaction(row)}
        />

        {transactionsData && (
          <div className="mt-4 text-body-sm text-fg-muted">
            Showing {filteredTransactions.length} of {transactionsData.total} transactions
            {transactionsData.hasMore && ' (more available)'}
          </div>
        )}
      </section>

      {/* Transaction Detail Modal */}
      <Modal
        open={!!selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
        title="Transaction Details"
        size="lg"
      >
        {selectedTransaction && (
          <div className="space-y-6">
            {/* Transaction Info Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-label-xs text-fg-muted">Reference</p>
                <p className="text-body-md text-fg font-mono">
                  {selectedTransaction.reference}
                </p>
              </div>
              <div>
                <p className="text-label-xs text-fg-muted">Type</p>
                <div className="flex items-center gap-2 mt-1">
                  {transactionTypeConfig[selectedTransaction.type as TransactionType]?.icon}
                  <span className="text-body-md text-fg">
                    {transactionTypeConfig[selectedTransaction.type as TransactionType]?.label}
                  </span>
                </div>
              </div>
              <div>
                <p className="text-label-xs text-fg-muted">Amount</p>
                <p
                  className={`text-heading-md font-semibold ${
                    selectedTransaction.amount < 0 ? 'text-error' : 'text-fg'
                  }`}
                >
                  {formatCurrency(selectedTransaction.amount)}
                </p>
              </div>
              <div>
                <p className="text-label-xs text-fg-muted">Status</p>
                <Badge
                  variant={statusConfig[selectedTransaction.status as TransactionStatus]?.variant}
                  dot
                  className="mt-1"
                >
                  {statusConfig[selectedTransaction.status as TransactionStatus]?.label}
                </Badge>
              </div>
            </div>

            {/* User Info */}
            <div className="p-4 bg-surface-cream rounded-lg">
              <p className="text-label-xs text-fg-muted mb-2">User</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-brand-primary-subtle flex items-center justify-center">
                  <span className="text-label-sm text-brand font-semibold">
                    {selectedTransaction.userName
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)}
                  </span>
                </div>
                <div>
                  <p className="text-label-sm text-fg font-medium">
                    {selectedTransaction.userName}
                  </p>
                  <div className="flex items-center gap-2">
                    <p className="text-body-xs text-fg-muted">
                      {selectedTransaction.userEmail}
                    </p>
                    <Badge
                      variant={userTypeConfig[selectedTransaction.userType as UserType]?.variant}
                      size="sm"
                    >
                      {userTypeConfig[selectedTransaction.userType as UserType]?.label}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            {/* Additional Details */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-label-xs text-fg-muted">Description</p>
                <p className="text-body-md text-fg">{selectedTransaction.description}</p>
              </div>
              {selectedTransaction.paymentMethod && (
                <div>
                  <p className="text-label-xs text-fg-muted">Payment Method</p>
                  <p className="text-body-md text-fg">
                    {selectedTransaction.paymentMethod}
                  </p>
                </div>
              )}
              {selectedTransaction.gatewayReference && (
                <div>
                  <p className="text-label-xs text-fg-muted">Gateway Reference</p>
                  <p className="text-body-md text-fg font-mono text-sm">
                    {selectedTransaction.gatewayReference}
                  </p>
                </div>
              )}
              <div>
                <p className="text-label-xs text-fg-muted">Created</p>
                <p className="text-body-md text-fg">
                  {formatDateTime(new Date(selectedTransaction.createdAt))}
                </p>
              </div>
              {selectedTransaction.completedAt && (
                <div>
                  <p className="text-label-xs text-fg-muted">Completed</p>
                <p className="text-body-md text-fg">
                  {formatDateTime(new Date(selectedTransaction.completedAt))}
                </p>
                </div>
              )}
            </div>

            {/* Actions */}
            <ModalFooter>
              <Button variant="secondary" onClick={() => setSelectedTransaction(null)}>
                Close
              </Button>
              {selectedTransaction.status === 'completed' &&
                selectedTransaction.type !== 'refund' &&
                selectedTransaction.amount > 0 && (
                  <Button
                    variant="danger"
                    onClick={() => {
                      setSelectedTransaction(null)
                      setRefundModal({ open: true, transaction: selectedTransaction })
                    }}
                  >
                    Issue Refund
                  </Button>
                )}
            </ModalFooter>
          </div>
        )}
      </Modal>

      {/* Refund Modal */}
      <Modal
        open={refundModal.open}
        onClose={() => {
          setRefundModal({ open: false })
          setRefundReason('')
        }}
        title="Issue Refund"
        size="md"
      >
        {refundModal.transaction && (
          <div className="space-y-6">
            <div className="p-4 bg-warning-bg rounded-lg border border-warning/20">
              <p className="text-body-sm text-warning">
                You are about to refund{' '}
                <strong>{formatCurrency(refundModal.transaction.amount)}</strong> to{' '}
                <strong>{refundModal.transaction.userName}</strong>. This action cannot be
                undone.
              </p>
            </div>

            <div>
              <label htmlFor="refund-reason" className="text-label-sm text-fg font-medium mb-2 block">
                Refund Reason <span className="text-error">*</span>
              </label>
              <textarea
                id="refund-reason"
                rows={3}
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Enter the reason for this refund..."
                className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
                required
              />
            </div>

            <ModalFooter>
              <Button
                variant="secondary"
                onClick={() => {
                  setRefundModal({ open: false })
                  setRefundReason('')
                }}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleRefund}
                loading={refundMutation.isPending}
                disabled={!refundReason.trim()}
              >
                Confirm Refund
              </Button>
            </ModalFooter>
          </div>
        )}
      </Modal>
    </div>
  )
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

function TransactionIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
    </svg>
  )
}

function VolumeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
    </svg>
  )
}

function SuccessIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function PendingIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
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

function ExportIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
  )
}

function SubscriptionIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
    </svg>
  )
}

function CreditIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
    </svg>
  )
}

function VerifyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function RefundIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
    </svg>
  )
}

function WithdrawalIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
  )
}

function DepositIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
  )
}
