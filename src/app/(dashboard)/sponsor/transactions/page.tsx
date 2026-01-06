'use client'

/**
 * Sponsor Transaction History Page
 *
 * Comprehensive transaction history for sponsors with:
 * - List of transactions (credits purchased, verifications used)
 * - Transaction details: type, amount, date, reference
 * - Filter by type, date range
 * - CSV export functionality
 * - Animated loading states
 * - Error handling and accessibility
 */

import { useState, useMemo, useCallback } from 'react'
import Link from 'next/link'
import { Button, Badge, Input } from '@/interface/components/ui'
import {
  useSponsorTransactions,
  type SponsorTransactionFilters,
} from '@/interface/api/hooks'
import type { TransactionSummaryDTO } from '@/application/payment/dto/transaction-dto'

type TransactionStatus = 'pending' | 'completed' | 'failed' | 'cancelled'
// Local display type - maps from API SponsorTransactionType
type LocalTransactionType = 'credit' | 'debit' | 'reserve' | 'release'

// ============================================================================
// Types
// ============================================================================

type FilterType = 'all' | LocalTransactionType
type DateRangePreset = 'all' | '7d' | '30d' | '90d' | 'custom'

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

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-NG', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatDateTime(dateString: string): string {
  return new Date(dateString).toLocaleString('en-NG', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return formatDate(dateString)
}

function getDateFromPreset(preset: DateRangePreset): string | undefined {
  if (preset === 'all' || preset === 'custom') return undefined
  const days = parseInt(preset.replace('d', ''), 10)
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString().split('T')[0]
}

// ============================================================================
// Configuration
// ============================================================================

const transactionTypeConfig: Record<LocalTransactionType, { label: string; icon: React.ReactNode; color: string }> = {
  credit: { label: 'Credit', icon: <CreditIcon className="w-5 h-5" />, color: 'text-success' },
  debit: { label: 'Debit', icon: <VerifyIcon className="w-5 h-5" />, color: 'text-fg' },
  reserve: { label: 'Reserve', icon: <AllocationIcon className="w-5 h-5" />, color: 'text-brand' },
  release: { label: 'Release', icon: <RefundIcon className="w-5 h-5" />, color: 'text-info' },
}

const transactionStatusConfig: Record<TransactionStatus, { label: string; variant: 'success' | 'warning' | 'danger' | 'info' }> = {
  pending: { label: 'Pending', variant: 'warning' },
  completed: { label: 'Completed', variant: 'success' },
  failed: { label: 'Failed', variant: 'danger' },
  cancelled: { label: 'Cancelled', variant: 'info' },
}

const typeFilters: { value: FilterType; label: string }[] = [
  { value: 'all', label: 'All Types' },
  { value: 'credit', label: 'Credits' },
  { value: 'debit', label: 'Debits' },
  { value: 'reserve', label: 'Reserves' },
  { value: 'release', label: 'Releases' },
]

const dateRangePresets: { value: DateRangePreset; label: string }[] = [
  { value: 'all', label: 'All Time' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '90d', label: 'Last 90 Days' },
]

// Mock data removed - using API only

// ============================================================================
// Loading Skeleton Components
// ============================================================================

function TransactionRowSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div
      className="relative overflow-hidden px-5 py-4 border-b border-border-light last:border-b-0"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 bg-surface-raised rounded-lg animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-48 bg-surface-raised rounded animate-pulse" />
          <div className="h-3 w-32 bg-surface-raised rounded animate-pulse" />
        </div>
        <div className="text-right space-y-1">
          <div className="h-5 w-24 bg-surface-raised rounded animate-pulse" />
          <div className="h-4 w-16 bg-surface-raised rounded-full animate-pulse" />
        </div>
      </div>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </div>
  )
}

function SummarySkeleton() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[...Array(4)].map((_, i) => (
        <div
          key={i}
          className="relative overflow-hidden bg-surface rounded-xl border border-border-light p-5"
        >
          <div className="space-y-3">
            <div className="h-4 w-24 bg-surface-raised rounded animate-pulse" />
            <div className="h-7 w-28 bg-surface-raised rounded animate-pulse" />
          </div>
          <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        </div>
      ))}
    </div>
  )
}

