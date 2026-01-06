'use client'

/**
 * Admin Credits Management Page
 *
 * Credit system administration for platform administrators:
 * - Credit package management (create, edit pricing)
 * - Bulk credit operations (grant credits to users)
 * - Credit transaction logs
 * - Pricing configuration
 * - Promotional codes management
 */

import { useState, useMemo } from 'react'
import {
  Button,
  Badge,
  Input,
  DataTable,
  Modal,
  ModalFooter,
  type ColumnDef,
  type RowAction,
} from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import type { Intent } from '@/interface/components/ui/types'
import {
  useCreateCreditPackage,
  useUpdateCreditPackage,
  useDeleteCreditPackage,
  useCreditTransactions,
  useBulkGrantCredits,
  usePromoCodes,
  useCreatePromoCode,
  useUpdatePromoCode,
  useDeletePromoCode,
  useCreditStats,
  type CreditTransaction,
  type CreditTransactionFilters,
  type PromoCode,
} from '@/lib/react-query/hooks'
import { useCreditPackages } from '@/lib/react-query/hooks/admin'
import type { CreditPackage } from '@/lib/react-query/hooks/admin'
import { formatDate, formatDateTime, formatCurrency } from '@/lib/utils'

// ============================================================================
// Configuration
// ============================================================================

type CreditsTab = 'packages' | 'transactions' | 'promo-codes' | 'bulk-grant'

const tabConfig: Record<CreditsTab, { label: string; icon: React.ReactNode }> = {
  packages: { label: 'Packages', icon: <PackageIcon className="w-4 h-4" /> },
  transactions: { label: 'Transactions', icon: <TransactionIcon className="w-4 h-4" /> },
  'promo-codes': { label: 'Promo Codes', icon: <TagIcon className="w-4 h-4" /> },
  'bulk-grant': { label: 'Bulk Grant', icon: <UsersIcon className="w-4 h-4" /> },
}

const transactionTypeConfig: Record<CreditTransaction['type'], { label: string; variant: Intent }> = {
  purchase: { label: 'Purchase', variant: 'success' },
  grant: { label: 'Grant', variant: 'brand' },
  refund: { label: 'Refund', variant: 'info' },
  usage: { label: 'Usage', variant: 'secondary' },
  expiry: { label: 'Expiry', variant: 'warning' },
  promo: { label: 'Promo', variant: 'primary' },
}

// ============================================================================
// Credits Page
// ============================================================================

export default function AdminCreditsPage() {
  const [activeTab, setActiveTab] = useState<CreditsTab>('packages')

  // Fetch all data
  const { data: stats, isLoading: statsLoading } = useCreditStats()
  const { data: packages, isLoading: packagesLoading } = useCreditPackages()
  const { data: promoCodes, isLoading: promoLoading } = usePromoCodes()

  const isLoading = statsLoading || packagesLoading || promoLoading

  // Stats grid
  const statsItems: StatItem[] = useMemo(() => [
    {
      label: 'Total Revenue',
      value: stats ? formatCurrency(stats.totalRevenue) : 0,
      icon: <CurrencyIcon className="w-5 h-5" />,
      change: { value: 15, type: 'increase', period: 'this month' },
    },
    {
      label: 'Credits Issued',
      value: stats ? formatNumber(stats.totalCreditsIssued) : 0,
      icon: <CoinIcon className="w-5 h-5" />,
    },
    {
      label: 'Credits Used',
      value: stats ? formatNumber(stats.totalCreditsUsed) : 0,
      icon: <CheckIcon className="w-5 h-5" />,
    },
    {
      label: 'Active Users',
      value: stats ? formatNumber(stats.activeUsers) : 0,
      icon: <UsersIcon className="w-5 h-5" />,
      change: { value: 8, type: 'increase', period: 'this month' },
    },
  ], [stats])

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="h-8 w-48 bg-surface-raised rounded animate-pulse" />
            <div className="h-5 w-64 bg-surface-raised rounded animate-pulse mt-2" />
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-surface-raised rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-96 bg-surface-raised rounded-xl animate-pulse" />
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
              Credit <span className="text-brand">Management</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Manage credit packages, transactions, and promotional codes
            </p>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <StatsGrid stats={statsItems} columns={4} />
      </section>

      {/* Tabs */}
      <section className="animate-fade-up" style={{ animationDelay: '100ms' }}>
        <div className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden">
          {/* Tab Navigation */}
          <div className="flex border-b border-border-light">
            {(Object.keys(tabConfig) as CreditsTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`
                  flex items-center gap-2 px-6 py-4 text-label-sm font-medium
                  transition-colors duration-150 border-b-2 -mb-px
                  ${activeTab === tab
                    ? 'text-brand border-brand bg-brand/5'
                    : 'text-fg-muted border-transparent hover:text-fg hover:bg-surface-hover'
                  }
                `}
              >
                {tabConfig[tab].icon}
                {tabConfig[tab].label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'packages' && <PackagesTab packages={packages ?? []} />}
            {activeTab === 'transactions' && <TransactionsTab />}
            {activeTab === 'promo-codes' && <PromoCodesTab promoCodes={promoCodes ?? []} />}
            {activeTab === 'bulk-grant' && <BulkGrantTab />}
          </div>
        </div>
      </section>
    </div>
  )
}

