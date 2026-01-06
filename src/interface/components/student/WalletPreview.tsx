'use client'

/**
 * WalletPreview Component
 *
 * Dashboard widget showing wallet balance and last 3 transactions.
 * Links to full wallet page for detailed view.
 */

import Link from 'next/link'

// ============================================================================
// Types
// ============================================================================

export type TransactionType = 'credit' | 'debit' | 'refund'

export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  description: string
  timestamp: Date
}

export interface WalletPreviewProps {
  balance: number
  pendingBalance?: number
  transactions: Transaction[]
  walletHref?: string
  onTopUp?: () => void
  className?: string
  style?: React.CSSProperties
}

// ============================================================================
// WalletPreview Component
// ============================================================================

export function WalletPreview({
  balance,
  pendingBalance = 0,
  transactions,
  walletHref = '/student/wallet',
  onTopUp,
  className = '',
  style,
}: WalletPreviewProps) {
  const recentTransactions = transactions.slice(0, 3)

  return (
    <article
      className={`
        relative overflow-hidden
        bg-surface rounded-xl
        border border-border-light
        shadow-card
        ${className}
      `}
      style={style}
    >
      {/* Balance header */}
      <div className="p-5 pb-4">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-label-sm text-fg-muted mb-1">Available Balance</p>
            <p className="text-display-md text-fg font-semibold tabular-nums">
              {formatCurrency(balance)}
            </p>
            {pendingBalance > 0 && (
              <p className="text-body-sm text-fg-muted mt-1">
                <span className="text-warning">{formatCurrency(pendingBalance)}</span> pending
              </p>
            )}
          </div>

          {/* Wallet icon */}
          <div className="w-12 h-12 rounded-xl bg-brand-primary-subtle flex items-center justify-center">
            <WalletIcon className="w-6 h-6 text-brand" />
          </div>
        </div>

        {/* Top up button */}
        {onTopUp && (
          <button
            onClick={onTopUp}
            className="
              w-full py-2.5
              bg-brand hover:bg-brand-hover
              text-white text-label-md font-medium
              rounded-lg
              transition-colors duration-150
              flex items-center justify-center gap-2
            "
          >
            <PlusIcon className="w-4 h-4" />
            Top Up Wallet
          </button>
        )}
      </div>

      {/* Recent transactions */}
      <div className="border-t border-border-light">
        <div className="px-5 py-3 flex items-center justify-between">
          <h4 className="text-label-sm text-fg-muted">Recent Transactions</h4>
          <Link
            href={walletHref}
            className="text-label-sm text-brand hover:underline"
          >
            View all
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="px-5 pb-5 text-center">
            <p className="text-body-sm text-fg-muted">No transactions yet</p>
          </div>
        ) : (
          <ul className="divide-y divide-border-light">
            {recentTransactions.map((tx) => (
              <TransactionRow key={tx.id} transaction={tx} />
            ))}
          </ul>
        )}
      </div>
    </article>
  )
}

// ============================================================================
// Transaction Row
// ============================================================================

function TransactionRow({ transaction }: { transaction: Transaction }) {
  const isCredit = transaction.type === 'credit' || transaction.type === 'refund'

  return (
    <li className="px-5 py-3 flex items-center gap-3 hover:bg-surface-hover transition-colors">
      {/* Type icon */}
      <div
        className={`
          w-8 h-8 rounded-lg flex items-center justify-center
          ${isCredit ? 'bg-success-bg' : 'bg-surface-tertiary'}
        `}
      >
        {isCredit ? (
          <ArrowDownIcon className="w-4 h-4 text-success" />
        ) : (
          <ArrowUpIcon className="w-4 h-4 text-fg-muted" />
        )}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <p className="text-label-sm text-fg truncate">{transaction.description}</p>
        <p className="text-body-xs text-fg-placeholder">
          {formatRelativeTime(transaction.timestamp)}
        </p>
      </div>

      {/* Amount */}
      <span
        className={`
          text-label-md font-medium tabular-nums
          ${isCredit ? 'text-success' : 'text-fg'}
        `}
      >
        {isCredit ? '+' : '-'}{formatCurrency(transaction.amount)}
      </span>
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

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })
}

// ============================================================================
// Icons
// ============================================================================

function WalletIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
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

export default WalletPreview
