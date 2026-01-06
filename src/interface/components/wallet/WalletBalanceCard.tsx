'use client'

/**
 * WalletBalanceCard Component
 *
 * Displays wallet balance with available/reserved breakdown.
 * Includes free verification quota status.
 */

import { useState } from 'react'
import { Button } from '@/interface/components/ui'

// ============================================================================
// Types
// ============================================================================

export interface WalletBalanceData {
  availableKobo: number
  reservedKobo: number
  totalKobo: number
  freeVerificationsRemaining: number
  freeVerificationsMax: number
  quotaPeriodEnd: string
  isFrozen: boolean
  frozenReason?: string
}

export interface WalletBalanceCardProps {
  data: WalletBalanceData
  onTopUp?: () => void
  className?: string
}

// ============================================================================
// WalletBalanceCard Component
// ============================================================================

export function WalletBalanceCard({
  data,
  onTopUp,
  className = '',
}: WalletBalanceCardProps) {
  const [showDetails, setShowDetails] = useState(false)

  const freeQuotaPercentage = Math.round(
    (data.freeVerificationsRemaining / data.freeVerificationsMax) * 100
  )

  // Use useState with lazy initializer to capture current time once on mount
  // This avoids impure Date.now() calls during render
  const [mountTime] = useState(() => Date.now())
  const quotaDaysRemaining = Math.ceil(
    (new Date(data.quotaPeriodEnd).getTime() - mountTime) / (1000 * 60 * 60 * 24)
  )

  return (
    <article
      className={`
        relative overflow-hidden
        bg-gradient-to-br from-brand to-brand-hover
        rounded-2xl shadow-lg
        text-white
        ${className}
      `}
    >
      {/* Frozen overlay */}
      {data.isFrozen && (
        <div className="absolute inset-0 bg-fg/80 flex items-center justify-center z-10">
          <div className="text-center p-4">
            <LockIcon className="w-8 h-8 mx-auto mb-2" />
            <p className="text-label-md font-medium">Wallet Frozen</p>
            <p className="text-body-sm opacity-80">{data.frozenReason || 'Contact support'}</p>
          </div>
        </div>
      )}

      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10">
        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <pattern id="wallet-pattern" x="0" y="0" width="10" height="10" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="currentColor" />
          </pattern>
          <rect width="100%" height="100%" fill="url(#wallet-pattern)" />
        </svg>
      </div>

      <div className="relative p-6">
        {/* Balance header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <p className="text-label-sm text-white/70 mb-1">Available Balance</p>
            <p className="text-display-lg font-bold tabular-nums">
              {formatCurrency(data.availableKobo / 100)}
            </p>
          </div>

          <div className="w-14 h-14 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
            <WalletIcon className="w-7 h-7" />
          </div>
        </div>

        {/* Balance details toggle */}
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="flex items-center gap-1 text-label-sm text-white/70 hover:text-white transition-colors mb-4"
        >
          {showDetails ? 'Hide' : 'Show'} details
          <ChevronIcon className={`w-4 h-4 transition-transform ${showDetails ? 'rotate-180' : ''}`} />
        </button>

        {/* Collapsible details */}
        {showDetails && (
          <div className="grid grid-cols-2 gap-4 mb-6 animate-fade-in">
            <div className="bg-white/10 rounded-lg p-3">
              <p className="text-body-xs text-white/60 mb-0.5">Reserved</p>
              <p className="text-label-md font-semibold tabular-nums">
                {formatCurrency(data.reservedKobo / 100)}
              </p>
            </div>
            <div className="bg-white/10 rounded-lg p-3">
              <p className="text-body-xs text-white/60 mb-0.5">Total</p>
              <p className="text-label-md font-semibold tabular-nums">
                {formatCurrency(data.totalKobo / 100)}
              </p>
            </div>
          </div>
        )}

        {/* Free verification quota */}
        <div className="bg-white/10 rounded-xl p-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <GiftIcon className="w-4 h-4 text-white/70" />
              <span className="text-label-sm">Free Verifications</span>
            </div>
            <span className="text-label-md font-semibold">
              {data.freeVerificationsRemaining}/{data.freeVerificationsMax}
            </span>
          </div>

          {/* Progress bar */}
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                freeQuotaPercentage > 50 ? 'bg-success' : freeQuotaPercentage > 20 ? 'bg-warning' : 'bg-error'
              }`}
              style={{ width: `${freeQuotaPercentage}%` }}
            />
          </div>

          <p className="text-body-xs text-white/60 mt-2">
            Resets in {quotaDaysRemaining} days
          </p>
        </div>

        {/* Top up button */}
        {onTopUp && (
          <Button
            variant="secondary"
            size="lg"
            onClick={onTopUp}
            className="w-full bg-white text-brand hover:bg-white/90"
          >
            <PlusIcon className="w-4 h-4 mr-2" />
            Top Up Wallet
          </Button>
        )}
      </div>
    </article>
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

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  )
}

function GiftIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 11.25v8.25a1.5 1.5 0 01-1.5 1.5H5.25a1.5 1.5 0 01-1.5-1.5v-8.25M12 4.875A2.625 2.625 0 109.375 7.5H12m0-2.625V7.5m0-2.625A2.625 2.625 0 1114.625 7.5H12m0 0V21m-8.625-9.75h18c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125h-18c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
    </svg>
  )
}

function LockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
    </svg>
  )
}

export default WalletBalanceCard
