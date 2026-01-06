/**
 * Admin Payment Details Page
 *
 * Displays detailed payment information for admin review and refund processing.
 */

import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { PaymentDetailsAdminClient } from './PaymentDetailsAdminClient'

interface PaymentDetailsPageProps {
  params: Promise<{ reference: string }>
}

export default async function AdminPaymentDetailsPage({
  params,
}: PaymentDetailsPageProps) {
  const { reference } = await params

  if (!reference) {
    redirect('/admin/payments?error=missing_reference')
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Suspense
        fallback={
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-body-md text-fg-muted">Loading payment details...</div>
          </div>
        }
      >
        <PaymentDetailsAdminClient reference={reference} />
      </Suspense>
    </div>
  )
}

