'use client'

/**
 * Sponsor Bank Accounts Page
 *
 * Manage linked bank accounts for KYC verification.
 */

import { useState, useEffect, useCallback } from 'react'
import { Button, Card, CardHeader, CardContent, Badge } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import {
  useBankAccounts,
  useLinkBankAccount,
  useDisconnectBankAccount,
  type BankAccount,
} from '@/lib/react-query/hooks/index'
import {
  Building2,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Shield,
} from 'lucide-react'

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
// Main Component
// ============================================================================

export default function SponsorBankAccountsPage() {
  const { data: accounts, isLoading, error } = useBankAccounts()
  const linkBankAccount = useLinkBankAccount()
  const disconnectAccount = useDisconnectBankAccount()

  const bankAccounts = accounts?.items ?? []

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

  const { openWidget, isLoading: _monoLoading, isReady: monoReady } = useMonoConnect(handleMonoSuccess)

  // Handle connect
  const handleConnect = () => {
    if (monoReady) {
      openWidget()
    } else {
      console.error('Mono Connect widget not ready')
    }
  }

  // Handle disconnect
  const handleDisconnect = async (accountId: string) => {
    try {
      await disconnectAccount.mutateAsync(accountId)
    } catch (err) {
      console.error('Failed to disconnect account:', err)
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="h-64 bg-surface-tertiary rounded-xl animate-pulse" />
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <EmptyState
        variant="generic"
        title="Failed to load bank accounts"
        description={error.message || 'Unable to load bank accounts. Please try again.'}
        actionLabel="Retry"
        onAction={() => window.location.reload()}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Bank Accounts</h1>
          <p className="text-body-md text-fg-muted">
            Manage your connected bank accounts for KYC verification
          </p>
        </div>
        <Button 
          onClick={handleConnect} 
          className="flex items-center gap-2"
          disabled={!monoReady || _monoLoading}
        >
          <Plus className="w-4 h-4" />
          {_monoLoading ? 'Connecting...' : 'Connect Account'}
        </Button>
      </div>

      {/* Accounts List */}
      {bankAccounts.length === 0 ? (
        <EmptyState
          variant="generic"
          title="No bank accounts connected"
          description="Connect a bank account to complete KYC verification and enable faster processing."
          actionLabel={_monoLoading ? 'Connecting...' : 'Connect Account'}
          onAction={monoReady && !_monoLoading ? handleConnect : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bankAccounts.map((account: BankAccount) => (
            <Card key={account.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-brand" />
                    </div>
                    <div>
                      <h3 className="font-medium text-fg">{account.bankName}</h3>
                      <p className="text-body-sm text-fg-muted">{account.accountName}</p>
                    </div>
                  </div>
                  {account.status === 'active' ? (
                    <Badge variant="success" className="flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Active
                    </Badge>
                  ) : (
                    <Badge variant="warning" className="flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      {account.status}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <span className="text-body-xs text-fg-muted">Account Number</span>
                    <p className="text-body-sm font-medium text-fg">
                      {account.accountNumberMasked}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDisconnect(account.id)}
                    disabled={disconnectAccount.isPending}
                    className="w-full flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Disconnect
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Info Card */}
      <Card className="bg-brand-primary-subtle border-brand-primary/20">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-brand flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-fg mb-1">Why connect a bank account?</h3>
              <p className="text-body-sm text-fg-muted">
                Connecting a bank account helps verify your identity and enables faster processing of
                attestations. Your account information is securely encrypted and never shared with
                third parties.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