// ============================================================================
// Packages Tab
// ============================================================================

function PackagesTab({ packages }: { packages: CreditPackage[] }) {
  const [showModal, setShowModal] = useState(false)
  const [editingPackage, setEditingPackage] = useState<CreditPackage | null>(null)

  const createPackage = useCreateCreditPackage()
  const updatePackage = useUpdateCreditPackage()
  const deletePackage = useDeleteCreditPackage()

  const handleSave = async (data: {
    name: string
    description?: string
    credits: number
    price: number
    discount?: number
    isPopular?: boolean
    validityDays?: number
    isActive?: boolean
  }) => {
    if (editingPackage) {
      await updatePackage.mutateAsync({ id: editingPackage.id, ...data })
    } else {
      await createPackage.mutateAsync(data)
    }
    setShowModal(false)
    setEditingPackage(null)
  }

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this package?')) {
      await deletePackage.mutateAsync(id)
    }
  }

  const handleToggleActive = async (pkg: CreditPackage) => {
    await updatePackage.mutateAsync({
      id: pkg.id,
      isActive: !pkg.isActive,
    })
  }

  // Sort packages by price
  const sortedPackages = useMemo(() => {
    return [...packages].sort((a, b) => a.price - b.price)
  }, [packages])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-body-sm text-fg-muted">
          Manage credit packages available for purchase.
        </p>
        <Button
          variant="primary"
          onClick={() => {
            setEditingPackage(null)
            setShowModal(true)
          }}
        >
          <PlusIcon className="w-4 h-4 mr-2" />
          New Package
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sortedPackages.map((pkg) => (
          <div
            key={pkg.id}
            className={`
              relative rounded-xl border p-5
              ${pkg.isActive
                ? pkg.isPopular
                  ? 'bg-brand/5 border-brand'
                  : 'bg-surface-cream border-border-light'
                : 'bg-surface-tertiary border-border-light opacity-60'
              }
            `}
          >
            {pkg.isPopular && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <Badge variant="brand" size="sm">Most Popular</Badge>
              </div>
            )}

            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="text-label-lg text-fg font-semibold">{pkg.name}</h3>
                {pkg.description && (
                  <p className="text-body-sm text-fg-muted mt-1">{pkg.description}</p>
                )}
              </div>
              <Badge
                variant={pkg.isActive ? 'success' : 'secondary'}
                size="sm"
              >
                {pkg.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>

            <div className="mb-4">
              <div className="flex items-baseline gap-1">
                <span className="text-display-md text-fg font-bold">
                  {formatCurrency(pkg.price)}
                </span>
                {pkg.discount && pkg.discount > 0 && (
                  <Badge variant="success" size="sm">
                    -{pkg.discount}%
                  </Badge>
                )}
              </div>
              <p className="text-body-sm text-fg-muted">
                {pkg.credits} credits
                {pkg.validityDays && ` - Valid for ${pkg.validityDays} days`}
              </p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border-light">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleToggleActive(pkg)}
              >
                {pkg.isActive ? 'Deactivate' : 'Activate'}
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setEditingPackage(pkg)
                    setShowModal(true)
                  }}
                >
                  <EditIcon className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(pkg.id)}
                >
                  <TrashIcon className="w-4 h-4 text-error" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Package Modal */}
      <PackageModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false)
          setEditingPackage(null)
        }}
        pkg={editingPackage}
        onSave={handleSave}
        isLoading={createPackage.isPending || updatePackage.isPending}
      />
    </div>
  )
}

