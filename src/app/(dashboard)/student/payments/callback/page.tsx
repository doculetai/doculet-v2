/**
 * Payment Callback Page
 *
 * Handles PayStack redirect after payment completion.
 * Verifies payment and redirects to payment details page.
 */

import { Suspense } from 'react'
import { PaymentCallbackClient } from './PaymentCallbackClient'
import { redirect } from 'next/navigation'

interface PaymentCallbackPageProps {
  searchParams: Promise<{ reference?: string; status?: string }>
}

export default async function PaymentCallbackPage({
  searchParams,
}: PaymentCallbackPageProps) {
  const params = await searchParams
  const reference = params.reference

  if (!reference) {
    // No reference provided, redirect to credits page
    redirect('/student/credits?error=missing_reference')
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Suspense
        fallback={
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-body-md text-fg-muted">Loading...</div>
          </div>
        }
      >
        <PaymentCallbackClient reference={reference} />
      </Suspense>
    </div>
  )
}

