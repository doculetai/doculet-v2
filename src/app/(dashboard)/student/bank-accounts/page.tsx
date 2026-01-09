'use client'

/**
 * Bank Accounts Page
 *
 * Manage linked bank accounts with:
 * - View all connected bank accounts
 * - Link new accounts via Mono Connect
 * - Sync account balances
 * - Reauthorize expired connections
 * - Disconnect accounts
 */

import { useState, useEffect, useCallback } from 'react'
import { Button, Badge } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import {
  useBankAccounts,
  useLinkBankAccount,
  useSyncBankBalance,
  useReauthorizeBankAccount,
  useDisconnectBankAccount,
  type BankAccount,
} from '@/lib/react-query/hooks/index'

// Bank account status type (matches BankAccount.status from hooks)
type BankAccountStatus = 'error' | 'failed' | 'pending' | 'active' | 'linked' | 'disconnected' | 'reauth_required'

// ============================================================================
// Types
// ============================================================================

declare global {
  interface Window {
    MonoConnect: new (config: MonoConnectConfig) => MonoConnectInstance
  }
}

interface MonoConnectConfig {
  key: string
  onSuccess: (data: { code: string }) => void
  onClose?: () => void
  onLoad?: () => void
}

interface MonoConnectInstance {
  setup: () => void
  open: () => void
  close: () => void
}

// ============================================================================
// Mono Connect Hook
// ============================================================================

function useMonoConnect(onSuccess: (code: string) => void) {
  const [isLoading, setIsLoading] = useState(false)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    // Check if script is already loaded
    if (window.MonoConnect) {
      // Use setTimeout to avoid calling setState synchronously in effect
      const timeoutId = setTimeout(() => {
        setIsReady(true)
      }, 0)
      return () => clearTimeout(timeoutId)
    }

    // Load Mono Connect script
    const script = document.createElement('script')
    script.src = 'https://connect.mono.co/connect.js'
    script.async = true
    script.onload = () => {
      // Use setTimeout to avoid calling setState synchronously in effect
      setTimeout(() => {
        setIsReady(true)
      }, 0)
    }
    script.onerror = () => console.error('Failed to load Mono Connect script')
    document.body.appendChild(script)

    return () => {
      // Cleanup is optional since the script should persist
    }
  }, [])

  const openWidget = useCallback(() => {
    if (!isReady || !window.MonoConnect) {
      console.error('Mono Connect not ready')
      return
    }

    const publicKey = process.env.NEXT_PUBLIC_MONO_PUBLIC_KEY
    if (!publicKey) {
      console.error('Mono public key not configured')
      return
    }

    setIsLoading(true)

    const monoConnect = new window.MonoConnect({
      key: publicKey,
      onSuccess: (data) => {
        setIsLoading(false)
        onSuccess(data.code)
      },
      onClose: () => {
        setIsLoading(false)
      },
      onLoad: () => {
        setIsLoading(false)
      },
    })

    monoConnect.setup()
    monoConnect.open()
  }, [isReady, onSuccess])

  return { openWidget, isLoading, isReady }
}

// ============================================================================
// Bank Accounts Page Component
// ============================================================================