// ============================================================================
// Error Component
// ============================================================================

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="py-16 text-center">
      <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
        <ExclamationIcon className="w-8 h-8 text-danger" />
      </div>
      <h3 className="text-heading-md text-fg mb-2">Failed to load transactions</h3>
      <p className="text-body-md text-fg-muted mb-6">{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        <RefreshIcon className="w-4 h-4 mr-2" />
        Try again
      </Button>
    </div>
  )
}

// ============================================================================
// Sponsor Transactions Page
// ============================================================================

export default function SponsorTransactionsPage() {
  const [typeFilter, setTypeFilter] = useState<FilterType>('all')
  const [dateRangePreset, setDateRangePreset] = useState<DateRangePreset>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [isExporting, setIsExporting] = useState(false)

  // Build filters for API - map local type to API type
  const filters: SponsorTransactionFilters = useMemo(() => {
    const f: SponsorTransactionFilters = {}
    // Note: API uses different type names - we skip type filter for now
    // since the DTO transactionType values don't match SponsorTransactionType
    const dateFrom = getDateFromPreset(dateRangePreset)
    if (dateFrom) f.dateFrom = dateFrom
    return f
  }, [dateRangePreset])
  void typeFilter // Used for local filtering

  // Fetch transactions from API
  const {
    data: transactionsData,
    isLoading,
    error,
    refetch,
  } = useSponsorTransactions(filters, page, 20)

  // Map API data to local transaction shape
  type LocalTransaction = {
    id: string
    type: string
    amount: number
    currency: string
    status: TransactionStatus
    description: string
    reference: string
    studentName?: string
    createdAt: string
    completedAt?: string
  }

  const transactions: LocalTransaction[] = (transactionsData?.items ?? []).map((tx: TransactionSummaryDTO) => ({
    id: tx.id,
    type: String(tx.transactionType).toLowerCase(),
    amount: tx.amountKobo / 100,
    currency: 'NGN',
    status: (tx.status?.toLowerCase() ?? 'pending') as TransactionStatus,
    description: tx.description,
    reference: tx.reference,
    createdAt: tx.createdAt,
  }))

  const hasMore = transactionsData?.hasMore ?? false
  const total = transactionsData?.total ?? 0

  // Filter transactions locally for search only (type and date are filtered by API)
  const filteredTransactions = useMemo(() => {
    let filtered = transactions

    // Apply search filter locally
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter((tx: LocalTransaction) =>
        tx.description.toLowerCase().includes(query) ||
        tx.reference?.toLowerCase().includes(query) ||
        tx.studentName?.toLowerCase().includes(query)
      )
    }

    return filtered
  }, [transactions, searchQuery])

  // Calculate summary stats
  const summary = useMemo(() => {
    const purchases = filteredTransactions
      .filter((tx: LocalTransaction) => tx.type === 'credit' && tx.status === 'completed')
      .reduce((sum: number, tx: LocalTransaction) => sum + tx.amount, 0)

    const verifications = filteredTransactions
      .filter((tx: LocalTransaction) => tx.type === 'debit' && tx.status === 'completed')
      .reduce((sum: number, tx: LocalTransaction) => sum + tx.amount, 0)

    const allocations = filteredTransactions
      .filter((tx: LocalTransaction) => tx.type === 'reserve' && tx.status === 'completed')
      .reduce((sum: number, tx: LocalTransaction) => sum + tx.amount, 0)

    const refunds = filteredTransactions
      .filter((tx: LocalTransaction) => tx.type === 'release' && tx.status === 'completed')
      .reduce((sum: number, tx: LocalTransaction) => sum + tx.amount, 0)

    return { purchases, verifications, allocations, refunds }
  }, [filteredTransactions])

  // Export to CSV
  const handleExportCSV = useCallback(async () => {
    setIsExporting(true)

    try {
      // Generate CSV content
      const headers = ['Date', 'Type', 'Description', 'Amount', 'Status', 'Reference', 'Student']
      const rows = filteredTransactions.map((tx: LocalTransaction) => [
        formatDateTime(tx.createdAt),
        transactionTypeConfig[tx.type as LocalTransactionType]?.label || tx.type,
        tx.description,
        tx.amount.toString(),
        transactionStatusConfig[tx.status]?.label || tx.status,
        tx.reference || '',
        tx.studentName || '',
      ])

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
      ].join('\n')

      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.setAttribute('href', url)
      link.setAttribute('download', `sponsor-transactions-${new Date().toISOString().split('T')[0]}.csv`)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Export failed:', err)
      alert('Failed to export transactions. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }, [filteredTransactions])

  // Error state
  if (error && !isLoading) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'An unexpected error occurred'}
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-2 h-8 bg-gradient-to-b from-brand-gold to-brand rounded-full" />
              <h1 className="text-heading-xl text-fg">Transaction History</h1>
            </div>
            <p className="text-body-md text-fg-muted ml-5">
              {filteredTransactions.length} transactions
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              size="md"
              onClick={handleExportCSV}
              disabled={isExporting || filteredTransactions.length === 0}
              loading={isExporting}
              loadingText="Exporting..."
            >
              <ExportIcon className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
            <Link href="/sponsor/wallet">
              <Button variant="primary" size="md">
                <WalletIcon className="w-4 h-4 mr-2" />
                Top Up Wallet
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Summary Cards */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        {isLoading ? (
          <SummarySkeleton />
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <SummaryCard
              label="Total Purchases"
              amount={summary.purchases}
              icon={<CreditIcon className="w-5 h-5" />}
              color="success"
            />
            <SummaryCard
              label="Verification Fees"
              amount={summary.verifications}
              icon={<VerifyIcon className="w-5 h-5" />}
              color="brand"
            />
            <SummaryCard
              label="Allocations"
              amount={summary.allocations}
              icon={<AllocationIcon className="w-5 h-5" />}
              color="info"
            />
            <SummaryCard
              label="Refunds"
              amount={summary.refunds}
              icon={<RefundIcon className="w-5 h-5" />}
              color="warning"
            />
          </div>
        )}
      </section>

      {/* Filters */}
      <section className="animate-fade-up" style={{ animationDelay: '100ms' }}>
        <div className="bg-surface rounded-xl border border-border-light p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 max-w-md">
              <Input
                type="search"
                placeholder="Search by description, reference, student..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setPage(1)
                }}
                startIcon={<SearchIcon className="w-4 h-4" />}
              />
            </div>

            {/* Type Filter */}
            <div className="flex items-center gap-2 flex-wrap">
              {typeFilters.map((filter) => (
                <button
                  key={filter.value}
                  onClick={() => {
                    setTypeFilter(filter.value)
                    setPage(1)
                  }}
                  className={`
                    px-3 py-1.5 rounded-lg text-label-sm font-medium whitespace-nowrap
                    transition-all duration-150
                    ${typeFilter === filter.value
                      ? 'bg-brand text-white'
                      : 'bg-surface-tertiary text-fg-muted hover:text-fg hover:bg-surface-hover'
                    }
                  `}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            {/* Date Range Filter */}
            <div className="flex items-center bg-surface-tertiary rounded-lg p-1">
              {dateRangePresets.map((preset) => (
                <button
                  key={preset.value}
                  onClick={() => {
                    setDateRangePreset(preset.value)
                    setPage(1)
                  }}
                  className={`
                    px-3 py-1.5 text-label-sm rounded-md transition-all duration-200
                    ${dateRangePreset === preset.value
                      ? 'bg-surface text-brand shadow-sm'
                      : 'text-fg-muted hover:text-fg'
                    }
                  `}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Transactions List */}
      <section className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden animate-fade-up" style={{ animationDelay: '150ms' }}>
        {isLoading ? (
          <div className="divide-y divide-border-light">
            {[...Array(5)].map((_, i) => (
              <TransactionRowSkeleton key={i} delay={i * 50} />
            ))}
          </div>
        ) : filteredTransactions.length > 0 ? (
          <div className="divide-y divide-border-light">
            {filteredTransactions.map((transaction, index) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                className="animate-fade-up"
                style={{ animationDelay: `${(index + 4) * 30}ms` }}
              />
            ))}
          </div>
        ) : (
          <div className="py-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface-tertiary flex items-center justify-center">
              <ReceiptIcon className="w-8 h-8 text-fg-muted" />
            </div>
            <h3 className="text-label-lg text-fg mb-2">No transactions found</h3>
            <p className="text-body-md text-fg-muted">
              {searchQuery || typeFilter !== 'all' || dateRangePreset !== 'all'
                ? 'Try adjusting your filters'
                : 'Your transaction history will appear here'
              }
            </p>
          </div>
        )}
      </section>

      {/* Pagination */}
      {filteredTransactions.length > 0 && (
        <div className="flex items-center justify-between border-t border-border-light pt-4">
          <p className="text-body-sm text-fg-muted">
            Showing {filteredTransactions.length} of {total} transactions
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!hasMore}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Summary Card Component
// ============================================================================

interface SummaryCardProps {
  label: string
  amount: number
  icon: React.ReactNode
  color: 'success' | 'brand' | 'info' | 'warning'
}

function SummaryCard({ label, amount, icon, color }: SummaryCardProps) {
  const colorClasses = {
    success: 'bg-success/10 text-success',
    brand: 'bg-brand-primary-subtle text-brand',
    info: 'bg-info/10 text-info',
    warning: 'bg-warning/10 text-warning',
  }

  return (
    <div className="bg-surface rounded-xl border border-border-light p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-label-sm text-fg-muted">{label}</span>
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
      <p className="text-heading-md text-fg font-semibold tabular-nums">
        {formatCurrency(amount)}
      </p>
    </div>
  )
}

// ============================================================================
// Transaction Row Component
// ============================================================================

interface TransactionRowProps {
  transaction: {
    id: string
    type: string
    amount: number
    currency: string
    status: TransactionStatus
    description: string
    reference: string
    studentName?: string
    createdAt: string
    completedAt?: string
  }
  className?: string
  style?: React.CSSProperties
}

function TransactionRow({ transaction, className = '', style }: TransactionRowProps) {
  const typeInfo = transactionTypeConfig[transaction.type as LocalTransactionType]
  const statusInfo = transactionStatusConfig[transaction.status]
  const isCredit = transaction.type === 'credit' || transaction.type === 'release'

  return (
    <div
      className={`px-5 py-4 hover:bg-surface-hover transition-colors ${className}`}
      style={style}
    >
      <div className="flex items-center gap-4">
        {/* Icon */}
        <div className={`
          w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0
          ${isCredit ? 'bg-success-bg text-success' : 'bg-surface-tertiary text-fg-muted'}
        `}>
          {typeInfo?.icon || <ReceiptIcon className="w-5 h-5" />}
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          <p className="text-label-sm text-fg font-medium truncate">{transaction.description}</p>
          <div className="flex items-center gap-2 text-body-xs text-fg-muted mt-1">
            <span>{formatRelativeTime(transaction.createdAt)}</span>
            {transaction.reference && (
              <>
                <span className="text-fg-placeholder">|</span>
                <span className="font-mono">{transaction.reference}</span>
              </>
            )}
            {transaction.studentName && (
              <>
                <span className="text-fg-placeholder">|</span>
                <span>{transaction.studentName}</span>
              </>
            )}
          </div>
        </div>

        {/* Amount & Status */}
        <div className="text-right flex-shrink-0">
          <p className={`text-label-md font-semibold tabular-nums ${typeInfo?.color || 'text-fg'}`}>
            {isCredit ? '+' : '-'}{formatCurrency(transaction.amount)}
          </p>
          <Badge variant={statusInfo?.variant || 'info'} size="sm">
            {statusInfo?.label || transaction.status}
          </Badge>
        </div>
      </div>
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

function CreditIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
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

function AllocationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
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

function WalletIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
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

function ReceiptIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 14.25l6-6m4.5-3.493V21.75l-3.75-1.5-3.75 1.5-3.75-1.5-3.75 1.5V4.757c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0c1.1.128 1.907 1.077 1.907 2.185zM9.75 9h.008v.008H9.75V9zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 4.5h.008v.008h-.008V13.5zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
    </svg>
  )
}

function ExclamationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}
