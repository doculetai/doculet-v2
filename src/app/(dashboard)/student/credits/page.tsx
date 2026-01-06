'use client'

/**
 * Student Credits Page
 *
 * Credit purchase page with:
 * - Current balance display
 * - Credit packages
 * - Purchase flow
 * - Transaction history
 */

import { useState, useMemo } from 'react'
import { Button, Badge, Card, CardHeader, CardContent } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import {
  useWalletBalance,
  useTransactions,
  useCreditPackages,
  useInitializePayment,
} from '@/lib/react-query/hooks/index'
import { useProfile } from '@/lib/react-query/hooks'
import {
  Wallet,
  Plus,
  CreditCard,
  Sparkles,
  Zap,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  XCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// ============================================================================
// Components
// ============================================================================

function BalanceCard({ balance }: { balance: { available: number; reserved: number } }) {
  return (
    <Card className="border-2 border-brand-primary/20">
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center">
            <Wallet className="w-5 h-5 text-brand" />
          </div>
          <span className="text-body-sm text-fg-muted">Credit Balance</span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-end gap-2 mb-6">
          <span className="text-display-lg font-semibold text-fg">{balance.available}</span>
          <span className="text-body-md text-fg-muted mb-1">credits</span>
        </div>
        <div className="flex items-center gap-6 text-body-sm">
          <div>
            <span className="text-fg-muted">Reserved</span>
            <p className="font-medium text-fg">{balance.reserved}</p>
          </div>
          <div>
            <span className="text-fg-muted">Available</span>
            <p className="font-medium text-fg">{balance.available}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function PackageCard({
  pkg,
  isSelected,
  onSelect,
}: {
  pkg: {
    id: string
    name: string
    description?: string
    credits: number | 'Unlimited'
    price: number
    priceFormatted: string
    popular?: boolean
    savings?: string
    features?: string[]
    hasUnlimited?: boolean
  }
  isSelected: boolean
  onSelect: () => void
}) {
  return (
    <button
      onClick={onSelect}
      className={cn(
        'w-full flex flex-col p-5 rounded-xl border transition-all text-left',
        isSelected
          ? 'border-brand bg-brand-primary-subtle ring-2 ring-brand-primary/20'
          : 'border-border-light hover:border-brand-primary/50'
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'w-10 h-10 rounded-lg flex items-center justify-center',
              pkg.popular ? 'bg-brand-gold-subtle' : 'bg-surface-tertiary'
            )}
          >
            {pkg.popular ? (
              <Sparkles className="w-5 h-5 text-brand-gold" />
            ) : (
              <Zap className="w-5 h-5 text-brand" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-medium text-fg">{pkg.name}</span>
              {pkg.popular && <Badge variant="brand" size="sm">Popular</Badge>}
            </div>
            {pkg.description && (
              <p className="text-body-xs text-fg-muted">{pkg.description}</p>
            )}
          </div>
        </div>
      </div>
      <div className="mb-3">
        <p className="text-display-md font-bold text-fg mb-1">{pkg.priceFormatted}</p>
        <p className="text-body-sm text-fg-muted">
          {pkg.hasUnlimited ? 'Unlimited' : `${pkg.credits} verifications`}
        </p>
        {pkg.savings && (
          <p className="text-body-xs text-status-success mt-1">{pkg.savings}</p>
        )}
      </div>
      {pkg.features && pkg.features.length > 0 && (
        <ul className="space-y-1.5 text-body-xs text-fg-muted">
          {pkg.features.slice(0, 3).map((feature, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <CheckCircle2 className="w-3 h-3 text-status-success mt-0.5 flex-shrink-0" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      )}
    </button>
  )
}

// ============================================================================
// Main Component
// ============================================================================

export default function StudentCreditsPage() {
  const [selectedPackage, setSelectedPackage] = useState<string>('pro')
  const [selectedBillingCycle, setSelectedBillingCycle] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly')
  const [showPurchaseModal, setShowPurchaseModal] = useState(false)

  // Fetch data from APIs
  const { data: profile } = useProfile()
  const { data: balance, isLoading: balanceLoading, error: balanceError } = useWalletBalance()
  const { data: creditPackages, isLoading: packagesLoading } = useCreditPackages()
  const { data: transactionsData, isLoading: txLoading } = useTransactions({ type: 'credit' }, 1, 10)
  const initializePayment = useInitializePayment()

  const userEmail = profile?.email ?? ''

  const transactions = transactionsData?.items ?? []
  // WalletBalance returns CreditAmountDTO objects, extract .credits or .naira
  const walletBalance = {
    available: balance?.available?.credits ?? 0,
    reserved: balance?.reserved?.credits ?? 0,
  }

  // Map credit packages to display format
  // CreditPackageDTO uses priceKobo/priceFormatted (not subscription-based pricing)
  const displayPackages = useMemo(() => {
    if (!creditPackages) return []
    return creditPackages.map((pkg, index) => {
      // Apply billing cycle multiplier for display purposes
      const cycleMultiplier =
        selectedBillingCycle === 'quarterly' ? 3 * 0.9 :  // 10% discount
        selectedBillingCycle === 'yearly' ? 12 * 0.8 :    // 20% discount
        1
      const priceKobo = Math.round(pkg.effectivePriceKobo * cycleMultiplier)

      return {
        id: pkg.id,
        name: pkg.name,
        description: `${pkg.credits} verification credits`,
        credits: pkg.credits as number | 'Unlimited',
        priceKobo,
        priceFormatted: pkg.hasPromotion && pkg.promotionalPriceFormatted
          ? pkg.promotionalPriceFormatted
          : pkg.effectivePriceFormatted,
        price: priceKobo / 100, // Convert to Naira
        popular: index === 1, // Mark second package as popular
        savings: selectedBillingCycle === 'yearly' ? 'Save 20%' : selectedBillingCycle === 'quarterly' ? 'Save 10%' : undefined,
        features: pkg.features,
        hasUnlimited: false, // CreditPackageDTO doesn't have unlimited
      }
    })
  }, [creditPackages, selectedBillingCycle])

  // Handle purchase
  const handlePurchase = async () => {
    const pkg = displayPackages.find((p) => p.id === selectedPackage)
    if (!pkg) return

    // Get user email from profile
    // Email will be retrieved from auth context or user can be prompted
    // For now, proceed without email check

    try {
      const result = await initializePayment.mutateAsync({
        amountKobo: pkg.priceKobo,
        email: userEmail,
        description: `Purchase ${pkg.name} subscription plan (${selectedBillingCycle})`,
        callbackUrl: `${window.location.origin}/student/payments/callback`,
        metadata: {
          packageId: pkg.id,
          billingCycle: selectedBillingCycle,
        },
        paymentMethod: 'card',
      })
      // Redirect to Paystack payment page
      // PaymentInitializationDTO uses 'paymentUrl', not 'authorizationUrl'
      if (result.paymentUrl) {
        window.location.href = result.paymentUrl
      }
    } catch (err) {
      console.error('Failed to initialize payment:', err)
      alert(err instanceof Error ? err.message : 'Failed to initialize payment. Please try again.')
    }
  }

  // Loading state
  if (balanceLoading || packagesLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="h-64 bg-surface-tertiary rounded-xl animate-pulse" />
      </div>
    )
  }

  // Error state
  if (balanceError) {
    return (
      <EmptyState
        variant="generic"
        title="Failed to load credits"
        description={balanceError.message || 'Unable to load your credit balance. Please try again.'}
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
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Credits</h1>
          <p className="text-body-md text-fg-muted">Purchase credits to verify your documents</p>
        </div>
        <Button
          onClick={() => setShowPurchaseModal(true)}
          className="flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Buy Credits
        </Button>
      </div>

      {/* Balance Card */}
      <BalanceCard balance={walletBalance} />

      {/* Credit Packages */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-heading-md font-semibold text-fg">Subscription Plans</h2>
              <p className="text-body-sm text-fg-muted">Choose a plan that fits your needs</p>
            </div>
            {/* Billing Cycle Selector */}
            <div className="flex rounded-lg border border-border-light overflow-hidden">
              {(['monthly', 'quarterly', 'yearly'] as const).map((cycle) => (
                <button
                  key={cycle}
                  type="button"
                  onClick={() => setSelectedBillingCycle(cycle)}
                  className={cn(
                    'px-3 py-1.5 text-label-sm font-medium capitalize transition-colors',
                    selectedBillingCycle === cycle
                      ? 'bg-brand text-white'
                      : 'bg-surface text-fg-muted hover:bg-surface-hover'
                  )}
                >
                  {cycle === 'monthly' ? 'Monthly' : cycle === 'quarterly' ? 'Quarterly' : 'Yearly'}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {displayPackages.length === 0 ? (
            <EmptyState
              variant="generic"
              title="No packages available"
              description="Credit packages are currently unavailable"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayPackages.map((pkg) => (
                <PackageCard
                  key={pkg.id}
                  pkg={pkg}
                  isSelected={selectedPackage === pkg.id}
                  onSelect={() => setSelectedPackage(pkg.id)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Purchase Modal */}
      {showPurchaseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md">
            <CardHeader>
              <h3 className="text-heading-md font-semibold text-fg">Buy Credits</h3>
              <p className="text-body-sm text-fg-muted">
                Credits are used for document verifications. Each verification uses 1 credit.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Billing Cycle Selector */}
              <div className="flex rounded-lg border border-border-light overflow-hidden">
                {(['monthly', 'quarterly', 'yearly'] as const).map((cycle) => (
                  <button
                    key={cycle}
                    type="button"
                    onClick={() => setSelectedBillingCycle(cycle)}
                    className={cn(
                      'px-3 py-1.5 text-label-sm font-medium capitalize transition-colors flex-1',
                      selectedBillingCycle === cycle
                        ? 'bg-brand text-white'
                        : 'bg-surface text-fg-muted hover:bg-surface-hover'
                    )}
                  >
                    {cycle === 'monthly' ? 'Monthly' : cycle === 'quarterly' ? 'Quarterly' : 'Yearly'}
                  </button>
                ))}
              </div>
              <div className="space-y-3">
                {displayPackages.map((pkg) => (
                  <PackageCard
                    key={pkg.id}
                    pkg={pkg}
                    isSelected={selectedPackage === pkg.id}
                    onSelect={() => setSelectedPackage(pkg.id)}
                  />
                ))}
              </div>
              <div className="flex gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setShowPurchaseModal(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handlePurchase}
                  disabled={initializePayment.isPending || !selectedPackage}
                  className="flex-1"
                >
                  {initializePayment.isPending ? (
                    <>
                      <Clock className="w-4 h-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4 mr-2" />
                      Purchase
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Transaction History */}
      <Card>
        <CardHeader>
          <h2 className="text-heading-md font-semibold text-fg">Recent Purchases</h2>
        </CardHeader>
        <CardContent>
          {txLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-16 bg-surface-tertiary rounded-lg animate-pulse" />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <EmptyState
              variant="generic"
              title="No purchases yet"
              description="Your credit purchase history will appear here"
            />
          ) : (
            <div className="space-y-3">
              {transactions.map((tx) => {
                // TransactionSummaryDTO uses amountKobo and isCompleted/isPending/isFailed
                const amountNaira = tx.amountKobo / 100
                const statusText = tx.isCompleted ? 'completed' : tx.isPending ? 'pending' : 'failed'

                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-status-success-subtle flex items-center justify-center">
                        <ArrowUpRight className="w-5 h-5 text-status-success" />
                      </div>
                      <div>
                        <p className="font-medium text-fg">{tx.description || 'Credit Purchase'}</p>
                        <p className="text-body-sm text-fg-muted">
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-status-success">+{tx.amountFormatted || `₦${amountNaira.toLocaleString()}`}</p>
                      {statusText === 'completed' ? (
                        <div className="flex items-center gap-1 text-body-xs text-status-success">
                          <CheckCircle2 className="w-3 h-3" />
                          Completed
                        </div>
                      ) : statusText === 'pending' ? (
                        <div className="flex items-center gap-1 text-body-xs text-status-warning">
                          <Clock className="w-3 h-3" />
                          Pending
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-body-xs text-status-error">
                          <XCircle className="w-3 h-3" />
                          Failed
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