export default function BankAccountsPage() {
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null)
  const [syncingId, setSyncingId] = useState<string | null>(null)
  const [reauthorizingId, setReauthorizingId] = useState<string | null>(null)
  const [showDisconnectModal, setShowDisconnectModal] = useState<string | null>(null)

  // Fetch bank accounts
  const {
    data: accountsData,
    isLoading,
    error,
    refetch,
  } = useBankAccounts()

  // Mutations
  const linkBankAccount = useLinkBankAccount()
  const syncBankBalance = useSyncBankBalance()
  const reauthorizeBankAccount = useReauthorizeBankAccount()
  const disconnectBankAccount = useDisconnectBankAccount()

  const accounts = accountsData?.items ?? []

  // Handle successful Mono connection
  const handleMonoSuccess = useCallback(
    async (code: string) => {
      try {
        await linkBankAccount.mutateAsync({ monoCode: code })
      } catch (err) {
        console.error('Failed to link bank account:', err)
      }
    },
    [linkBankAccount]
  )

  const { openWidget, isLoading: monoLoading, isReady: monoReady } = useMonoConnect(handleMonoSuccess)

  // Handle balance sync
  const handleSyncBalance = async (accountId: string) => {
    setSyncingId(accountId)
    try {
      await syncBankBalance.mutateAsync(accountId)
    } catch (err) {
      console.error('Failed to sync balance:', err)
    } finally {
      setSyncingId(null)
    }
  }

  // Handle reauthorization
  const handleReauthorize = async (accountId: string) => {
    setReauthorizingId(accountId)
    try {
      const result = await reauthorizeBankAccount.mutateAsync(accountId)
      // Redirect to Mono reauth URL
      if (result.reauthUrl) {
        window.location.href = result.reauthUrl
      }
    } catch (err) {
      console.error('Failed to reauthorize account:', err)
      setReauthorizingId(null)
    }
  }

  // Handle disconnect
  const handleDisconnect = async (accountId: string) => {
    setDisconnectingId(accountId)
    try {
      await disconnectBankAccount.mutateAsync(accountId)
      setShowDisconnectModal(null)
    } catch (err) {
      console.error('Failed to disconnect account:', err)
    } finally {
      setDisconnectingId(null)
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* Header skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="h-8 w-40 bg-surface-raised rounded animate-pulse" />
            <div className="h-5 w-56 bg-surface-raised rounded animate-pulse mt-2" />
          </div>
          <div className="h-10 w-44 bg-surface-raised rounded animate-pulse" />
        </div>
        {/* Accounts skeleton */}
        <div className="grid gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-32 bg-surface-raised rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="py-16 text-center">
        <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <ExclamationIcon className="w-8 h-8 text-danger" />
        </div>
        <h3 className="text-heading-md text-fg mb-2">Failed to load bank accounts</h3>
        <p className="text-body-md text-fg-muted mb-6">
          {error instanceof Error ? error.message : 'An unexpected error occurred'}
        </p>
        <Button variant="secondary" onClick={() => refetch()}>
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
          <h1 className="text-heading-xl text-fg">Bank Accounts</h1>
          <p className="text-body-md text-fg-muted mt-1">
            Link and manage your bank accounts for verification
          </p>
        </div>
        <Button
          variant="primary"
          size="lg"
          onClick={openWidget}
          disabled={!monoReady || monoLoading || linkBankAccount.isPending}
          loading={monoLoading || linkBankAccount.isPending}
          loadingText="Connecting..."
        >
          <PlusIcon className="w-4 h-4 mr-2" />
          Link New Account
        </Button>
      </div>

      {/* Stats Summary */}
      {accounts.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-surface rounded-xl border border-border-light shadow-card p-4">
            <p className="text-label-sm text-fg-muted mb-1">Total Accounts</p>
            <p className="text-heading-lg text-fg tabular-nums">{accounts.length}</p>
          </div>
          <div className="bg-surface rounded-xl border border-border-light shadow-card p-4">
            <p className="text-label-sm text-fg-muted mb-1">Active</p>
            <p className="text-heading-lg text-success tabular-nums">
              {accounts.filter((a) => a.status === 'active').length}
            </p>
          </div>
          <div className="bg-surface rounded-xl border border-border-light shadow-card p-4">
            <p className="text-label-sm text-fg-muted mb-1">Needs Attention</p>
            <p className="text-heading-lg text-warning tabular-nums">
              {accounts.filter((a) => a.status === 'reauth_required' || a.status === 'pending' || a.status === 'error' || a.status === 'failed').length}
            </p>
          </div>
        </div>
      )}

      {/* Accounts List */}
      {accounts.length > 0 ? (
        <section aria-label="Linked bank accounts">
          <h2 className="sr-only">Your Linked Bank Accounts</h2>
          <ul className="space-y-4" role="list">
            {accounts.map((account, index) => (
              <BankAccountCard
                key={account.id}
                account={account}
                index={index}
                isSyncing={syncingId === account.id}
                isReauthorizing={reauthorizingId === account.id}
                onSync={() => handleSyncBalance(account.id)}
                onReauthorize={() => handleReauthorize(account.id)}
                onDisconnect={() => setShowDisconnectModal(account.id)}
              />
            ))}
          </ul>
        </section>
      ) : (
        <EmptyState
          variant="generic"
          title="No bank accounts linked"
          description="Link your bank account to enable financial verification. Your data is securely encrypted and never shared without your consent."
          actionLabel="Link Bank Account"
          onAction={openWidget}
        />
      )}

      {/* Disconnect Confirmation Modal */}
      {showDisconnectModal && (
        <DisconnectModal
          accountName={accounts.find((a) => a.id === showDisconnectModal)?.bankName ?? 'this account'}
          isDisconnecting={disconnectingId === showDisconnectModal}
          onConfirm={() => handleDisconnect(showDisconnectModal)}
          onCancel={() => setShowDisconnectModal(null)}
        />
      )}
    </div>
  )
}

