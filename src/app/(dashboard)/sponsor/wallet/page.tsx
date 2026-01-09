'use client'

/**
 * Sponsor Wallet Page
 *
 * Comprehensive wallet management with:
 * - Balance overview
 * - Credit allocation history
 * - Top-up functionality
 * - Transaction history
 * - Student allocation breakdown
 */

import { useState } from 'react'
import Link from 'next/link'
import { Button, Badge, Modal, ModalFooter, Input } from '@/interface/components/ui'
import { useToast } from '@/interface/components/ui/Toast'
import { useWallet, useTransactions, useFundWallet, useCreateDisbursement, useSponsoredStudents } from '@/interface/api/hooks'

// ============================================================================
// Types
// ============================================================================

type TransactionType = 'credit' | 'debit' | 'allocation' | 'refund'
type TransactionStatus = 'completed' | 'pending' | 'failed'

interface Transaction {
  id: string
  type: TransactionType
  amount: number
  description: string
  status: TransactionStatus
  timestamp: Date
  reference?: string
  studentName?: string
}

interface StudentAllocation {
  id: string
  studentName: string
  email: string
  allocated: number
  used: number
  lastActivity?: Date
}

// ============================================================================
// Mock Data - Removed, using API data only
// ============================================================================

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

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-NG', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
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
  return formatDate(date)
}

// ============================================================================
// Configuration
// ============================================================================

const transactionTypeConfig: Record<TransactionType, { label: string; color: string; icon: React.ReactNode }> = {
  credit: { label: 'Top Up', color: 'text-success', icon: <ArrowDownIcon className="w-4 h-4" /> },
  debit: { label: 'Verification', color: 'text-fg', icon: <ArrowUpIcon className="w-4 h-4" /> },
  allocation: { label: 'Allocation', color: 'text-brand', icon: <AllocationIcon className="w-4 h-4" /> },
  refund: { label: 'Refund', color: 'text-info', icon: <RefundIcon className="w-4 h-4" /> },
}

const topUpAmounts = [100000, 250000, 500000, 1000000]

// ============================================================================
// Wallet Page
// ============================================================================

