'use client'

/**
 * Pricing Page
 *
 * Brex-style pricing page with clean design and clear tiers.
 */

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Check,
  ChevronDown,
  Sparkles,
  Building2,
  ArrowRight,
  Zap,
  BadgeCheck,
  Lock,
} from 'lucide-react'
// Metadata type not used in this client component
// MarketingLayout is provided by layout.tsx
import { Button } from '@/interface/components/ui'
import { JsonLd } from '@/interface/components/seo'
import { generateProductSchema, generateFAQSchema } from '@/lib/seo/schemas'
import { cn } from '@/lib/utils'

/* =============================================================================
   TYPES
   ============================================================================= */

interface VerificationTier {
  tier: string
  name: string
  description: string
  price_kobo: number
  price_formatted: string
  features: string[]
}

interface CreditPackage {
  id: string
  name: string
  credits_kobo: number
  credits_formatted: string
  price_kobo: number
  price_formatted: string
  discount_percent: number
  savings_formatted: string | null
  is_popular: boolean
  verification_counts: {
    ai_only: number
    bank_confirmed: number
    full: number
  }
}

/* =============================================================================
   DATA
   ============================================================================= */

const faqs = [
  {
    question: 'What banks do you support?',
    answer:
      'We support all major Nigerian banks through secure bank integration for instant statement verification.',
  },
  {
    question: 'How does pay-per-verification work?',
    answer:
      'You add credits to your wallet and each verification deducts based on the tier. AI-only costs the least, while Full verification costs more but provides maximum trust.',
  },
  {
    question: "What's the difference between verification tiers?",
    answer:
      'AI-Only uses AI to analyze documents. Bank Verified adds bank confirmation. Full adds identity verification for maximum trust.',
  },
  {
    question: 'Is my data secure?',
    answer:
      'Yes. We use bank-level encryption. Documents are processed securely and can be automatically deleted after verification.',
  },
  {
    question: 'Can universities verify my documents?',
    answer:
      'Yes! You can generate QR-coded certificates that universities can scan to verify authenticity. Each certificate links to a tamper-proof verification record.',
  },
]

const tierIcons = [Zap, BadgeCheck, Lock]

