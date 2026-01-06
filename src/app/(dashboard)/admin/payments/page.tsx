'use client'

/**
 * Admin Payments Page
 *
 * Payment management and monitoring for administrators.
 */

import { useState } from 'react'
import Link from 'next/link'
import { Button, Card, CardContent, Badge, Input } from '@/interface/components/ui'
import { PaymentRefundModal } from '@/interface/components/admin/PaymentRefundModal'
import { usePayments } from '@/lib/react-query/hooks/payments'
import {
  CreditCard,
  DollarSign,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  Download,
} from 'lucide-react'
import { cn, formatCurrency, formatRelativeTime } from '@/lib/utils'
import { getStatusConfig, paymentStatusConfig } from '@/lib/utils/status'

// ============================================================================
// Types
// ============================================================================

type PaymentStatus = 'all' | 'success' | 'pending' | 'failed' | 'refunded' | 'expired'

// ============================================================================
// Main Component
// ============================================================================

export default function AdminPaymentsPage() {
  const [filter, setFilter] = useState<PaymentStatus>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPaymentForRefund, setSelectedPaymentForRefund] = useState<{
    reference: string
    amountKobo: number
    status: string
  } | null>(null)

  // Fetch payments from API
  const { data: paymentsData, isLoading } = usePayments(
    {
      status: filter === 'all' ? undefined : filter,
      email: searchQuery || undefined,
      sortBy: 'initiatedAt',
      sortOrder: 'desc',
    },
    1,
    50
  )

  const payments = paymentsData?.items || []

  // Calculate stats
  const totalRevenue = payments
    .filter((p) => p.status === 'success')
    .reduce((sum, p) => sum + p.amountKobo, 0)
  const pendingAmount = payments
    .filter((p) => p.status === 'pending')
    .reduce((sum, p) => sum + p.amountKobo, 0)

  const statusConfig = paymentStatusConfig

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Payments</h1>
          <p className="text-body-md text-fg-muted">Monitor and manage platform payments</p>
        </div>
        <Button variant="outline" className="flex items-center gap-2">
          <Download className="w-4 h-4" />
          Export
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-success-subtle flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-status-success" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Total Revenue</p>
                <p className="text-heading-md font-semibold text-fg">
                  {formatCurrency(totalRevenue)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-warning-subtle flex items-center justify-center">
                <Clock className="w-5 h-5 text-status-warning" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Pending</p>
                <p className="text-heading-md font-semibold text-fg">
                  {formatCurrency(pendingAmount)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Total Transactions</p>
                <p className="text-heading-md font-semibold text-fg">{payments.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-success-subtle flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-status-success" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Successful</p>
                <p className="text-heading-md font-semibold text-fg">
                  {payments.filter((p) => p.status === 'success').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted" />
              <Input
                type="text"
                placeholder="Search by user name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Filter className="w-4 h-4 text-fg-muted" />
              {(['all', 'completed', 'pending', 'failed', 'refunded'] as PaymentStatus[]).map(
                (status) => (
                  <button
                    key={status}
                    onClick={() => setFilter(status)}
                    className={cn(
                      'px-4 py-2 rounded-lg text-body-sm font-medium transition-colors',
                      filter === status
                        ? 'bg-brand text-white'
                        : 'bg-surface-tertiary text-fg hover:bg-surface-hover'
                    )}
                  >
                    {status === 'all' ? 'All' : statusConfig[status]?.label || status}
                  </button>
                )
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payments List */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Card key={i}>
              <CardContent className="pt-6">
                <div className="h-20 bg-surface-tertiary rounded animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : payments.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <CreditCard className="w-12 h-12 text-fg-muted mx-auto mb-4" />
              <h3 className="text-heading-md font-semibold text-fg mb-2">No payments found</h3>
              <p className="text-body-sm text-fg-muted">
                {searchQuery ? 'Try adjusting your search or filters' : 'No payments to display'}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {payments.map((payment) => {
            const config = getStatusConfig(payment.status, statusConfig)
            const StatusIcon = config.icon
            const canRefund = payment.status === 'success' && !payment.refundReference
            
            return (
              <Card key={payment.reference}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Link
                          href={`/admin/payments/${payment.reference}`}
                          className="font-medium text-fg hover:text-brand transition-colors"
                        >
                          {payment.email}
                        </Link>
                        {config && (
                          <Badge variant={config.variant} className="flex items-center gap-1">
                            <StatusIcon className="w-3 h-3" />
                            {config.label}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-body-sm text-fg-muted">
                        <span>{formatCurrency(payment.amountKobo)}</span>
                        <span className="capitalize">{payment.paymentMethod || 'N/A'}</span>
                        <span>{formatRelativeTime(payment.initiatedAt)}</span>
                        <span className="font-mono text-body-xs">{payment.reference}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link href={`/admin/payments/${payment.reference}`}>
                        <Button variant="outline" size="sm">
                          View Details
                        </Button>
                      </Link>
                      {canRefund && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setSelectedPaymentForRefund({
                              reference: payment.reference,
                              amountKobo: payment.amountKobo,
                              status: payment.status,
                            })
                          }
                        >
                          Refund
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Refund Modal */}
      {selectedPaymentForRefund && (
        <PaymentRefundModal
          isOpen={!!selectedPaymentForRefund}
          onClose={() => setSelectedPaymentForRefund(null)}
          payment={selectedPaymentForRefund}
          onSuccess={() => {
            // Refetch payments
            window.location.reload()
          }}
        />
      )}
    </div>
  )
}

