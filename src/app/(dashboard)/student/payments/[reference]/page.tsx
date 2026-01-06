/**
 * Payment Details Page
 *
 * Displays detailed information about a specific payment.
 */

import { Suspense } from 'react'
import { PaymentDetailsClient } from './PaymentDetailsClient'
import { redirect } from 'next/navigation'

interface PaymentDetailsPageProps {
  params: Promise<{ reference: string }>
}

export default async function PaymentDetailsPage({
  params,
}: PaymentDetailsPageProps) {
  const { reference } = await params

  if (!reference) {
    redirect('/student/credits?error=missing_reference')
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
        <PaymentDetailsClient reference={reference} />
      </Suspense>
    </div>
  )
}

