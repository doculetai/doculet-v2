'use client'

/**
 * Payment Details Client Component
 *
 * Displays full payment information including status, timeline, and metadata.
 */

import { usePayment, useVerifyPayment } from '@/lib/react-query/hooks/payments'
import { Button, Badge, Card, CardContent, CardHeader } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import {
  Clock,
  CreditCard,
  Receipt,
  RefreshCw,
  ArrowLeft,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { cn, formatCurrency } from '@/lib/utils'
import { format } from 'date-fns'
import { getStatusConfig, paymentStatusConfig } from '@/lib/utils/status'

interface PaymentDetailsClientProps {
  reference: string
}

export function PaymentDetailsClient({ reference }: PaymentDetailsClientProps) {
  const router = useRouter()
  const { data: payment, isLoading, error, refetch } = usePayment(reference)
  const verifyPayment = useVerifyPayment()

  // Currency formatting and status config now imported from @/lib/utils

  // Handle verify payment
  const handleVerify = async () => {
    try {
      await verifyPayment.mutateAsync(reference)
      refetch()
    } catch (err) {
      console.error('Failed to verify payment:', err)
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
  if (error || !payment) {
    return (
      <EmptyState
        variant="generic"
        title="Payment Not Found"
        description={error instanceof Error ? error.message : 'Unable to load payment details.'}
        actionLabel="Back to Credits"
        onAction={() => router.push('/student/credits')}
      />
    )
  }

  const statusConfig = getStatusConfig(payment.status, paymentStatusConfig)
  const StatusIcon = statusConfig.icon
  const packageInfo = payment.metadata?.packageId as string | undefined
  const billingCycle = payment.metadata?.billingCycle as string | undefined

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
        {payment.status === 'pending' && (
          <Button
            variant="secondary"
            onClick={handleVerify}
            disabled={verifyPayment.isPending}
            className="flex items-center gap-2"
          >
            <RefreshCw className={cn('w-4 h-4', verifyPayment.isPending && 'animate-spin')} />
            Verify Payment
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
              {StatusIcon && <StatusIcon className="w-5 h-5" />}
              <div>
                <h2 className="text-heading-md text-fg">Payment Status</h2>
                <p className="text-body-sm text-fg-muted">Current payment status</p>
              </div>
            </div>
            <Badge variant={statusConfig.variant} size="md">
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
              <p className="text-body-sm text-fg">{format(new Date(payment.initiatedAt), 'PPp')}</p>
            </div>
            {payment.completedAt && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Completed</p>
                <p className="text-body-sm text-fg">{format(new Date(payment.completedAt), 'PPp')}</p>
              </div>
            )}
            {payment.failedAt && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Failed</p>
                <p className="text-body-sm text-fg">{format(new Date(payment.failedAt), 'PPp')}</p>
              </div>
            )}
            {payment.refundedAt && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Refunded</p>
                <p className="text-body-sm text-fg">{format(new Date(payment.refundedAt), 'PPp')}</p>
              </div>
            )}
            {payment.expiresAt && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Expires</p>
                <p className="text-body-sm text-fg">{format(new Date(payment.expiresAt), 'PPp')}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Package Information */}
      {(packageInfo || billingCycle) && (
        <Card>
          <CardHeader>
            <h3 className="text-heading-md text-fg">Package Information</h3>
          </CardHeader>
          <CardContent className="space-y-2">
            {packageInfo && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Package</p>
                <p className="text-body-sm text-fg capitalize">{packageInfo}</p>
              </div>
            )}
            {billingCycle && (
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Billing Cycle</p>
                <p className="text-body-sm text-fg capitalize">{billingCycle}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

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
          onClick={() => router.push('/student/credits')}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Credits
        </Button>
        {payment.status === 'success' && (
          <Button
            variant="secondary"
            className="flex items-center gap-2"
            onClick={() => {
              // Download receipt
              window.open(`/api/v2/payments/${payment.reference}/receipt`, '_blank')
            }}
          >
            <Receipt className="w-4 h-4" />
            Download Receipt
          </Button>
        )}
      </div>
    </div>
  )
}