/* =============================================================================
   PAGE
   ============================================================================= */

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<'credits' | 'enterprise'>('credits')
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [tiers, setTiers] = useState<VerificationTier[]>([])
  const [packages, setPackages] = useState<CreditPackage[]>([])
  const [_isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function fetchPricing() {
      try {
        const [tiersRes, packagesRes] = await Promise.all([
          fetch('/api/credits/pricing'),
          fetch('/api/credits/packages'),
        ])

        const tiersData = await tiersRes.json()
        const packagesData = await packagesRes.json()

        if (tiersData.success) setTiers(tiersData.pricing)
        if (packagesData.success) setPackages(packagesData.packages)
      } catch (error) {
        console.error('Failed to fetch pricing:', error)
      } finally {
        setIsLoading(false)
      }
    }
    fetchPricing()
  }, [])

  // Fallback data
  const displayTiers =
    tiers.length > 0
      ? tiers
      : [
          {
            tier: 'ai_only',
            name: 'AI Verification',
            description: 'Quick AI-powered analysis',
            price_kobo: 50000,
            price_formatted: '₦500',
            features: [
              'AI document analysis',
              'Fraud detection',
              'Basic certificate',
              '~2 min processing',
            ],
          },
          {
            tier: 'bank_confirmed',
            name: 'Bank Verified',
            description: 'AI + direct bank confirmation',
            price_kobo: 200000,
            price_formatted: '₦2,000',
            features: [
              'Everything in AI Verification',
              'Bank verification confirmation',
              'Enhanced trust score',
              'Extended certificate validity',
            ],
          },
          {
            tier: 'full',
            name: 'Full Verification',
            description: 'Identity + bank verification',
            price_kobo: 500000,
            price_formatted: '₦5,000',
            features: [
              'Everything in Bank Verified',
              'Identity verification (BVN/NIN)',
              'Maximum trust score',
              'Priority processing',
              'Full compliance documentation',
            ],
          },
        ]

  const displayPackages =
    packages.length > 0
      ? packages
      : [
          {
            id: '1',
            name: 'Starter',
            credits_kobo: 500000,
            credits_formatted: '₦5,000',
            price_kobo: 500000,
            price_formatted: '₦5,000',
            discount_percent: 0,
            savings_formatted: null,
            is_popular: false,
            verification_counts: { ai_only: 10, bank_confirmed: 2, full: 1 },
          },
          {
            id: '2',
            name: 'Basic',
            credits_kobo: 1000000,
            credits_formatted: '₦10,000',
            price_kobo: 950000,
            price_formatted: '₦9,500',
            discount_percent: 5,
            savings_formatted: '₦500',
            is_popular: false,
            verification_counts: { ai_only: 20, bank_confirmed: 5, full: 2 },
          },
          {
            id: '3',
            name: 'Popular',
            credits_kobo: 2500000,
            credits_formatted: '₦25,000',
            price_kobo: 2250000,
            price_formatted: '₦22,500',
            discount_percent: 10,
            savings_formatted: '₦2,500',
            is_popular: true,
            verification_counts: { ai_only: 50, bank_confirmed: 12, full: 5 },
          },
          {
            id: '4',
            name: 'Pro',
            credits_kobo: 5000000,
            credits_formatted: '₦50,000',
            price_kobo: 4250000,
            price_formatted: '₦42,500',
            discount_percent: 15,
            savings_formatted: '₦7,500',
            is_popular: false,
            verification_counts: { ai_only: 100, bank_confirmed: 25, full: 10 },
          },
        ]

  return (
    <>
      {/* Structured Data */}
      <JsonLd
        data={[
          generateProductSchema(),
          generateFAQSchema(faqs),
        ]}
      />

      {/* Hero Section */}
      <section className="pt-32 pb-20 lg:pt-40 lg:pb-28 bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <p
              className="text-[11px] font-medium uppercase tracking-[0.1em] mb-4"
              style={{ color: 'var(--marketing-text-muted)' }}
            >
              PRICING
            </p>
            <h1
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-6"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Simple, transparent
              <br />
              <span style={{ color: 'var(--brand-primary)' }}>pricing</span>
            </h1>
            <p
              className="text-[18px] lg:text-[20px] leading-[1.5] max-w-xl mx-auto"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              No subscriptions. No commitments. Pay only for the verifications you need.
            </p>

            {/* Billing Toggle */}
            <div className="mt-10 inline-flex p-1.5 rounded-xl" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
              <button
                onClick={() => setBillingCycle('credits')}
                className={cn(
                  'px-6 py-3 rounded-lg text-sm font-semibold transition-all duration-200',
                  billingCycle === 'credits'
                    ? 'bg-white shadow-sm'
                    : ''
                )}
                style={{
                  color: billingCycle === 'credits' ? 'var(--marketing-text-primary)' : 'var(--marketing-text-muted)',
                }}
              >
                Pay Per Use
              </button>
              <button
                onClick={() => setBillingCycle('enterprise')}
                className={cn(
                  'px-6 py-3 rounded-lg text-sm font-semibold transition-all duration-200',
                  billingCycle === 'enterprise'
                    ? 'bg-white shadow-sm'
                    : ''
                )}
                style={{
                  color: billingCycle === 'enterprise' ? 'var(--marketing-text-primary)' : 'var(--marketing-text-muted)',
                }}
              >
                Enterprise
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Verification Tiers */}
      {billingCycle === 'credits' && (
        <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
          <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
            <div className="grid md:grid-cols-3 gap-5 max-w-[1000px] mx-auto">
              {displayTiers.map((tier, index) => {
                const isMiddle = index === 1
                const Icon = tierIcons[index] ?? Zap // Fallback to Zap if icon is undefined

                return (
                  <div
                    key={tier.tier}
                    className={cn(
                      'rounded-[12px] p-8 h-full flex flex-col transition-all duration-500 relative',
                      isMiddle
                        ? 'bg-[var(--brand-primary)] text-white shadow-2xl lg:scale-105'
                        : 'bg-white border hover:shadow-marketing-card-hover'
                    )}
                    style={{
                      borderColor: isMiddle ? 'transparent' : 'var(--marketing-border)',
                    }}
                  >
                    {isMiddle && (
                      <span
                        className="absolute -top-4 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-4 py-2 text-white text-xs font-bold rounded-full uppercase tracking-wider"
                        style={{ backgroundColor: 'var(--accent-teal)' }}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Recommended
                      </span>
                    )}

                    <div className="mb-6">
                      <div
                        className={cn(
                          'w-12 h-12 rounded-xl flex items-center justify-center mb-4',
                          isMiddle ? 'bg-white/20' : 'bg-[var(--brand-primary-subtle)]'
                        )}
                      >
                        <Icon className={cn('w-6 h-6', isMiddle ? 'text-white' : 'text-[var(--brand-primary)]')} />
                      </div>
                      <h3
                        className={cn(
                          'text-xl font-bold mb-2',
                          isMiddle ? 'text-white' : ''
                        )}
                        style={{
                          color: isMiddle ? 'white' : 'var(--marketing-text-primary)',
                        }}
                      >
                        {tier.name}
                      </h3>
                      <p
                        className={cn('text-sm mb-6', isMiddle ? 'text-white/80' : '')}
                        style={{
                          color: isMiddle ? 'rgba(255,255,255,0.8)' : 'var(--marketing-text-muted)',
                        }}
                      >
                        {tier.description}
                      </p>
                      <div className="flex items-baseline gap-1">
                        <span
                          className={cn(
                            'text-[48px] font-semibold tracking-[-0.02em] leading-none',
                            isMiddle ? 'text-white' : ''
                          )}
                          style={{
                            color: isMiddle ? 'white' : 'var(--marketing-text-primary)',
                          }}
                        >
                          {tier.price_formatted}
                        </span>
                        <span
                          className={cn('text-sm', isMiddle ? 'text-white/70' : '')}
                          style={{
                            color: isMiddle ? 'rgba(255,255,255,0.7)' : 'var(--marketing-text-muted)',
                          }}
                        >
                          / verification
                        </span>
                      </div>
                    </div>

                    <ul className="flex-1 space-y-3 mb-8">
                      {tier.features.map((feature, i) => (
                        <li
                          key={i}
                          className={cn(
                            'flex items-start gap-3 text-sm',
                            isMiddle ? 'text-white' : ''
                          )}
                          style={{
                            color: isMiddle ? 'white' : 'var(--marketing-text-primary)',
                          }}
                        >
                          <Check
                            className={cn(
                              'w-5 h-5 mt-0.5 flex-shrink-0',
                              isMiddle ? 'text-[var(--accent-teal)]' : 'text-[var(--status-success)]'
                            )}
                          />
                          {feature}
                        </li>
                      ))}
                    </ul>

                    <Link
                      href="/signup"
                      className={cn(
                        'inline-flex items-center justify-center gap-2 h-12 text-sm font-semibold rounded-xl transition-all duration-200',
                        isMiddle
                          ? 'bg-white text-[var(--brand-primary)] hover:bg-gray-100'
                          : 'bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)]'
                      )}
                    >
                      Get Started
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* Enterprise Tab */}
      {billingCycle === 'enterprise' && (
        <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
          <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
            <div className="max-w-2xl mx-auto bg-white rounded-[12px] border p-10 lg:p-12 text-center" style={{ borderColor: 'var(--marketing-border)' }}>
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6"
                style={{ backgroundColor: 'var(--brand-primary-subtle)' }}
              >
                <Building2 className="w-8 h-8" style={{ color: 'var(--brand-primary)' }} />
              </div>
              <h2
                className="text-3xl font-bold mb-3"
                style={{ color: 'var(--marketing-text-primary)' }}
              >
                Enterprise Plan
              </h2>
              <p
                className="mb-8 max-w-md mx-auto"
                style={{ color: 'var(--marketing-text-muted)' }}
              >
                Custom pricing for universities, organizations, and high-volume users.
              </p>
              <ul className="text-left max-w-sm mx-auto space-y-3 mb-10">
                {[
                  'Unlimited verifications',
                  'Dedicated account manager',
                  'Custom API integration',
                  'White-label certificates',
                  'Priority support (24/7)',
                  'SLA guarantees',
                ].map((feature) => (
                  <li key={feature} className="flex items-center gap-3 text-sm" style={{ color: 'var(--marketing-text-primary)' }}>
                    <Check className="w-5 h-5 flex-shrink-0" style={{ color: 'var(--status-success)' }} />
                    {feature}
                  </li>
                ))}
              </ul>
              <Link href="/contact">
                <Button
                  size="lg"
                  style={{ borderRadius: 'var(--marketing-button-radius)' }}
                >
                  Contact Sales
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Credit Packages */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center mb-16 max-w-2xl mx-auto">
            <p
              className="text-[11px] font-medium uppercase tracking-[0.1em] mb-4"
              style={{ color: 'var(--marketing-text-muted)' }}
            >
              CREDIT PACKAGES
            </p>
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Buy credits in bulk
            </h2>
            <p
              className="text-[18px] lg:text-[20px]"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Save up to 15% with credit packages. Credits never expire.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
            {displayPackages.map((pkg) => (
              <div
                key={pkg.id}
                className={cn(
                  'relative rounded-[12px] p-6 border-2 transition-all duration-500 hover:shadow-marketing-card-hover',
                  pkg.is_popular
                    ? 'border-[var(--brand-primary)]'
                    : ''
                )}
                style={{
                  borderColor: pkg.is_popular ? 'var(--brand-primary)' : 'var(--marketing-border)',
                  backgroundColor: pkg.is_popular ? 'var(--brand-primary-subtle)' : 'white',
                }}
              >
                {pkg.is_popular && (
                  <span
                    className="absolute -top-3 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-white text-xs font-bold rounded-full"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    <Sparkles className="w-3 h-3" />
                    Best Value
                  </span>
                )}

                <div className="mb-4">
                  <h4 className="text-lg font-bold" style={{ color: 'var(--marketing-text-primary)' }}>
                    {pkg.name}
                  </h4>
                  <p className="text-sm mt-1" style={{ color: 'var(--marketing-text-muted)' }}>
                    {pkg.credits_formatted} credits
                  </p>
                </div>

                <div className="mb-4">
                  <p className="text-[32px] font-bold" style={{ color: 'var(--marketing-text-primary)' }}>
                    {pkg.price_formatted}
                  </p>
                  {pkg.discount_percent > 0 && (
                    <p className="text-sm font-semibold mt-1" style={{ color: 'var(--status-success)' }}>
                      Save {pkg.discount_percent}%
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t" style={{ borderColor: 'var(--marketing-border)' }}>
                  <p
                    className="text-xs mb-2 font-medium uppercase tracking-wider"
                    style={{ color: 'var(--marketing-text-muted)' }}
                  >
                    Verifications:
                  </p>
                  <div className="flex gap-2 flex-wrap">
                    <span
                      className="text-xs font-semibold px-2.5 py-1 rounded-lg"
                      style={{
                        backgroundColor: 'var(--marketing-bg-light)',
                        color: 'var(--marketing-text-primary)',
                      }}
                    >
                      {pkg.verification_counts.ai_only} AI
                    </span>
                    <span
                      className="text-xs font-semibold px-2.5 py-1 rounded-lg"
                      style={{
                        backgroundColor: 'var(--marketing-bg-light)',
                        color: 'var(--marketing-text-primary)',
                      }}
                    >
                      {pkg.verification_counts.bank_confirmed} Bank
                    </span>
                    <span
                      className="text-xs font-semibold px-2.5 py-1 rounded-lg"
                      style={{
                        backgroundColor: 'var(--marketing-bg-light)',
                        color: 'var(--marketing-text-primary)',
                      }}
                    >
                      {pkg.verification_counts.full} Full
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link href="/signup">
              <Button
                size="lg"
                style={{ borderRadius: 'var(--marketing-button-radius)' }}
              >
                Get Started Free
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-12">
              <p
                className="text-[11px] font-medium uppercase tracking-[0.1em] mb-4"
                style={{ color: 'var(--marketing-text-muted)' }}
              >
                FAQ
              </p>
              <h2
                className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1]"
                style={{
                  color: 'var(--marketing-text-primary)',
                  letterSpacing: '-1.44px',
                }}
              >
                Common questions
              </h2>
            </div>

            <div
              className="bg-white rounded-[12px] border overflow-hidden"
              style={{ borderColor: 'var(--marketing-border)' }}
            >
              {faqs.map((faq, i) => (
                <div key={i} className={cn(i !== faqs.length - 1 && 'border-b')} style={{ borderColor: 'var(--marketing-border)' }}>
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full px-6 py-5 flex items-center justify-between text-left group"
                  >
                    <span
                      className="font-semibold pr-4 transition-colors"
                      style={{
                        color: openFaq === i ? 'var(--brand-primary)' : 'var(--marketing-text-primary)',
                      }}
                    >
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={cn(
                        'w-5 h-5 transition-transform duration-200 flex-shrink-0',
                        openFaq === i && 'rotate-180'
                      )}
                      style={{ color: 'var(--marketing-text-muted)' }}
                    />
                  </button>
                  <div
                    className={cn(
                      'overflow-hidden transition-all duration-200',
                      openFaq === i ? 'max-h-48 pb-5' : 'max-h-0'
                    )}
                  >
                    <p className="px-6 leading-relaxed" style={{ color: 'var(--marketing-text-muted)' }}>
                      {faq.answer}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section
        className="py-[72px] lg:py-[96px] text-white"
        style={{
          background: 'linear-gradient(to bottom right, var(--brand-primary), var(--brand-primary-active))',
        }}
      >
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold text-white leading-[1.1] mb-4"
              style={{ letterSpacing: '-1.44px' }}
            >
              Ready to get verified?
            </h2>
            <p
              className="text-[18px] lg:text-[20px] text-white/80 mb-8 max-w-lg mx-auto"
              style={{ letterSpacing: '-0.4px' }}
            >
              Get verified documents in minutes. No subscription required.
            </p>
            <Link href="/signup">
              <Button
                size="lg"
                variant="outline"
                className="!bg-white !text-[var(--brand-primary)] hover:!bg-gray-100 font-semibold rounded-[10px] px-8 border-white/20"
              >
                Create Free Account
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
