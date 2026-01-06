'use client'

/**
 * Admin Payment Details Client Component
 *
 * Admin view of payment details with refund functionality.
 */

import { usePayment } from '@/lib/react-query/hooks/payments'
import { Button, Badge, Card, CardContent, CardHeader } from '@/interface/components/ui'
import { PaymentRefundModal } from '@/interface/components/admin/PaymentRefundModal'
import { EmptyState } from '@/interface/components/student'
import {
  Clock,
  CreditCard,
  ArrowLeft,
  DollarSign,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { cn, formatCurrency, formatDateTime } from '@/lib/utils'
import { getStatusConfig, paymentStatusConfig } from '@/lib/utils/status'

interface PaymentDetailsAdminClientProps {
  reference: string
}

export function PaymentDetailsAdminClient({ reference }: PaymentDetailsAdminClientProps) {
  const router = useRouter()
  const { data: payment, isLoading, error, refetch } = usePayment(reference)
  const [showRefundModal, setShowRefundModal] = useState(false)

  // Currency and date formatting now imported from @/lib/utils
  // Status config now imported from @/lib/utils/status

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
  if (error || !payment) {
    return (
      <EmptyState
        variant="generic"
        title="Payment Not Found"
        description={error instanceof Error ? error.message : 'Unable to load payment details.'}
        actionLabel="Back to Payments"
        onAction={() => router.push('/admin/payments')}
      />
    )
  }

  const statusConfig = getStatusConfig(payment.status, paymentStatusConfig)
  const canRefund = payment.status === 'success'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <div>
            <h1 className="text-heading-xl font-semibold text-fg">Payment Details</h1>
            <p className="text-body-sm text-fg-muted mt-1">Reference: {payment.reference}</p>
          </div>
        </div>
        {canRefund && (
          <Button
            variant="primary"
            onClick={() => setShowRefundModal(true)}
            className="flex items-center gap-2"
          >
            <DollarSign className="w-4 h-4" />
            Process Refund
          </Button>
        )}
      </div>

      {/* Status Card */}
      <Card className={cn(
        'border-2',
        payment.status === 'success' && 'border-status-success/20',
        payment.status === 'failed' && 'border-status-error/20',
        payment.status === 'pending' && 'border-status-warning/20'
      )}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {statusConfig.icon && <statusConfig.icon className="w-5 h-5" />}
              <div>
                <h2 className="text-heading-md text-fg">Payment Status</h2>
                <p className="text-body-sm text-fg-muted">Current payment status</p>
              </div>
            </div>
            <Badge variant={statusConfig.variant}>
              {statusConfig.label}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-label-sm text-fg-muted mb-1">Amount</p>
              <p className="text-display-md font-bold text-fg">{formatCurrency(payment.amountKobo)}</p>
            </div>
            <div>
              <p className="text-label-sm text-fg-muted mb-1">Payment Method</p>
              <p className="text-label-md text-fg capitalize">
                {payment.paymentMethod || 'Not specified'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Payment Details */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-brand" />
              <h3 className="text-heading-md text-fg">Payment Information</h3>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-label-sm text-fg-muted mb-1">User ID</p>
              <p className="text-body-sm text-fg font-mono">{payment.userId}</p>
            </div>
            <div>
              <p className="text-label-sm text-fg-muted mb-1">Reference</p>
              <p className="text-body-sm text-fg font-mono">{payment.reference}</p>
            </div>
            {payment.providerReference && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Provider Reference</p>
                <p className="text-body-sm text-fg font-mono">{payment.providerReference}</p>
              </div>
            )}
            {payment.authorizationCode && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Authorization Code</p>
                <p className="text-body-sm text-fg font-mono">{payment.authorizationCode}</p>
              </div>
            )}
            <div>
              <p className="text-label-sm text-fg-muted mb-1">Email</p>
              <p className="text-body-sm text-fg">{payment.email}</p>
            </div>
            <div>
              <p className="text-label-sm text-fg-muted mb-1">Description</p>
              <p className="text-body-sm text-fg">{payment.description}</p>
            </div>
          </CardContent>
        </Card>

        {/* Timeline */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-brand" />
              <h3 className="text-heading-md text-fg">Timeline</h3>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-label-sm text-fg-muted mb-1">Initiated</p>
              <p className="text-body-sm text-fg">{formatDateTime(payment.initiatedAt)}</p>
            </div>
            {payment.completedAt && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Completed</p>
                <p className="text-body-sm text-fg">{formatDateTime(payment.completedAt)}</p>
              </div>
            )}
            {payment.failedAt && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Failed</p>
                <p className="text-body-sm text-fg">{formatDateTime(payment.failedAt)}</p>
              </div>
            )}
            {payment.refundedAt && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Refunded</p>
                <p className="text-body-sm text-fg">{formatDateTime(payment.refundedAt)}</p>
              </div>
            )}
            {payment.expiresAt && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Expires</p>
                <p className="text-body-sm text-fg">{formatDateTime(payment.expiresAt)}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Failure/Refund Information */}
      {(payment.failureReason || payment.refundReason) && (
        <Card className={payment.failureReason ? 'border-status-error/20' : ''}>
          <CardHeader>
            <h3 className="text-heading-md text-fg">
              {payment.failureReason ? 'Failure Details' : 'Refund Details'}
            </h3>
          </CardHeader>
          <CardContent className="space-y-2">
            {payment.failureReason && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Reason</p>
                <p className="text-body-sm text-fg">{payment.failureReason}</p>
              </div>
            )}
            {payment.failureCode && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Error Code</p>
                <p className="text-body-sm text-fg font-mono">{payment.failureCode}</p>
              </div>
            )}
            {payment.refundReason && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Refund Reason</p>
                <p className="text-body-sm text-fg">{payment.refundReason}</p>
              </div>
            )}
            {payment.refundReference && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Refund Reference</p>
                <p className="text-body-sm text-fg font-mono">{payment.refundReference}</p>
              </div>
            )}
            {payment.refundedBy && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Refunded By</p>
                <p className="text-body-sm text-fg">{payment.refundedBy}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        <Button
          variant="outline"
          onClick={() => router.push('/admin/payments')}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Payments
        </Button>
      </div>

      {/* Refund Modal */}
      {showRefundModal && (
        <PaymentRefundModal
          isOpen={showRefundModal}
          onClose={() => setShowRefundModal(false)}
          payment={{
            reference: payment.reference,
            amountKobo: payment.amountKobo,
            status: payment.status,
          }}
          onSuccess={() => {
            refetch()
            setShowRefundModal(false)
          }}
        />
      )}
    </div>
  )
}