function PackageModal({
  isOpen,
  onClose,
  pkg,
  onSave,
  isLoading,
}: {
  isOpen: boolean
  onClose: () => void
  pkg: CreditPackage | null
  onSave: (data: {
    name: string
    description?: string
    credits: number
    price: number
    discount?: number
    isPopular?: boolean
    validityDays?: number
    isActive?: boolean
  }) => Promise<void>
  isLoading: boolean
}) {
  const [formData, setFormData] = useState({
    name: pkg?.name ?? '',
    description: pkg?.description ?? '',
    credits: pkg?.credits ?? 10,
    price: pkg?.price ?? 5000,
    discount: pkg?.discount ?? 0,
    isPopular: pkg?.isPopular ?? false,
    validityDays: pkg?.validityDays ?? 365,
    isActive: pkg?.isActive ?? true,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSave({
      ...formData,
      description: formData.description || undefined,
      discount: formData.discount || undefined,
      validityDays: formData.validityDays || undefined,
    })
  }

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={pkg ? 'Edit Package' : 'New Package'}
      size="md"
      requireAuth={true}
      requiredRole={['admin']}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Package Name"
          placeholder="e.g., Standard"
          value={formData.name}
          onChange={(e) => setFormData((f) => ({ ...f, name: e.target.value }))}
          required
        />

        <Input
          label="Description"
          placeholder="Brief description..."
          value={formData.description}
          onChange={(e) => setFormData((f) => ({ ...f, description: e.target.value }))}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Credits"
            type="number"
            min={1}
            value={formData.credits}
            onChange={(e) => setFormData((f) => ({ ...f, credits: parseInt(e.target.value) || 0 }))}
            required
          />
          <Input
            label="Price (NGN)"
            type="number"
            min={0}
            value={formData.price}
            onChange={(e) => setFormData((f) => ({ ...f, price: parseInt(e.target.value) || 0 }))}
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Discount (%)"
            type="number"
            min={0}
            max={100}
            value={formData.discount}
            onChange={(e) => setFormData((f) => ({ ...f, discount: parseInt(e.target.value) || 0 }))}
          />
          <Input
            label="Validity (days)"
            type="number"
            min={1}
            value={formData.validityDays}
            onChange={(e) => setFormData((f) => ({ ...f, validityDays: parseInt(e.target.value) || 365 }))}
          />
        </div>

        <div className="flex items-center gap-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isPopular}
              onChange={(e) => setFormData((f) => ({ ...f, isPopular: e.target.checked }))}
              className="w-4 h-4 rounded border-border text-brand accent-brand focus:ring-2 focus:ring-brand/20"
            />
            <span className="text-label-sm text-fg">Mark as Popular</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) => setFormData((f) => ({ ...f, isActive: e.target.checked }))}
              className="w-4 h-4 rounded border-border text-brand accent-brand focus:ring-2 focus:ring-brand/20"
            />
            <span className="text-label-sm text-fg">Active</span>
          </label>
        </div>

        <ModalFooter>
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" loading={isLoading}>
            {pkg ? 'Save Changes' : 'Create Package'}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  )
}

// ============================================================================
// Transactions Tab
// ============================================================================

