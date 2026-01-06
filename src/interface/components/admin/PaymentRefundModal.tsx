'use client'

/**
 * Payment Refund Modal Component
 *
 * Modal for processing payment refunds (admin only).
 */

import { useState } from 'react'
import { Modal, ModalFooter, Button, Input } from '@/interface/components/ui'
import { useRefundPayment } from '@/lib/react-query/hooks/payments'
import { AlertCircle, DollarSign } from 'lucide-react'

interface PaymentRefundModalProps {
  isOpen: boolean
  onClose: () => void
  payment: {
    reference: string
    amountKobo: number
    status: string
  }
  onSuccess?: () => void
}

export function PaymentRefundModal({
  isOpen,
  onClose,
  payment,
  onSuccess,
}: PaymentRefundModalProps) {
  const [reason, setReason] = useState('')
  const [partialAmount, setPartialAmount] = useState('')
  const [isPartial, setIsPartial] = useState(false)
  const refundPayment = useRefundPayment()

  const formatCurrency = (kobo: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(kobo / 100)
  }

  const handleSubmit = async () => {
    if (!reason.trim()) {
      alert('Refund reason is required')
      return
    }

    if (isPartial && partialAmount) {
      const amountKobo = parseInt(partialAmount) * 100
      if (amountKobo <= 0 || amountKobo > payment.amountKobo) {
        alert('Invalid partial refund amount')
        return
      }

      try {
        await refundPayment.mutateAsync({
          reference: payment.reference,
          reason: reason.trim(),
          amountKobo,
        })
        onSuccess?.()
        onClose()
        setReason('')
        setPartialAmount('')
        setIsPartial(false)
      } catch (err) {
        console.error('Failed to process refund:', err)
        alert(err instanceof Error ? err.message : 'Failed to process refund')
      }
    } else {
      // Full refund
      try {
        await refundPayment.mutateAsync({
          reference: payment.reference,
          reason: reason.trim(),
        })
        onSuccess?.()
        onClose()
        setReason('')
      } catch (err) {
        console.error('Failed to process refund:', err)
        alert(err instanceof Error ? err.message : 'Failed to process refund')
      }
    }
  }

  const handleClose = () => {
    if (!refundPayment.isPending) {
      setReason('')
      setPartialAmount('')
      setIsPartial(false)
      onClose()
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Process Refund"
      size="md"
    >
      <div className="space-y-6">
        {/* Payment Info */}
        <div className="p-4 bg-surface-tertiary rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-body-sm text-fg-muted">Payment Reference</span>
            <span className="text-body-sm font-mono text-fg">{payment.reference}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-body-sm text-fg-muted">Amount</span>
            <span className="text-body-md font-semibold text-fg">{formatCurrency(payment.amountKobo)}</span>
          </div>
        </div>

        {/* Refund Type */}
        <div>
          <label className="block text-label-sm text-fg mb-2">Refund Type</label>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setIsPartial(false)}
              className={`
                flex-1 px-4 py-2 rounded-lg text-label-sm font-medium transition-colors
                ${!isPartial
                  ? 'bg-brand text-white'
                  : 'bg-surface-tertiary text-fg hover:bg-surface-hover'
                }
              `}
            >
              Full Refund
            </button>
            <button
              type="button"
              onClick={() => setIsPartial(true)}
              className={`
                flex-1 px-4 py-2 rounded-lg text-label-sm font-medium transition-colors
                ${isPartial
                  ? 'bg-brand text-white'
                  : 'bg-surface-tertiary text-fg hover:bg-surface-hover'
                }
              `}
            >
              Partial Refund
            </button>
          </div>
        </div>

        {/* Partial Amount */}
        {isPartial && (
          <div>
            <label htmlFor="partialAmount" className="block text-label-sm text-fg mb-2">
              Refund Amount (₦)
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted" />
              <Input
                id="partialAmount"
                type="number"
                value={partialAmount}
                onChange={(e) => setPartialAmount(e.target.value.replace(/\D/g, ''))}
                placeholder="0"
                className="pl-10"
                min={1}
                max={payment.amountKobo / 100}
              />
            </div>
            <p className="text-body-xs text-fg-muted mt-1">
              Maximum: {formatCurrency(payment.amountKobo)}
            </p>
          </div>
        )}

        {/* Refund Reason */}
        <div>
          <label htmlFor="reason" className="block text-label-sm text-fg mb-2">
            Refund Reason <span className="text-status-error">*</span>
          </label>
          <textarea
            id="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Enter reason for refund..."
            rows={4}
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors resize-none"
            required
          />
        </div>

        {/* Warning */}
        <div className="flex items-start gap-3 p-4 bg-status-warning-subtle border border-status-warning/20 rounded-lg">
          <AlertCircle className="w-5 h-5 text-status-warning flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-body-sm text-fg font-medium mb-1">Refund Warning</p>
            <p className="text-body-xs text-fg-muted">
              This action cannot be undone. The refund will be processed immediately and the payment
              status will be updated to "refunded".
            </p>
          </div>
        </div>
      </div>

      <ModalFooter>
        <Button variant="outline" onClick={handleClose} disabled={refundPayment.isPending}>
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleSubmit}
          disabled={!reason.trim() || refundPayment.isPending || (isPartial && !partialAmount)}
          className="flex items-center gap-2"
        >
          {refundPayment.isPending ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <DollarSign className="w-4 h-4" />
              Process Refund
            </>
          )}
        </Button>
      </ModalFooter>
    </Modal>
  )
}