export default function SponsorWalletPage() {
  const [isTopUpModalOpen, setIsTopUpModalOpen] = useState(false)
  const [isAllocateModalOpen, setIsAllocateModalOpen] = useState(false)
  const [topUpAmount, setTopUpAmount] = useState('')
  const [selectedStudent, setSelectedStudent] = useState('')
  const [allocateAmount, setAllocateAmount] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)

  // Toast notifications
  const toast = useToast()

  // Fetch wallet and transactions from API
  const { data: walletData } = useWallet()
  const { data: transactionsData } = useTransactions()
  const { data: sponsoredStudentsData } = useSponsoredStudents()

  // Mutations
  const fundWalletMutation = useFundWallet()
  const createDisbursementMutation = useCreateDisbursement()

  // Calculate totals from API data
  const totalBalance = walletData?.balance?.total?.naira ?? 0
  const totalAllocated = walletData?.balance?.reserved?.naira ?? 0
  const totalUsed = walletData?.balance?.lifetimeSpent?.naira ?? 0
  const unallocated = (walletData?.balance?.available?.naira ?? 0)

  // Transaction filters
  const [transactionFilter, setTransactionFilter] = useState<TransactionType | 'all'>('all')

  // Map API transactions to local type
  const transactions: Transaction[] = (transactionsData?.items ?? []).map((t) => {
    const txType = String(t.transactionType).toLowerCase()
    return {
      id: t.id,
      type: (txType === 'credit' ? 'credit' : txType === 'debit' ? 'debit' : 'allocation') as TransactionType,
      amount: t.amountKobo / 100,
      description: t.description || `${t.transactionType} transaction`,
      status: (String(t.status).toLowerCase()) as TransactionStatus,
      timestamp: new Date(t.createdAt),
      reference: t.reference,
    }
  })

  const filteredTransactions = transactions.filter(
    (t: Transaction) => transactionFilter === 'all' || t.type === transactionFilter
  )

  // Student allocations from sponsorships API
  // Note: SponsoredStudentDTO has limited fields; credit allocation data would need additional API endpoint
  const studentAllocations: StudentAllocation[] = (sponsoredStudentsData?.items ?? []).map((student) => ({
    id: student.id,
    studentName: student.name || student.email,
    email: student.email,
    allocated: (student.commitment?.amountCents ?? 0) / 100, // Use commitment as proxy for allocation
    used: 0, // Would need separate API call to get usage
    lastActivity: student.sponsorshipCreatedAt ? new Date(student.sponsorshipCreatedAt) : undefined,
  }))

  // Handlers
  const handleTopUp = async () => {
    const amount = Number(topUpAmount)
    if (!topUpAmount || isNaN(amount) || amount <= 0) return
    setIsProcessing(true)

    try {
      const result = await fundWalletMutation.mutateAsync({
        amount: amount * 100, // Convert to kobo
        paymentMethod: 'card',
        callbackUrl: window.location.href,
      })

      // Redirect to payment gateway
      if (result.authorizationUrl) {
        toast.info('Redirecting to payment gateway...')
        window.location.href = result.authorizationUrl
      } else {
        toast.error('Payment initialization failed', 'No payment URL received')
      }
    } catch (error) {
      toast.error('Top up failed', error instanceof Error ? error.message : 'An error occurred')
    } finally {
      setIsProcessing(false)
      setIsTopUpModalOpen(false)
      setTopUpAmount('')
    }
  }

  const handleAllocate = async () => {
    if (!selectedStudent || !allocateAmount) return
    const amount = Number(allocateAmount)
    if (isNaN(amount) || amount <= 0) return
    if (amount > unallocated) {
      toast.error('Insufficient balance', 'The allocation amount exceeds your available balance')
      return
    }

    setIsProcessing(true)

    try {
      await createDisbursementMutation.mutateAsync({
        recipientId: selectedStudent,
        amountKobo: amount * 100, // Convert to kobo
        purpose: 'other',
        recipientType: 'student',
        purposeDescription: 'Credit allocation',
      })

      toast.success('Credits allocated', `${formatCurrency(amount)} has been allocated successfully`)
      setIsAllocateModalOpen(false)
      setSelectedStudent('')
      setAllocateAmount('')
    } catch (error) {
      toast.error('Allocation failed', error instanceof Error ? error.message : 'An error occurred')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">Wallet</h1>
            <p className="text-body-md text-fg-muted mt-1">
              Manage your verification credits
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => setIsAllocateModalOpen(true)}
            >
              <AllocationIcon className="w-4 h-4 mr-2" />
              Allocate Credits
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={() => setIsTopUpModalOpen(true)}
            >
              <PlusIcon className="w-4 h-4 mr-2" />
              Top Up
            </Button>
          </div>
        </div>
      </section>

      {/* Balance Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <BalanceCard
          label="Available Balance"
          amount={totalBalance}
          icon={<WalletIcon className="w-6 h-6" />}
          variant="primary"
          className="animate-fade-up"
        />
        <BalanceCard
          label="Total Allocated"
          amount={totalAllocated}
          icon={<AllocatedIcon className="w-6 h-6" />}
          variant="default"
          className="animate-fade-up"
          style={{ animationDelay: '50ms' }}
        />
        <BalanceCard
          label="Credits Used"
          amount={totalUsed}
          icon={<UsedIcon className="w-6 h-6" />}
          variant="default"
          className="animate-fade-up"
          style={{ animationDelay: '100ms' }}
        />
        <BalanceCard
          label="Unallocated"
          amount={unallocated}
          icon={<UnallocatedIcon className="w-6 h-6" />}
          variant="success"
          className="animate-fade-up"
          style={{ animationDelay: '150ms' }}
        />
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Transactions */}
        <section className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-heading-md text-fg">Transaction History</h2>

            {/* Filter buttons */}
            <div className="flex items-center gap-2">
              {(['all', 'credit', 'debit', 'allocation'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setTransactionFilter(filter)}
                  className={`
                    px-3 py-1.5 rounded-lg text-label-xs font-medium
                    transition-all duration-150
                    ${transactionFilter === filter
                      ? 'bg-brand text-white'
                      : 'bg-surface-tertiary text-fg-muted hover:text-fg'
                    }
                  `}
                >
                  {filter === 'all' ? 'All' : transactionTypeConfig[filter].label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden animate-fade-up" style={{ animationDelay: '200ms' }}>
            {filteredTransactions.length > 0 ? (
              <div className="divide-y divide-border-light">
                {filteredTransactions.map((transaction) => (
                  <TransactionRow key={transaction.id} transaction={transaction} />
                ))}
              </div>
            ) : (
              <div className="py-12 text-center">
                <p className="text-body-md text-fg-muted">No transactions found</p>
              </div>
            )}
          </div>
        </section>

        {/* Right Column - Student Allocations */}
        <aside className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-heading-md text-fg">Credit Allocations</h2>
            <Link href="/sponsor/students" className="text-label-sm text-brand hover:underline">
              View all
            </Link>
          </div>

          <div className="space-y-3 animate-fade-up" style={{ animationDelay: '250ms' }}>
            {studentAllocations.length > 0 ? (
              studentAllocations.map((allocation) => (
                <AllocationCard key={allocation.id} allocation={allocation} />
              ))
            ) : (
              <div className="py-8 text-center text-fg-muted">
                <p className="text-body-sm">No student allocations yet</p>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Top Up Modal */}
      <Modal
        isOpen={isTopUpModalOpen}
        onClose={() => setIsTopUpModalOpen(false)}
        title="Top Up Wallet"
        description="Add verification credits to your account"
      >
        <div className="space-y-6">
          {/* Quick amounts */}
          <div>
            <label className="block text-label-sm text-fg mb-3">Quick Select</label>
            <div className="grid grid-cols-2 gap-3">
              {topUpAmounts.map((amount) => (
                <button
                  key={amount}
                  onClick={() => setTopUpAmount(String(amount))}
                  className={`
                    py-3 px-4 rounded-lg text-center font-medium
                    transition-all duration-150
                    ${topUpAmount === String(amount)
                      ? 'bg-brand text-white'
                      : 'bg-surface-tertiary text-fg hover:bg-surface-hover border border-border-light'
                    }
                  `}
                >
                  {formatCurrency(amount)}
                </button>
              ))}
            </div>
          </div>

          {/* Custom amount */}
          <div>
            <label className="block text-label-sm text-fg mb-1.5">
              Or enter custom amount
            </label>
            <Input
              type="number"
              placeholder="Enter amount"
              value={topUpAmount}
              onChange={(e) => setTopUpAmount(e.target.value)}
              startIcon={<span className="text-fg-muted">NGN</span>}
            />
          </div>

          {/* Summary */}
          {topUpAmount && !isNaN(Number(topUpAmount)) && Number(topUpAmount) > 0 && (
            <div className="p-4 bg-surface-tertiary rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-body-sm text-fg-muted">Amount</span>
                <span className="text-label-md text-fg">{formatCurrency(Number(topUpAmount))}</span>
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-body-sm text-fg-muted">Processing Fee</span>
                <span className="text-label-md text-fg">{formatCurrency(0)}</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border-light">
                <span className="text-label-sm text-fg font-medium">Total</span>
                <span className="text-label-lg text-brand font-semibold tabular-nums">
                  {formatCurrency(Number(topUpAmount))}
                </span>
              </div>
            </div>
          )}
        </div>

        <ModalFooter>
          <Button
            variant="secondary"
            onClick={() => setIsTopUpModalOpen(false)}
            disabled={isProcessing}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleTopUp}
            loading={isProcessing}
            loadingText="Processing..."
            disabled={!topUpAmount || isNaN(Number(topUpAmount)) || Number(topUpAmount) <= 0}
          >
            Proceed to Payment
          </Button>
        </ModalFooter>
      </Modal>

      {/* Allocate Credits Modal */}
      <Modal
        isOpen={isAllocateModalOpen}
        onClose={() => setIsAllocateModalOpen(false)}
        title="Allocate Credits"
        description="Assign verification credits to a student"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-label-sm text-fg mb-1.5">
              Select Student <span className="text-error">*</span>
            </label>
            <select
              className="
                w-full px-3 py-2.5
                bg-surface border border-border-light rounded-lg
                text-body-md text-fg
                focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
                transition-all duration-150
              "
              value={selectedStudent}
              onChange={(e) => setSelectedStudent(e.target.value)}
            >
              <option value="">Choose a student...</option>
              {studentAllocations.map((a: StudentAllocation) => (
                <option key={a.id} value={a.id}>
                  {a.studentName} ({a.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-label-sm text-fg mb-1.5">
              Amount to Allocate <span className="text-error">*</span>
            </label>
            <Input
              type="number"
              placeholder="50000"
              value={allocateAmount}
              onChange={(e) => setAllocateAmount(e.target.value)}
              startIcon={<span className="text-fg-muted">NGN</span>}
            />
            <p className="mt-1.5 text-body-xs text-fg-muted">
              Available to allocate: {formatCurrency(unallocated)}
            </p>
          </div>
        </div>

        <ModalFooter>
          <Button
            variant="secondary"
            onClick={() => setIsAllocateModalOpen(false)}
            disabled={isProcessing}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleAllocate}
            loading={isProcessing}
            loadingText="Allocating..."
            disabled={!selectedStudent || !allocateAmount}
          >
            Allocate Credits
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}

// ============================================================================
// Balance Card Component
// ============================================================================

interface BalanceCardProps {
  label: string
  amount: number
  icon: React.ReactNode
  variant?: 'primary' | 'success' | 'default'
  className?: string
  style?: React.CSSProperties
}

function BalanceCard({ label, amount, icon, variant = 'default', className = '', style }: BalanceCardProps) {
  const variants = {
    primary: 'bg-brand text-white',
    success: 'bg-success-bg text-fg',
    default: 'bg-surface text-fg',
  }

  const iconVariants = {
    primary: 'bg-white/20 text-white',
    success: 'bg-success/10 text-success',
    default: 'bg-brand-primary-subtle text-brand',
  }

  return (
    <div
      className={`
        p-5 rounded-xl border border-border-light shadow-card
        ${variants[variant]}
        ${className}
      `}
      style={style}
    >
      <div className="flex items-start justify-between mb-3">
        <span className={`text-label-sm ${variant === 'primary' ? 'text-white/80' : 'text-fg-muted'}`}>
          {label}
        </span>
        <div className={`p-2 rounded-lg ${iconVariants[variant]}`}>
          {icon}
        </div>
      </div>
      <p className="text-heading-lg font-semibold tabular-nums">
        {formatCurrency(amount)}
      </p>
    </div>
  )
}

// ============================================================================
// Transaction Row Component
// ============================================================================

interface TransactionRowProps {
  transaction: Transaction
}

function TransactionRow({ transaction }: TransactionRowProps) {
  const typeInfo = transactionTypeConfig[transaction.type]
  const isCredit = transaction.type === 'credit' || transaction.type === 'refund'

  return (
    <div className="px-5 py-4 flex items-center gap-4 hover:bg-surface-hover transition-colors">
      {/* Icon */}
      <div className={`
        w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0
        ${isCredit ? 'bg-success-bg text-success' : 'bg-surface-tertiary text-fg-muted'}
      `}>
        {typeInfo.icon}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <p className="text-label-sm text-fg truncate">{transaction.description}</p>
        <div className="flex items-center gap-2 text-body-xs text-fg-muted">
          <span>{formatRelativeTime(transaction.timestamp)}</span>
          {transaction.reference && (
            <>
              <span className="text-fg-placeholder">|</span>
              <span>{transaction.reference}</span>
            </>
          )}
        </div>
      </div>

      {/* Amount */}
      <div className="text-right flex-shrink-0">
        <p className={`text-label-md font-medium tabular-nums ${typeInfo.color}`}>
          {isCredit ? '+' : '-'}{formatCurrency(transaction.amount)}
        </p>
        <Badge variant={transaction.status === 'completed' ? 'success' : 'warning'} size="sm">
          {transaction.status}
        </Badge>
      </div>
    </div>
  )
}

// ============================================================================
// Allocation Card Component
// ============================================================================

interface AllocationCardProps {
  allocation: StudentAllocation
}

function AllocationCard({ allocation }: AllocationCardProps) {
  const usagePercentage = Math.round((allocation.used / allocation.allocated) * 100)
  const remaining = allocation.allocated - allocation.used

  return (
    <Link
      href={`/sponsor/students/${allocation.id}`}
      className="
        block p-4 bg-surface rounded-xl border border-border-light shadow-card
        hover:shadow-card-hover hover:-translate-y-0.5
        transition-all duration-200
      "
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="w-9 h-9 rounded-full bg-brand-primary-subtle flex items-center justify-center flex-shrink-0">
          <span className="text-label-sm text-brand font-medium">
            {allocation.studentName.split(' ').map(n => n[0]).join('')}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-label-sm text-fg font-medium truncate">{allocation.studentName}</p>
          <p className="text-body-xs text-fg-muted truncate">{allocation.email}</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-surface-tertiary rounded-full overflow-hidden mb-2">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            usagePercentage >= 90 ? 'bg-warning' : 'bg-brand'
          }`}
          style={{ width: `${usagePercentage}%` }}
        />
      </div>

      <div className="flex items-center justify-between text-body-xs">
        <span className="text-fg-muted">
          {formatCurrency(allocation.used)} used ({usagePercentage}%)
        </span>
        <span className="text-success font-medium">
          {formatCurrency(remaining)} left
        </span>
      </div>
    </Link>
  )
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

function AllocatedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  )
}

function UsedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
    </svg>
  )
}

function UnallocatedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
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

function AllocationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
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

function RefundIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
    </svg>
  )
}
