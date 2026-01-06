'use client'

/**
 * TransactionList Component
 *
 * Displays a list of transactions with filtering and pagination.
 */

import { useState } from 'react'
import { Badge } from '@/interface/components/ui'

// ============================================================================
// Types
// ============================================================================

export type TransactionType =
  | 'wallet_funding'
  | 'verification_fee'
  | 'document_fee'
  | 'subscription_payment'
  | 'refund'
  | 'credit_purchase'
  | 'credit_transfer'
  | 'bonus_credit'
  | 'promotional_credit'
  | 'adjustment'

export type TransactionStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'refunded'
  | 'expired'

export interface TransactionItem {
  id: string
  type: TransactionType
  status: TransactionStatus
  amountKobo: number
  description: string
  reference: string
  createdAt: string
  completedAt?: string
}

export interface TransactionListProps {
  transactions: TransactionItem[]
  isLoading?: boolean
  hasMore?: boolean
  onLoadMore?: () => void
  onTransactionClick?: (id: string) => void
  className?: string
}

// ============================================================================
// TransactionList Component
// ============================================================================

export function TransactionList({
  transactions,
  isLoading = false,
  hasMore = false,
  onLoadMore,
  onTransactionClick,
  className = '',
}: TransactionListProps) {
  const [filter, setFilter] = useState<TransactionType | 'all'>('all')

  const filteredTransactions = transactions.filter(
    (tx) => filter === 'all' || tx.type === filter
  )

  const transactionTypeFilters: { value: TransactionType | 'all'; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'wallet_funding', label: 'Top Up' },
    { value: 'verification_fee', label: 'Verification' },
    { value: 'refund', label: 'Refund' },
  ]

  return (
    <div className={className}>
      {/* Filter tabs */}
      <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-2">
        {transactionTypeFilters.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            className={`
              px-3 py-1.5 rounded-lg text-label-xs font-medium whitespace-nowrap
              transition-all duration-150
              ${
                filter === value
                  ? 'bg-brand text-white'
                  : 'bg-surface-tertiary text-fg-muted hover:text-fg'
              }
            `}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Transaction list */}
      <div className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden">
        {filteredTransactions.length === 0 ? (
          <div className="py-12 text-center">
            <EmptyIcon className="w-12 h-12 text-fg-placeholder mx-auto mb-3" />
            <p className="text-body-md text-fg-muted">No transactions found</p>
          </div>
        ) : (
          <ul className="divide-y divide-border-light">
            {filteredTransactions.map((transaction) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                onClick={() => onTransactionClick?.(transaction.id)}
              />
            ))}
          </ul>
        )}

        {/* Loading indicator */}
        {isLoading && (
          <div className="py-4 text-center">
            <LoadingSpinner className="w-6 h-6 text-brand mx-auto" />
          </div>
        )}

        {/* Load more button */}
        {hasMore && !isLoading && onLoadMore && (
          <div className="p-4 text-center border-t border-border-light">
            <button
              onClick={onLoadMore}
              className="text-label-sm text-brand hover:underline"
            >
              Load more transactions
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// TransactionRow Component
// ============================================================================

interface TransactionRowProps {
  transaction: TransactionItem
  onClick?: () => void
}

function TransactionRow({ transaction, onClick }: TransactionRowProps) {
  const config = getTransactionConfig(transaction.type)
  const isCredit = ['wallet_funding', 'refund', 'bonus_credit', 'promotional_credit'].includes(
    transaction.type
  )

  return (
    <li
      className={`
        px-5 py-4 flex items-center gap-4
        hover:bg-surface-hover transition-colors
        ${onClick ? 'cursor-pointer' : ''}
      `}
      onClick={onClick}
    >
      {/* Type icon */}
      <div
        className={`
          w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0
          ${isCredit ? 'bg-success-bg text-success' : 'bg-surface-tertiary text-fg-muted'}
        `}
      >
        {config.icon}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <p className="text-label-sm text-fg truncate">{transaction.description}</p>
        <div className="flex items-center gap-2 text-body-xs text-fg-muted">
          <span>{formatRelativeTime(new Date(transaction.createdAt))}</span>
          <span className="text-fg-placeholder">|</span>
          <span className="font-mono">{transaction.reference.slice(0, 12)}...</span>
        </div>
      </div>

      {/* Amount and status */}
      <div className="text-right flex-shrink-0">
        <p
          className={`text-label-md font-medium tabular-nums ${
            isCredit ? 'text-success' : 'text-fg'
          }`}
        >
          {isCredit ? '+' : '-'}
          {formatCurrency(transaction.amountKobo / 100)}
        </p>
        <Badge
          variant={getStatusVariant(transaction.status)}
          size="sm"
        >
          {transaction.status}
        </Badge>
      </div>
    </li>
  )
}

// ============================================================================
// Helpers
// ============================================================================

function getTransactionConfig(type: TransactionType): { label: string; icon: React.ReactNode } {
  switch (type) {
    case 'wallet_funding':
      return { label: 'Top Up', icon: <ArrowDownIcon className="w-4 h-4" /> }
    case 'verification_fee':
      return { label: 'Verification', icon: <CheckIcon className="w-4 h-4" /> }
    case 'document_fee':
      return { label: 'Document', icon: <DocumentIcon className="w-4 h-4" /> }
    case 'subscription_payment':
      return { label: 'Subscription', icon: <CreditCardIcon className="w-4 h-4" /> }
    case 'refund':
      return { label: 'Refund', icon: <RefundIcon className="w-4 h-4" /> }
    case 'credit_purchase':
      return { label: 'Purchase', icon: <ShoppingIcon className="w-4 h-4" /> }
    case 'credit_transfer':
      return { label: 'Transfer', icon: <TransferIcon className="w-4 h-4" /> }
    case 'bonus_credit':
    case 'promotional_credit':
      return { label: 'Bonus', icon: <GiftIcon className="w-4 h-4" /> }
    case 'adjustment':
      return { label: 'Adjustment', icon: <AdjustIcon className="w-4 h-4" /> }
    default:
      return { label: 'Transaction', icon: <CircleIcon className="w-4 h-4" /> }
  }
}

function getStatusVariant(
  status: TransactionStatus
): 'success' | 'warning' | 'danger' | 'secondary' {
  switch (status) {
    case 'completed':
      return 'success'
    case 'pending':
    case 'processing':
      return 'warning'
    case 'failed':
    case 'cancelled':
    case 'expired':
      return 'danger'
    case 'refunded':
      return 'secondary'
    default:
      return 'secondary'
  }
}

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

function ArrowDownIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 13.5L12 21m0 0l-7.5-7.5M12 21V3" />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function CreditCardIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
    </svg>
  )
}

function RefundIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
    </svg>
  )
}

function ShoppingIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
    </svg>
  )
}

function TransferIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
    </svg>
  )
}

function GiftIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 11.25v8.25a1.5 1.5 0 01-1.5 1.5H5.25a1.5 1.5 0 01-1.5-1.5v-8.25M12 4.875A2.625 2.625 0 109.375 7.5H12m0-2.625V7.5m0-2.625A2.625 2.625 0 1114.625 7.5H12m0 0V21m-8.625-9.75h18c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125h-18c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
    </svg>
  )
}

function AdjustIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
    </svg>
  )
}

function CircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <circle cx="12" cy="12" r="9" />
    </svg>
  )
}

function EmptyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
    </svg>
  )
}

function LoadingSpinner({ className }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  )
}

export default TransactionList
