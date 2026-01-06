/**
 * Payment Preferences Settings Page
 *
 * Server component that loads payment preferences and renders the client form.
 */

import { Suspense } from 'react'
import { PaymentPreferencesClient } from './PaymentPreferencesClient'

export default function PaymentPreferencesPage() {
  return (
    <div className="space-y-6">
      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
            <div className="h-64 bg-surface-tertiary rounded-xl animate-pulse" />
          </div>
        }
      >
        <PaymentPreferencesClient />
      </Suspense>
    </div>
  )
}

