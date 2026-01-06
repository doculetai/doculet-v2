/**
 * KYC Help Page
 *
 * KYC-specific help page with:
 * - KYC process overview
 * - Step-by-step guide
 * - Common issues
 * - FAQ
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, AlertCircle, HelpCircle } from 'lucide-react'
import { Button, Card, CardContent, CardHeader, Badge } from '@/interface/components/ui'

export const metadata: Metadata = {
  title: 'KYC Verification Help',
  description: 'Complete guide to KYC (Know Your Customer) verification on Doculet',
  openGraph: {
    title: 'KYC Verification Help | Doculet',
    description: 'Complete guide to KYC (Know Your Customer) verification on Doculet',
  },
}

// ============================================================================
// KYC Help Page Component
// ============================================================================

export default function KYCHelpPage() {
  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <section className="border-b border-border-light bg-surface-secondary">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <Link href="/help">
            <Button variant="outline" size="sm" className="flex items-center gap-2 mb-6">
              <ArrowLeft className="w-4 h-4" />
              Back to Help Center
            </Button>
          </Link>
          <h1 className="text-heading-2xl font-semibold text-fg mb-4">
            KYC Verification Help
          </h1>
          <p className="text-body-lg text-fg-muted">
            Complete guide to completing your Know Your Customer (KYC) verification on Doculet
          </p>
        </div>
      </section>

      {/* Content */}
      <section className="py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* Overview */}
          <Card className="mb-8">
            <CardHeader>
              <h2 className="text-heading-lg font-semibold text-fg">What is KYC?</h2>
            </CardHeader>
            <CardContent>
              <p className="text-body-md text-fg-muted mb-4">
                KYC (Know Your Customer) verification is a process that helps us verify your
                identity and ensure the security of our platform. This verification is required for
                certain features and helps protect both you and other users.
              </p>
              <div className="p-4 bg-brand-primary-subtle rounded-lg border border-brand-primary/20">
                <p className="text-body-sm text-fg">
                  <strong>Why is KYC required?</strong> KYC helps prevent fraud, ensures compliance
                  with regulations, and protects the integrity of our verification services.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Steps */}
          <Card className="mb-8">
            <CardHeader>
              <h2 className="text-heading-lg font-semibold text-fg">KYC Verification Steps</h2>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-brand-primary-subtle flex items-center justify-center text-brand font-semibold">
                      1
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-fg mb-2">BVN Verification</h3>
                    <p className="text-body-sm text-fg-muted mb-2">
                      Verify your Bank Verification Number (BVN) by entering it in the
                      verification form. We'll securely verify it with your bank.
                    </p>
                    <Badge variant="secondary">Required</Badge>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-brand-primary-subtle flex items-center justify-center text-brand font-semibold">
                      2
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-fg mb-2">NIN Verification</h3>
                    <p className="text-body-sm text-fg-muted mb-2">
                      Verify your National Identification Number (NIN) by entering it in the
                      verification form. We'll verify it with the National Identity Management
                      Commission (NIMC).
                    </p>
                    <Badge variant="secondary">Required</Badge>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-brand-primary-subtle flex items-center justify-center text-brand font-semibold">
                      3
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-fg mb-2">Face Verification</h3>
                    <p className="text-body-sm text-fg-muted mb-2">
                      Complete face verification by taking a selfie. We'll match it with your
                      identity documents to ensure you're the account owner.
                    </p>
                    <Badge variant="secondary">Required</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Common Issues */}
          <Card className="mb-8">
            <CardHeader>
              <h2 className="text-heading-lg font-semibold text-fg">Common Issues & Solutions</h2>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-surface-tertiary rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-status-warning flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-fg mb-1">BVN not found</h4>
                      <p className="text-body-sm text-fg-muted">
                        Make sure you're entering the correct BVN. If you don't have a BVN, you'll
                        need to register with your bank first.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="p-4 bg-surface-tertiary rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-status-warning flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-fg mb-1">NIN verification failed</h4>
                      <p className="text-body-sm text-fg-muted">
                        Ensure your NIN is correct and matches your registered details. If issues
                        persist, contact NIMC support.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="p-4 bg-surface-tertiary rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-status-warning flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-fg mb-1">Face verification failed</h4>
                      <p className="text-body-sm text-fg-muted">
                        Ensure good lighting, remove glasses or masks, and look directly at the
                        camera. Try again if the first attempt fails.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* FAQ */}
          <Card>
            <CardHeader>
              <h2 className="text-heading-lg font-semibold text-fg">Frequently Asked Questions</h2>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold text-fg mb-2">
                    How long does KYC verification take?
                  </h3>
                  <p className="text-body-sm text-fg-muted">
                    KYC verification typically takes 2-5 minutes to complete. Most verifications are
                    processed instantly, but some may require manual review which can take up to 24
                    hours.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-fg mb-2">Is my information secure?</h3>
                  <p className="text-body-sm text-fg-muted">
                    Yes, we use bank-level encryption and comply with all data protection
                    regulations. Your information is only used for verification purposes and is
                    never shared with third parties.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-fg mb-2">What if I don't have a BVN or NIN?</h3>
                  <p className="text-body-sm text-fg-muted">
                    BVN and NIN are required for KYC verification. If you don't have them, you'll
                    need to register with your bank (for BVN) or NIMC (for NIN) first.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-fg mb-2">
                    Can I use Doculet without completing KYC?
                  </h3>
                  <p className="text-body-sm text-fg-muted">
                    Some features require KYC verification, but you can still use basic features
                    without completing KYC. You'll be prompted to complete KYC when you try to
                    access restricted features.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* CTA */}
          <div className="mt-8 text-center">
            <Link href="/contact">
              <Button variant="outline" className="flex items-center gap-2 mx-auto">
                <HelpCircle className="w-4 h-4" />
                Still need help? Contact Support
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