// ============================================================================
// Bank Account Card Component
// ============================================================================

interface BankAccountCardProps {
  account: BankAccount
  index: number
  isSyncing: boolean
  isReauthorizing: boolean
  onSync: () => void
  onReauthorize: () => void
  onDisconnect: () => void
}

function BankAccountCard({
  account,
  index,
  isSyncing,
  isReauthorizing,
  onSync,
  onReauthorize,
  onDisconnect,
}: BankAccountCardProps) {
  const maskedAccountNumber = account.accountNumberMasked
  const needsReauth = account.needsReauth || account.status === 'reauth_required'
  const lastSyncedText = account.lastSyncedAt
    ? `Last synced ${formatRelativeTime(new Date(account.lastSyncedAt))}`
    : 'Never synced'

  return (
    <li
      className="bg-surface rounded-xl border border-border-light shadow-card p-5 hover:shadow-lg transition-shadow animate-fade-up"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="flex flex-col lg:flex-row lg:items-center gap-4">
        {/* Bank Icon and Info */}
        <div className="flex items-start gap-4 flex-1 min-w-0">
          {/* Bank Icon */}
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand to-brand-hover flex items-center justify-center flex-shrink-0">
            <BankIcon className="w-6 h-6 text-white" />
          </div>

          {/* Bank Details */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h3 className="text-label-lg text-fg font-semibold truncate">
                {account.bankName}
              </h3>
              <StatusBadge status={account.status} />
            </div>
            <p className="text-body-sm text-fg-muted mb-1">
              {account.accountName}
            </p>
            <p className="text-body-sm text-fg-placeholder font-mono">
              {maskedAccountNumber}
            </p>
          </div>
        </div>

        {/* Balance and Actions */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 lg:gap-6">
          {/* Balance */}
          <div className="text-left sm:text-right">
            {account.balance ? (
              <>
                <p className="text-heading-md text-fg tabular-nums font-semibold">
                  {account.balance.formatted}
                </p>
                <p className="text-body-xs text-fg-placeholder">{lastSyncedText}</p>
              </>
            ) : (
              <p className="text-body-sm text-fg-muted">Balance not available</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {needsReauth ? (
              <Button
                variant="warning"
                size="sm"
                onClick={onReauthorize}
                loading={isReauthorizing}
                loadingText="Reauthorizing..."
                aria-label={`Reauthorize ${account.bankName} account`}
              >
                <ShieldExclamationIcon className="w-4 h-4 mr-1.5" />
                Reauthorize
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={onSync}
                loading={isSyncing}
                disabled={account.status !== 'active'}
                aria-label={`Sync ${account.bankName} balance`}
              >
                <RefreshIcon className={`w-4 h-4 mr-1.5 ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing ? 'Syncing...' : 'Sync'}
              </Button>
            )}

            <Button
              variant="ghost"
              size="sm"
              onClick={onDisconnect}
              className="text-fg-muted hover:text-error"
              aria-label={`Disconnect ${account.bankName} account`}
            >
              <TrashIcon className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </li>
  )
}

// ============================================================================
// Status Badge Component
// ============================================================================

interface StatusBadgeProps {
  status: BankAccountStatus
}

function StatusBadge({ status }: StatusBadgeProps) {
  const config: Record<BankAccountStatus, { variant: 'success' | 'warning' | 'danger' | 'secondary'; label: string; dot?: boolean; pulse?: boolean }> = {
    active: { variant: 'success', label: 'Active', dot: true },
    linked: { variant: 'success', label: 'Linked', dot: true },
    pending: { variant: 'warning', label: 'Pending', dot: true, pulse: true },
    reauth_required: { variant: 'danger', label: 'Needs Reauth', dot: true, pulse: true },
    error: { variant: 'danger', label: 'Error', dot: true },
    failed: { variant: 'danger', label: 'Failed', dot: true },
    disconnected: { variant: 'secondary', label: 'Disconnected' },
  }

  const defaultConfig = { variant: 'secondary' as const, label: status, dot: false, pulse: false }
  const { variant, label, dot, pulse } = config[status] ?? defaultConfig

  return (
    <Badge variant={variant} size="sm" dot={dot} pulse={pulse}>
      {label}
    </Badge>
  )
}

// ============================================================================
// Disconnect Modal Component
// ============================================================================

interface DisconnectModalProps {
  accountName: string
  isDisconnecting: boolean
  onConfirm: () => void
  onCancel: () => void
}

function DisconnectModal({
  accountName,
  isDisconnecting,
  onConfirm,
  onCancel,
}: DisconnectModalProps) {
  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDisconnecting) {
        onCancel()
      }
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [onCancel, isDisconnecting])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="disconnect-modal-title"
    >
      <div className="bg-surface rounded-xl shadow-xl p-6 max-w-md w-full animate-fade-up">
        {/* Warning Icon */}
        <div className="w-12 h-12 bg-error/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <ExclamationIcon className="w-6 h-6 text-error" />
        </div>

        {/* Content */}
        <h2 id="disconnect-modal-title" className="text-heading-md text-fg text-center mb-2">
          Disconnect Bank Account
        </h2>
        <p className="text-body-md text-fg-muted text-center mb-6">
          Are you sure you want to disconnect <strong>{accountName}</strong>? This will remove
          access to your account data. You can reconnect at any time.
        </p>

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            variant="secondary"
            className="flex-1"
            onClick={onCancel}
            disabled={isDisconnecting}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={onConfirm}
            loading={isDisconnecting}
            loadingText="Disconnecting..."
          >
            Disconnect
          </Button>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Helpers
// ============================================================================

function _maskAccountNumber(accountNumber: string): string {
  if (!accountNumber || accountNumber.length < 4) {
    return '****'
  }
  const lastFour = accountNumber.slice(-4)
  const maskedPart = '*'.repeat(Math.max(0, accountNumber.length - 4))
  return `${maskedPart}${lastFour}`
}

function _formatCurrency(amount: number): string {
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
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`

  return date.toLocaleDateString('en-NG', {
    month: 'short',
    day: 'numeric',
  })
}

// ============================================================================
// Icons
// ============================================================================

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  )
}

function BankIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z" />
    </svg>
  )
}

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  )
}

function ExclamationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}

function ShieldExclamationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0-10.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.75c0 5.592 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.57-.598-3.75h-.152c-3.196 0-6.1-1.249-8.25-3.286zm0 13.036h.008v.008H12v-.008z" />
    </svg>
  )
}
