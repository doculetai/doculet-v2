'use client'

/**
 * Wallet Page
 *
 * Full wallet management with:
 * - Balance overview
 * - Transaction history
 * - Top-up functionality
 * - Filtering and search
 */

import { useState, useMemo } from 'react'
import { Button, Badge } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import { formatDateTime } from '@/lib/utils'
import {
  useWalletBalance,
  useTransactions,
  useFundWallet,
  type TransactionSummaryDTO,
} from '@/lib/react-query/hooks/index'

// ============================================================================
// Types
// ============================================================================

// Transaction type value - matches domain value object
type TransactionTypeValue = 'credit' | 'debit' | 'reserve' | 'release'

// Filter type for API calls
type TransactionFilters = {
  type?: TransactionTypeValue
}

type FilterType = 'all' | TransactionTypeValue

// ============================================================================
// Wallet Page Component
// ============================================================================

export default function WalletPage() {
  const [typeFilter, setTypeFilter] = useState<FilterType>('all')
  const [showTopUpModal, setShowTopUpModal] = useState(false)
  const [topUpAmount, setTopUpAmount] = useState('')
  const [page, setPage] = useState(1)

  // Build filters for API
  const filters: TransactionFilters = useMemo(() => {
    const f: TransactionFilters = {}
    if (typeFilter !== 'all') f.type = typeFilter
    return f
  }, [typeFilter])

  // Fetch wallet data from API
  const { data: balance, isLoading: balanceLoading, error: balanceError } = useWalletBalance()
  const { data: transactionsData, isLoading: txLoading, error: txError } = useTransactions(filters, page, 20)
  const fundWallet = useFundWallet()

  const transactions = useMemo(() => transactionsData?.items ?? [], [transactionsData?.items])
  const hasMore = transactionsData?.hasMore ?? false

  // Calculate monthly stats from transactions
  const monthlyStats = useMemo(() => {
    if (!transactions.length) return { credits: 0, debits: 0 }

    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const thisMonthTxns = transactions.filter((t) => new Date(t.createdAt) >= startOfMonth)

    return {
      credits: thisMonthTxns
        .filter((t) => t.transactionType === 'credit')
        .reduce((sum, t) => sum + t.amountKobo, 0) / 100,
      debits: thisMonthTxns
        .filter((t) => t.transactionType === 'debit')
        .reduce((sum, t) => sum + t.amountKobo, 0) / 100,
    }
  }, [transactions])

  const quickAmounts = [5000, 10000, 20000, 50000]

  // Handle top-up
  const handleTopUp = async () => {
    const amount = parseInt(topUpAmount)
    if (amount < 1000) return

    try {
      const result = await fundWallet.mutateAsync({
        amount,
        paymentMethod: 'card',
        callbackUrl: window.location.href,
      })
      // Redirect to Paystack payment page
      window.location.href = result.authorizationUrl
    } catch (err) {
      console.error('Failed to initialize payment:', err)
    }
  }

  // Loading state
  const isLoading = balanceLoading || txLoading
  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* Header skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="h-8 w-32 bg-surface-raised rounded animate-pulse" />
            <div className="h-5 w-48 bg-surface-raised rounded animate-pulse mt-2" />
          </div>
          <div className="h-10 w-36 bg-surface-raised rounded animate-pulse" />
        </div>
        {/* Balance cards skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 h-40 bg-surface-raised rounded-xl animate-pulse" />
          <div className="h-40 bg-surface-raised rounded-xl animate-pulse" />
        </div>
        {/* Transactions skeleton */}
        <div className="bg-surface rounded-xl border border-border-light p-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-surface-raised rounded animate-pulse mb-4" />
          ))}
        </div>
      </div>
    )
  }

  // Error state
  if (balanceError || txError) {
    return (
      <div className="py-16 text-center">
        <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <ExclamationIcon className="w-8 h-8 text-danger" />
        </div>
        <h3 className="text-heading-md text-fg mb-2">Failed to load wallet</h3>
        <p className="text-body-md text-fg-muted mb-6">
          {(balanceError || txError) instanceof Error
            ? (balanceError || txError)?.message
            : 'An unexpected error occurred'}
        </p>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl text-fg">Wallet</h1>
          <p className="text-body-md text-fg-muted mt-1">
            Manage your verification credits
          </p>
        </div>
        <Button variant="primary" size="lg" onClick={() => setShowTopUpModal(true)}>
          <PlusIcon className="w-4 h-4 mr-2" />
          Top Up Wallet
        </Button>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Main Balance Card */}
        <div className="md:col-span-2 bg-gradient-to-br from-brand to-brand-hover rounded-xl p-6 text-white">
          <p className="text-white/70 text-label-sm mb-2">Available Balance</p>
          <p className="text-display-lg font-bold tabular-nums mb-4">
            {balance?.available?.formatted ?? '₦0'}
          </p>
          <div className="flex items-center gap-6 text-white/80 text-body-sm">
            {(balance?.reserved?.kobo ?? 0) > 0 && (
              <span>
                {balance?.reserved?.formatted ?? '₦0'} reserved
              </span>
            )}
            <span>
              Total: {balance?.total?.formatted ?? '₦0'}
            </span>
          </div>
        </div>

        {/* Monthly Stats */}
        <div className="bg-surface rounded-xl border border-border-light shadow-card p-5">
          <p className="text-label-sm text-fg-muted mb-4">This Month</p>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-body-sm text-fg-muted">Credits</span>
              <span className="text-label-md text-success font-medium">
                +{formatCurrency(monthlyStats.credits)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-body-sm text-fg-muted">Debits</span>
              <span className="text-label-md text-fg font-medium">
                -{formatCurrency(monthlyStats.debits)}
              </span>
            </div>
            <div className="h-px bg-border-light" />
            <div className="flex items-center justify-between">
              <span className="text-body-sm text-fg-muted">Net</span>
              <span className={`text-label-md font-medium ${monthlyStats.credits - monthlyStats.debits >= 0 ? 'text-success' : 'text-error'}`}>
                {monthlyStats.credits - monthlyStats.debits >= 0 ? '+' : ''}
                {formatCurrency(monthlyStats.credits - monthlyStats.debits)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Transactions Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-heading-md text-fg">Transaction History</h2>

          {/* Filter Tabs */}
          <div className="flex rounded-lg border border-border-light overflow-hidden">
            {(['all', 'credit', 'debit'] as FilterType[]).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setTypeFilter(type)
                  setPage(1)
                }}
                className={`
                  px-4 py-2 text-label-sm font-medium capitalize
                  transition-colors
                  ${typeFilter === type
                    ? 'bg-brand text-white'
                    : 'bg-surface text-fg-muted hover:bg-surface-hover'
                  }
                `}
              >
                {type === 'all' ? 'All' : type}
              </button>
            ))}
          </div>
        </div>

        {/* Transactions List */}
        {transactions.length > 0 ? (
          <>
            <div className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden">
              <ul className="divide-y divide-border-light">
                {transactions.map((transaction, index) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    index={index}
                  />
                ))}
              </ul>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between mt-4">
              <p className="text-body-sm text-fg-muted">
                Showing {transactions.length} of {transactionsData?.total ?? 0} transactions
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
          </>
        ) : (
          <EmptyState
            variant="wallet"
            actionLabel="Top up your wallet"
            onAction={() => setShowTopUpModal(true)}
          />
        )}
      </section>

      {/* Top Up Modal */}
      {showTopUpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-surface rounded-xl shadow-xl p-6 max-w-md w-full animate-fade-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-heading-md text-fg">Top Up Wallet</h2>
              <button
                type="button"
                onClick={() => setShowTopUpModal(false)}
                className="p-2 rounded-lg hover:bg-surface-hover transition-colors"
              >
                <XIcon className="w-5 h-5 text-fg-muted" />
              </button>
            </div>

            {/* Amount Input */}
            <div className="mb-6">
              <label htmlFor="amount" className="block text-label-sm text-fg mb-2">
                Amount
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-muted">
                  ₦
                </span>
                <input
                  id="amount"
                  type="text"
                  inputMode="numeric"
                  value={topUpAmount}
                  onChange={(e) => setTopUpAmount(e.target.value.replace(/\D/g, ''))}
                  placeholder="0"
                  className="
                    w-full pl-8 pr-4 py-3
                    bg-surface text-fg text-heading-md font-medium
                    border border-border-light rounded-xl
                    placeholder:text-fg-placeholder
                    focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
                    transition-colors
                    tabular-nums
                  "
                />
              </div>
            </div>

            {/* Quick Amounts */}
            <div className="mb-6">
              <p className="text-label-sm text-fg-muted mb-3">Quick select</p>
              <div className="grid grid-cols-4 gap-2">
                {quickAmounts.map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => setTopUpAmount(amount.toString())}
                    className={`
                      py-2 rounded-lg text-label-sm font-medium
                      transition-colors
                      ${topUpAmount === amount.toString()
                        ? 'bg-brand text-white'
                        : 'bg-surface-tertiary text-fg hover:bg-surface-hover'
                      }
                    `}
                  >
                    {formatCurrency(amount)}
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Methods */}
            <div className="mb-6">
              <p className="text-label-sm text-fg-muted mb-3">Payment method</p>
              <div className="space-y-2">
                <label className="flex items-center gap-3 p-3 rounded-lg border border-brand bg-brand-primary-subtle cursor-pointer">
                  <input type="radio" name="payment" defaultChecked className="text-brand" />
                  <span className="text-label-md text-fg">Paystack</span>
                  <span className="ml-auto text-body-sm text-fg-muted">Card, Bank Transfer</span>
                </label>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setShowTopUpModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                disabled={!topUpAmount || parseInt(topUpAmount) < 1000 || fundWallet.isPending}
                onClick={handleTopUp}
              >
                {fundWallet.isPending ? 'Processing...' : 'Continue'}
              </Button>
            </div>

            <p className="text-body-xs text-fg-muted text-center mt-4">
              Minimum top-up amount is ₦1,000
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Transaction Row Component
// ============================================================================