function TransactionsTab() {
  const [filters, setFilters] = useState<CreditTransactionFilters>({
    type: 'all',
    search: '',
  })

  const { data, isLoading, refetch } = useCreditTransactions(filters)
  const transactions = useMemo(() => data?.items ?? [], [data?.items])

  const columns: ColumnDef<CreditTransaction>[] = [
    {
      id: 'user',
      header: 'User',
      cell: ({ row }) => (
        <div>
          <p className="text-label-sm text-fg font-medium">{row.userName ?? 'Unknown'}</p>
          <p className="text-body-xs text-fg-muted">{row.userEmail}</p>
        </div>
      ),
    },
    {
      id: 'type',
      header: 'Type',
      cell: ({ row }) => (
        <Badge
          variant={transactionTypeConfig[row.type].variant}
          size="sm"
        >
          {transactionTypeConfig[row.type].label}
        </Badge>
      ),
    },
    {
      id: 'amount',
      header: 'Amount',
      cell: ({ row }) => (
        <span
          className={`text-label-sm font-medium tabular-nums ${
            row.amount >= 0 ? 'text-success' : 'text-error'
          }`}
        >
          {row.amount >= 0 ? '+' : ''}{row.amount}
        </span>
      ),
      align: 'right',
    },
    {
      id: 'balance',
      header: 'Balance',
      cell: ({ row }) => (
        <div className="text-body-sm text-fg-muted tabular-nums text-right">
          {row.balanceBefore} &rarr; {row.balanceAfter}
        </div>
      ),
      align: 'right',
    },
    {
      id: 'description',
      header: 'Description',
      cell: ({ row }) => (
        <span className="text-body-sm text-fg-muted">{row.description}</span>
      ),
    },
    {
      id: 'date',
      header: 'Date',
      cell: ({ row }) => (
        <span className="text-body-sm text-fg-muted">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 max-w-md">
          <Input
            placeholder="Search by user or description..."
            value={filters.search ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            startIcon={<SearchIcon className="w-4 h-4" />}
          />
        </div>
        <select
          value={filters.type ?? 'all'}
          onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value as CreditTransaction['type'] | 'all' }))}
          className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
        >
          <option value="all">All Types</option>
          <option value="purchase">Purchase</option>
          <option value="grant">Grant</option>
          <option value="refund">Refund</option>
          <option value="usage">Usage</option>
          <option value="expiry">Expiry</option>
          <option value="promo">Promo</option>
        </select>
        <Button variant="secondary" onClick={() => refetch()}>
          <RefreshIcon className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Table */}
      <DataTable
        data={transactions}
        columns={columns}
        getRowId={(row) => row.id}
        isLoading={isLoading}
        hoverable
        emptyMessage="No transactions found"
        emptyIcon={<TransactionIcon className="w-12 h-12" />}
      />

      {data && (
        <div className="text-body-sm text-fg-muted">
          Showing {transactions.length} of {data.total} transactions
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Promo Codes Tab
// ============================================================================

function PromoCodesTab({ promoCodes }: { promoCodes: PromoCode[] }) {
  const [showModal, setShowModal] = useState(false)
  const [editingCode, setEditingCode] = useState<PromoCode | null>(null)

  const createCode = useCreatePromoCode()
  const updateCode = useUpdatePromoCode()
  const deleteCode = useDeletePromoCode()

  const handleSave = async (data: {
    code: string
    description?: string
    credits?: number
    discountPercent?: number
    maxUses?: number
    minPurchase?: number
    expiresAt?: string
    isActive?: boolean
  }) => {
    if (editingCode) {
      await updateCode.mutateAsync({ id: editingCode.id, ...data })
    } else {
      await createCode.mutateAsync(data)
    }
    setShowModal(false)
    setEditingCode(null)
  }

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this promo code?')) {
      await deleteCode.mutateAsync(id)
    }
  }

  const handleToggleActive = async (code: PromoCode) => {
    await updateCode.mutateAsync({
      id: code.id,
      isActive: !code.isActive,
    })
  }

  const columns: ColumnDef<PromoCode>[] = [
    {
      id: 'code',
      header: 'Code',
      cell: ({ row }) => (
        <div>
          <p className="text-label-sm text-fg font-mono font-semibold">{row.code}</p>
          {row.description && (
            <p className="text-body-xs text-fg-muted">{row.description}</p>
          )}
        </div>
      ),
    },
    {
      id: 'value',
      header: 'Value',
      cell: ({ row }) => (
        <div className="text-label-sm text-fg">
          {row.credits && <span>{row.credits} credits</span>}
          {row.discountPercent && <span>{row.discountPercent}% off</span>}
        </div>
      ),
    },
    {
      id: 'usage',
      header: 'Usage',
      cell: ({ row }) => (
        <div className="text-body-sm">
          <span className="text-fg tabular-nums">{row.usedCount}</span>
          {row.maxUses && (
            <span className="text-fg-muted"> / {row.maxUses}</span>
          )}
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const isExpired = row.expiresAt && new Date(row.expiresAt) < new Date()
        const isMaxed = row.maxUses && row.usedCount >= row.maxUses

        if (!row.isActive) {
          return <Badge variant="secondary" size="sm">Inactive</Badge>
        }
        if (isExpired) {
          return <Badge variant="warning" size="sm">Expired</Badge>
        }
        if (isMaxed) {
          return <Badge variant="secondary" size="sm">Maxed Out</Badge>
        }
        return <Badge variant="success" size="sm" dot>Active</Badge>
      },
    },
    {
      id: 'expires',
      header: 'Expires',
      cell: ({ row }) => (
        <span className="text-body-sm text-fg-muted">
          {row.expiresAt ? formatDate(row.expiresAt) : 'Never'}
        </span>
      ),
    },
  ]

  const rowActions: RowAction<PromoCode>[] = [
    {
      id: 'toggle',
      label: 'Toggle Active',
      onClick: (code) => handleToggleActive(code),
    },
    {
      id: 'edit',
      label: 'Edit',
      onClick: (code) => {
        setEditingCode(code)
        setShowModal(true)
      },
    },
    {
      id: 'delete',
      label: 'Delete',
      onClick: (code) => handleDelete(code.id),
      variant: 'danger',
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-body-sm text-fg-muted">
          Manage promotional codes for credit discounts and bonuses.
        </p>
        <Button
          variant="primary"
          onClick={() => {
            setEditingCode(null)
            setShowModal(true)
          }}
        >
          <PlusIcon className="w-4 h-4 mr-2" />
          New Promo Code
        </Button>
      </div>

      <DataTable
        data={promoCodes}
        columns={columns}
        getRowId={(row) => row.id}
        rowActions={rowActions}
        hoverable
        emptyMessage="No promo codes found"
        emptyIcon={<TagIcon className="w-12 h-12" />}
      />

      {/* Promo Code Modal */}
      <PromoCodeModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false)
          setEditingCode(null)
        }}
        code={editingCode}
        onSave={handleSave}
        isLoading={createCode.isPending || updateCode.isPending}
      />
    </div>
  )
}

function PromoCodeModal({
  isOpen,
  onClose,
  code,
  onSave,
  isLoading,
}: {
  isOpen: boolean
  onClose: () => void
  code: PromoCode | null
  onSave: (data: {
    code: string
    description?: string
    credits?: number
    discountPercent?: number
    maxUses?: number
    minPurchase?: number
    expiresAt?: string
    isActive?: boolean
  }) => Promise<void>
  isLoading: boolean
}) {
  const [formData, setFormData] = useState({
    code: code?.code ?? '',
    description: code?.description ?? '',
    credits: code?.credits ?? 0,
    discountPercent: code?.discountPercent ?? 0,
    maxUses: code?.maxUses ?? 0,
    minPurchase: code?.minPurchase ?? 0,
    expiresAt: code?.expiresAt?.split('T')[0] ?? '',
    isActive: code?.isActive ?? true,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSave({
      ...formData,
      description: formData.description || undefined,
      credits: formData.credits || undefined,
      discountPercent: formData.discountPercent || undefined,
      maxUses: formData.maxUses || undefined,
      minPurchase: formData.minPurchase || undefined,
      expiresAt: formData.expiresAt || undefined,
    })
  }

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={code ? 'Edit Promo Code' : 'New Promo Code'}
      size="md"
      requireAuth={true}
      requiredRole={['admin']}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Code"
          placeholder="e.g., WELCOME2024"
          value={formData.code}
          onChange={(e) => setFormData((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
          required
          disabled={!!code}
        />

        <Input
          label="Description"
          placeholder="Brief description..."
          value={formData.description}
          onChange={(e) => setFormData((f) => ({ ...f, description: e.target.value }))}
        />

        <div className="bg-info-bg border border-info/20 rounded-lg p-3">
          <p className="text-body-sm text-info">
            Set either bonus credits OR discount percentage (not both).
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Bonus Credits"
            type="number"
            min={0}
            value={formData.credits}
            onChange={(e) => setFormData((f) => ({ ...f, credits: parseInt(e.target.value) || 0, discountPercent: 0 }))}
          />
          <Input
            label="Discount (%)"
            type="number"
            min={0}
            max={100}
            value={formData.discountPercent}
            onChange={(e) => setFormData((f) => ({ ...f, discountPercent: parseInt(e.target.value) || 0, credits: 0 }))}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Max Uses (0 = unlimited)"
            type="number"
            min={0}
            value={formData.maxUses}
            onChange={(e) => setFormData((f) => ({ ...f, maxUses: parseInt(e.target.value) || 0 }))}
          />
          <Input
            label="Min Purchase (NGN)"
            type="number"
            min={0}
            value={formData.minPurchase}
            onChange={(e) => setFormData((f) => ({ ...f, minPurchase: parseInt(e.target.value) || 0 }))}
          />
        </div>

        <Input
          label="Expiry Date"
          type="date"
          value={formData.expiresAt}
          onChange={(e) => setFormData((f) => ({ ...f, expiresAt: e.target.value }))}
        />

        <div className="flex items-center">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) => setFormData((f) => ({ ...f, isActive: e.target.checked }))}
              className="w-4 h-4 rounded border-border text-brand accent-brand focus:ring-2 focus:ring-brand/20"
            />
            <span className="text-label-sm text-fg">Active</span>
          </label>
        </div>

        <ModalFooter>
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" loading={isLoading}>
            {code ? 'Save Changes' : 'Create Code'}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  )
}

// ============================================================================
// Bulk Grant Tab
// ============================================================================

function BulkGrantTab() {
  const [userIds, setUserIds] = useState('')
  const [credits, setCredits] = useState(10)
  const [reason, setReason] = useState('')
  const [result, setResult] = useState<{ successCount: number; failedCount: number } | null>(null)

  const bulkGrant = useBulkGrantCredits()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const ids = userIds
      .split(/[\n,]/)
      .map((id) => id.trim())
      .filter((id) => id.length > 0)

    if (ids.length === 0) {
      alert('Please enter at least one user ID')
      return
    }

    if (!reason.trim()) {
      alert('Please provide a reason for the credit grant')
      return
    }

    try {
      const res = await bulkGrant.mutateAsync({
        userIds: ids,
        credits,
        reason,
      })
      setResult(res)
      setUserIds('')
      setCredits(10)
      setReason('')
    } catch (error) {
      console.error('Bulk grant failed:', error)
    }
  }

  const userCount = userIds
    .split(/[\n,]/)
    .map((id) => id.trim())
    .filter((id) => id.length > 0).length

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h3 className="text-heading-md text-fg mb-2">Bulk Credit Grant</h3>
        <p className="text-body-sm text-fg-muted">
          Grant credits to multiple users at once. This is useful for promotional campaigns,
          compensation, or special rewards.
        </p>
      </div>

      {result && (
        <div className="mb-6 bg-success-bg border border-success/20 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckIcon className="w-5 h-5 text-success" />
            <span className="text-label-md text-success font-medium">Credits Granted Successfully</span>
          </div>
          <p className="text-body-sm text-fg">
            {result.successCount} users received credits.
            {result.failedCount > 0 && ` ${result.failedCount} failed.`}
          </p>
          <Button
            variant="ghost"
            size="sm"
            className="mt-2"
            onClick={() => setResult(null)}
          >
            Dismiss
          </Button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-label-sm font-medium text-fg mb-1.5">
            User IDs <span className="text-error">*</span>
          </label>
          <textarea
            value={userIds}
            onChange={(e) => setUserIds(e.target.value)}
            placeholder="Enter user IDs, one per line or comma-separated..."
            className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none font-mono"
            rows={6}
            required
          />
          <p className="text-body-xs text-fg-muted mt-1">
            {userCount} user{userCount !== 1 ? 's' : ''} entered
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Credits to Grant"
            type="number"
            min={1}
            value={credits}
            onChange={(e) => setCredits(parseInt(e.target.value) || 1)}
            required
          />
          <div className="flex items-end">
            <div className="bg-surface-cream rounded-lg px-4 py-2.5 flex-1">
              <p className="text-body-xs text-fg-muted">Total Credits</p>
              <p className="text-label-lg text-fg font-semibold tabular-nums">
                {formatNumber(credits * userCount)}
              </p>
            </div>
          </div>
        </div>

        <Input
          label="Reason"
          placeholder="e.g., Promotional campaign, Compensation, etc."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
        />

        <div className="bg-warning-bg border border-warning/20 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <WarningIcon className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-label-sm text-warning font-medium mb-1">
                This action cannot be undone
              </p>
              <p className="text-body-sm text-fg-muted">
                Credits will be immediately added to the selected users' wallets.
                Make sure you have verified the user IDs before proceeding.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button
            variant="secondary"
            type="button"
            onClick={() => {
              setUserIds('')
              setCredits(10)
              setReason('')
            }}
          >
            Clear
          </Button>
          <Button
            variant="primary"
            type="submit"
            loading={bulkGrant.isPending}
            disabled={userCount === 0}
          >
            Grant {formatNumber(credits * userCount)} Credits to {userCount} User{userCount !== 1 ? 's' : ''}
          </Button>
        </div>
      </form>
    </div>
  )
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-NG').format(num)
}

// ============================================================================
// Icons
// ============================================================================

function PackageIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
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

function TagIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6z" />
    </svg>
  )
}

function UsersIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  )
}

function CurrencyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function CoinIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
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

function EditIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
    </svg>
  )
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  )
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}

function WarningIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}