interface TransactionRowProps {
  transaction: TransactionSummaryDTO
  index: number
}

function TransactionRow({ transaction, index }: TransactionRowProps) {
  const isCredit = transaction.transactionType === 'credit'

  return (
    <li
      className="p-4 hover:bg-surface-hover transition-colors animate-fade-up"
      style={{ animationDelay: `${index * 30}ms` }}
    >
      <div className="flex items-center gap-4">
        {/* Icon */}
        <div
          className={`
            w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0
            ${isCredit ? 'bg-success-bg' : 'bg-surface-tertiary'}
          `}
        >
          {isCredit ? (
            <ArrowDownIcon className="w-5 h-5 text-success" />
          ) : (
            <ArrowUpIcon className="w-5 h-5 text-fg-muted" />
          )}
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <p className="text-label-md text-fg truncate">{transaction.description}</p>
          </div>
          <div className="flex items-center gap-2 text-body-sm text-fg-muted">
            <span>{formatDateTime(transaction.createdAt)}</span>
            {transaction.reference && (
              <>
                <span>·</span>
                <span className="truncate">{transaction.reference}</span>
              </>
            )}
          </div>
        </div>

        {/* Amount */}
        <div className="text-right flex-shrink-0">
          <p
            className={`
              text-label-lg font-semibold tabular-nums
              ${isCredit ? 'text-success' : 'text-fg'}
            `}
          >
            {isCredit ? '+' : '-'}{transaction.amountFormatted}
          </p>
          <p className="text-body-xs text-fg-placeholder capitalize">
            {transaction.status}
          </p>
        </div>
      </div>
    </li>
  )
}

// ============================================================================
// Helpers
// ============================================================================

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}


// ============================================================================
// Icons
// ============================================================================

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  )
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

function ArrowDownIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 13.5L12 21m0 0l-7.5-7.5M12 21V3" />
    </svg>
  )
}

function ArrowUpIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" />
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
