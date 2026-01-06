'use client'

/**
 * Landing Page
 *
 * Brex-style homepage with clean design, large typography, and clear sections.
 */

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  Check,
  ChevronDown,
  Shield,
  Building2,
  FileCheck,
  Globe,
  Lock,
  Upload,
  Send,
  GraduationCap,
  Users,
  School,
} from 'lucide-react'
import { FeaturesSection, TestimonialCarousel } from '@/interface/components/marketing'
import { Button } from '@/interface/components/ui'
import { JsonLd } from '@/interface/components/seo'
import {
  generateOrganizationSchema,
  generateWebSiteSchema,
  generateProductSchema,
} from '@/lib/seo/schemas'
import { cn } from '@/lib/utils'

/* =============================================================================
   DATA
   ============================================================================= */

const universities = [
  'Stanford University',
  'MIT',
  'Harvard University',
  'Columbia University',
  'Yale University',
  'Princeton University',
]

const features = [
  {
    icon: <Building2 className="w-7 h-7" />,
    title: 'Bank Verification',
    description: 'Bank verification via secure APIs for instant statement verification.',
  },
  {
    icon: <Shield className="w-7 h-7" />,
    title: 'AI Fraud Detection',
    description: '99.7% accuracy in detecting document tampering.',
  },
  {
    icon: <Lock className="w-7 h-7" />,
    title: 'Identity Verification',
    description: 'Identity verification ensures document ownership.',
  },
  {
    icon: <FileCheck className="w-7 h-7" />,
    title: 'Instant Certificates',
    description: 'Generate tamper-proof PDF certificates with QR codes.',
  },
  {
    icon: <Globe className="w-7 h-7" />,
    title: 'Secure Sharing',
    description: 'Share verified documents with any university worldwide.',
  },
]

// Stats data - currently unused but kept for future use
// const stats = [
//   { value: '500+', label: 'Early Adopters' },
//   { value: '₦850M', label: 'Funds Verified' },
//   { value: '98%', label: 'Accuracy Rate' },
//   { value: '<2min', label: 'Processing Time' },
// ]

const steps = [
  {
    number: '01',
    icon: Upload,
    title: 'Upload',
    description: 'Drag & drop your bank statement or connect your bank account.',
  },
  {
    number: '02',
    icon: Shield,
    title: 'Verify',
    description: 'AI analyzes while bank verification confirms authenticity.',
  },
  {
    number: '03',
    icon: Send,
    title: 'Share',
    description: 'Get a tamper-proof certificate with QR code to share.',
  },
]

const personas = [
  {
    icon: GraduationCap,
    title: 'Students',
    description: 'Upload documents, verify identity, and share credentials with universities.',
    features: ['Document upload', 'Bank verification', 'Identity verification', 'Share links'],
  },
  {
    icon: Users,
    title: 'Sponsors',
    description: 'Provide attestations and verify capacity to support students.',
    features: ['KYC verification', 'Attestation workflow', 'Student management', 'Analytics'],
  },
  {
    icon: School,
    title: 'Universities',
    description: 'Verify documents via API and manage applications.',
    features: ['API integration', 'Bulk verification', 'Application review', 'Team collaboration'],
  },
]

const testimonials = [
  {
    quote: 'Doculet made my visa application so much easier. I got my bank statement verified in minutes instead of waiting weeks.',
    author: 'Chidi Eze',
    role: 'Graduate Student',
    org: 'Stanford University',
  },
  {
    quote: 'As a Nigerian student applying to US universities, Doculet made verification seamless. The trust score gave me confidence my documents would be accepted.',
    author: 'Amina Bello',
    role: 'Undergraduate Student',
    org: 'MIT',
  },
  {
    quote: 'Doculet transformed our admission verification. What took weeks now takes minutes, and we\'ve seen a 40% reduction in fraudulent documents.',
    author: 'Dr. Amara Okonkwo',
    role: 'Director of Admissions',
    org: 'Lagos Business School',
  },
]

const faqs = [
  {
    question: 'How does bank verification work?',
    answer: 'We verify your statement through secure bank connections to confirm authenticity.',
  },
  {
    question: 'Is my banking data safe?',
    answer: 'Yes. We use bank-grade encryption and delete data after verification.',
  },
  {
    question: 'Which universities accept Doculet?',
    answer: 'Any university can verify our certificates via QR code. Over 500 universities already accept our documents.',
  },
  {
    question: 'How long does verification take?',
    answer: 'Most verifications complete in under 2 minutes.',
  },
]

/* =============================================================================
   COMPONENTS
   ============================================================================= */

function EmailSignupForm({ variant: _variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setIsLoading(true)
    sessionStorage.setItem('signup_email', email)
    router.push('/signup')
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          className={cn(
            'flex-1 h-12 px-4 rounded-[10px] text-[15px]',
            'transition-all duration-200',
            'focus:outline-none focus:ring-2',
            'bg-white border text-[var(--foreground-dark)] placeholder:text-[var(--foreground-muted-alt)]',
            'focus:ring-[var(--brand-primary)]/20 focus:border-[var(--brand-primary)]'
          )}
          style={{ borderColor: 'var(--border-subtle)' }}
          required
        />
        <button
          type="submit"
          disabled={isLoading}
          className={cn(
            'h-12 px-6 rounded-[10px] font-medium text-[15px]',
            'inline-flex items-center justify-center gap-2',
            'transition-all duration-200',
            'disabled:opacity-60 disabled:cursor-not-allowed',
            'hover:-translate-y-0.5 hover:shadow-lg',
            'bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)]'
          )}
        >
          {isLoading ? 'Loading...' : 'Sign up'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </form>
  )
}

function FAQItem({
  question,
  answer,
  isOpen,
  onToggle,
}: {
  question: string
  answer: string
  isOpen: boolean
  onToggle: () => void
}) {
  return (
    <div className="border-b last:border-0" style={{ borderColor: 'var(--border-subtle)' }}>
      <button
        onClick={onToggle}
        className="w-full py-5 flex items-center justify-between text-left group"
      >
        <span
          className="font-medium pr-4 transition-colors"
          style={{
            color: isOpen ? 'var(--brand-primary)' : 'var(--foreground-dark)',
          }}
        >
          {question}
        </span>
        <ChevronDown
          className={cn(
            'w-5 h-5 transition-transform duration-200 flex-shrink-0',
            isOpen && 'rotate-180'
          )}
          style={{ color: 'var(--foreground-muted-alt)' }}
        />
      </button>
      <div
        className={cn(
          'overflow-hidden transition-all duration-200',
          isOpen ? 'max-h-40 pb-5' : 'max-h-0'
        )}
      >
        <p className="leading-relaxed pr-8" style={{ color: 'var(--foreground-muted-alt)' }}>
          {answer}
        </p>
      </div>
    </div>
  )
}

/* =============================================================================
   PAGE
   ============================================================================= */

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null)



  return (
    <>
      {/* Structured Data */}
      <JsonLd
        data={[
          generateOrganizationSchema({ includeContactPoint: true }),
          generateWebSiteSchema({ includeSearch: true }),
          generateProductSchema(),
        ]}
      />

      {/* ===== HERO ===== */}
      <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-28 bg-white overflow-hidden">
        {/* Background gradient shapes */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-gradient-to-br from-[var(--brand-primary)]/10 to-[var(--brand-primary)]/5 rounded-full blur-3xl" />
          <div className="absolute top-1/2 -left-40 w-96 h-96 bg-gradient-to-br from-[var(--brand-primary)]/5 to-[var(--brand-primary)]/10 rounded-full blur-3xl" />
        </div>

        <div className="max-w-[1200px] mx-auto px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left: Content */}
            <div>
              {/* Early Access Badge */}
              <div
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-6 backdrop-blur-sm"
                style={{
                  backgroundColor: 'var(--brand-primary-subtle)',
                  border: '1px solid var(--brand-primary-subtle)',
                }}
              >
                <span className="relative flex h-2 w-2">
                  <span
                    className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  />
                  <span
                    className="relative inline-flex rounded-full h-2 w-2"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  />
                </span>
                <span
                  className="text-sm font-medium"
                  style={{ color: 'var(--brand-primary)' }}
                >
                  Early Access
                </span>
              </div>

              <h1
                className="text-[42px] sm:text-[56px] lg:text-[72px] font-semibold leading-none tracking-[-0.02em] mb-6"
                style={{ color: 'var(--foreground-dark)' }}
              >
                Finance verification
                <br />
                <span style={{ color: 'var(--brand-primary)' }}>built for speed</span>
              </h1>
              <p
                className="text-[18px] lg:text-[20px] leading-[1.2] tracking-[-0.02em] max-w-xl mb-8"
                style={{ color: 'var(--foreground-muted-alt)' }}
              >
                Get bank-verified proof of funds in 24 hours. Faster university applications for Nigerian students.
              </p>
              <div className="mb-8">
                <EmailSignupForm variant="light" />
              </div>
            </div>

            {/* Right: Dashboard Preview - Clean & Straight */}
            <div className="relative hidden lg:block">
              <div
                className="relative w-[540px] bg-white rounded-2xl overflow-hidden border"
                style={{
                  borderColor: 'var(--border-subtle)',
                  boxShadow: `
                    0 1px 3px rgba(0,0,0,0.04),
                    0 4px 12px rgba(0,0,0,0.06),
                    0 16px 48px rgba(0,0,0,0.08)
                  `,
                }}
              >
                {/* App Header */}
                <div className="px-5 py-4 bg-white border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: 'var(--brand-primary)' }}
                      >
                        <Shield className="w-4 h-4 text-white" />
                      </div>
                      <span className="text-sm font-medium" style={{ color: 'var(--foreground-dark)' }}>
                        Doculet
                      </span>
                    </div>
                  </div>
                </div>

                {/* Dashboard Content */}
                <div className="p-5" style={{ backgroundColor: 'var(--surface-cream-dark)' }}>
                  <div className="flex items-start justify-between mb-5">
                    <div>
                      <p
                        className="text-[11px] font-medium uppercase tracking-wider mb-0.5"
                        style={{ color: 'var(--foreground-muted-alt)' }}
                      >
                        Welcome back
                      </p>
                      <p
                        className="text-xl font-semibold tracking-tight"
                        style={{ color: 'var(--foreground-dark)' }}
                      >
                        Adaora Okonkwo
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className="text-[11px] font-medium uppercase tracking-wider mb-0.5"
                        style={{ color: 'var(--foreground-muted-alt)' }}
                      >
                        Trust Score
                      </p>
                      <p className="text-xl font-bold tracking-tight" style={{ color: 'var(--status-success)' }}>
                        96%
                      </p>
                    </div>
                  </div>

                  {/* Stats Cards */}
                  <div className="grid grid-cols-3 gap-3 mb-5">
                    {[
                      { label: 'Total Verified', value: '₦16.7M', sub: '4 statements', accent: 'bg-emerald-500' },
                      { label: 'Documents', value: '5', sub: '2 pending', accent: 'bg-[var(--brand-primary)]' },
                      { label: 'Shared Links', value: '12', sub: '3 active', accent: 'bg-orange-500' },
                    ].map((stat, i) => (
                      <div
                        key={i}
                        className="bg-white rounded-xl p-4 border"
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <div className={`w-2 h-2 rounded-full ${stat.accent}`} />
                          <p
                            className="text-[10px] font-medium uppercase tracking-wider"
                            style={{ color: 'var(--foreground-muted-alt)' }}
                          >
                            {stat.label}
                          </p>
                        </div>
                        <p
                          className="text-2xl font-bold tracking-tight"
                          style={{ color: 'var(--foreground-dark)' }}
                        >
                          {stat.value}
                        </p>
                        <p className="text-[11px]" style={{ color: 'var(--foreground-muted-alt)' }}>
                          {stat.sub}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== PERSONA FEATURES ===== */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center mb-12 lg:mb-16">
            <p
              className="text-[18px] lg:text-[20px] max-w-[600px] mx-auto leading-[1.5]"
              style={{
                color: 'var(--foreground-muted-alt)',
                letterSpacing: '-0.4px',
              }}
            >
              Tools tailored for students, sponsors, and universities.
            </p>
          </div>

          <div data-persona-grid className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-[1000px] mx-auto items-stretch">
            {personas.map((persona, i) => {
              const Icon = persona.icon
              return (
                <div
                  key={i}
                  data-persona-index={i}
                  className="group relative bg-white rounded-[12px] p-8 border transition-all duration-500 hover:shadow-card-marketing-hover w-full flex flex-col"
                  style={{ 
                    borderColor: 'var(--border-subtle)',
                    borderWidth: '1px',
                    borderStyle: 'solid',
                    minHeight: '100%',
                  }}
                >
                  {/* Icon with gradient background */}
                  <div
                    data-icon-container
                    className="w-14 h-14 rounded-[10px] flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300"
                    style={{
                      background: 'linear-gradient(to bottom right, var(--brand-primary), var(--brand-primary-active))',
                    }}
                  >
                    <Icon className="w-7 h-7 text-white" />
                  </div>

                  <h3
                    className="text-[20px] font-semibold mb-2"
                    style={{
                      color: 'var(--foreground-dark)',
                      letterSpacing: '-0.4px',
                    }}
                  >
                    {persona.title}
                  </h3>
                  <p
                    className="text-[16px] leading-[1.5] mb-6"
                    style={{
                      color: 'var(--foreground-muted-alt)',
                      letterSpacing: '-0.32px',
                    }}
                  >
                    {persona.description}
                  </p>

                  <ul className="space-y-2 flex-1">
                    {persona.features.map((feature, j) => (
                      <li key={j} className="flex items-center gap-2 text-sm" style={{ color: 'var(--foreground-muted-alt)' }}>
                        <Check className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--brand-primary)' }} />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ===== SOCIAL PROOF - University Logos ===== */}
      <section className="py-12" style={{ backgroundColor: 'var(--surface-cream-dark)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <p
            className="text-center text-xs font-medium uppercase tracking-[0.1em] mb-8 font-mono"
            style={{ color: 'var(--foreground-muted-alt)' }}
          >
            Trusted by students accepted to
          </p>
          <div className="flex flex-wrap justify-center items-center gap-8 lg:gap-12">
            {universities.map((uni) => (
              <span
                key={uni}
                className="transition-colors font-medium text-sm"
                style={{ color: 'var(--foreground-muted-alt)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--foreground-dark)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--foreground-muted-alt)'
                }}
              >
                {uni}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FEATURES GRID ===== */}
      <FeaturesSection
        title="Everything you need"
        description="A complete platform for document verification, identity authentication, and sponsorship management."
        features={features}
      />

      {/* ===== WORKFLOW - Enhanced Visual ===== */}
      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--surface-cream-dark)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          {/* Section header */}
          <div className="text-center mb-12 lg:mb-16">
            <p
              className="text-[11px] font-medium uppercase tracking-[0.1em] mb-4"
              style={{ color: 'var(--foreground-muted-alt)' }}
            >
              How It Works
            </p>
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
              style={{
                color: 'var(--foreground-dark)',
                letterSpacing: '-1.44px',
              }}
            >
              Three simple steps
            </h2>
            <p
              className="text-[18px] lg:text-[20px] max-w-[600px] mx-auto leading-[1.5]"
              style={{
                color: 'var(--foreground-muted-alt)',
                letterSpacing: '-0.4px',
              }}
            >
              From upload to verified certificate in minutes, not weeks.
            </p>
          </div>

          {/* Steps grid */}
          <div className="grid md:grid-cols-3 gap-5 max-w-[1000px] mx-auto">
            {steps.map((step, i) => (
              <div
                key={i}
                className="group relative bg-white rounded-[12px] p-8 border transition-all duration-500 hover:shadow-card-marketing-hover hover:-translate-y-1"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                {/* Number badge */}
                <div
                  className="w-12 h-12 rounded-[10px] flex items-center justify-center mb-6 transition-all duration-300 group-hover:scale-110"
                  style={{
                    backgroundColor: 'var(--foreground-dark)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--brand-primary)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--foreground-dark)'
                  }}
                >
                  <span className="text-white font-semibold text-[18px]">{step.number}</span>
                </div>

                {/* Icon */}
                <div
                  className="w-14 h-14 rounded-[10px] flex items-center justify-center mb-5 transition-all duration-300"
                  style={{
                    backgroundColor: 'var(--brand-primary-subtle)',
                  }}
                >
                  <step.icon className="w-7 h-7" style={{ color: 'var(--brand-primary)' }} />
                </div>

                                  <h3
                                    className="text-[20px] font-semibold mb-2"
                                    style={{
                                      color: 'var(--foreground-dark)',
                                      letterSpacing: '-0.4px',
                                    }}
                                  >                  {step.title}
                </h3>
                <p
                  className="text-[16px] leading-[1.5]"
                  style={{
                    color: 'var(--foreground-muted-alt)',
                    letterSpacing: '-0.32px',
                  }}
                >
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== TESTIMONIALS ===== */}
      <TestimonialCarousel
        testimonials={testimonials}
        title="Trusted by students and institutions"
      />

      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--surface-cream-dark)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16">
            {/* Left: Heading */}
            <div>
              <p
                              className="text-[11px] font-medium uppercase tracking-[0.1em] mb-4"
                              style={{ color: 'var(--foreground-muted-alt)' }}              >
                FAQ
              </p>
              <h2
                className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
                style={{
                  color: 'var(--marketing-text-primary)',
                  letterSpacing: '-1.44px',
                }}
              >
                Common questions
              </h2>
              <p
                              className="text-[16px] leading-[1.5] mb-6"
                              style={{
                                color: 'var(--foreground-muted-alt)',
                                letterSpacing: '-0.32px',
                              }}
                            >                Can&apos;t find what you&apos;re looking for? Contact our support team.
              </p>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 font-semibold text-[14px] transition-colors"
                style={{
                  color: 'var(--foreground-dark)',
                  letterSpacing: '-0.28px',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--brand-primary)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--foreground-dark)'
                }}
              >
                Contact support
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Right: Accordion */}
            <div
              className="bg-white rounded-[12px] border p-6 lg:p-8"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {faqs.map((faq, i) => (
                <FAQItem
                  key={i}
                  question={faq.question}
                  answer={faq.answer}
                  isOpen={openFaq === i}
                  onToggle={() => setOpenFaq(openFaq === i ? null : i)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== FINAL CTA ===== */}
      <section
        className="py-[72px] lg:py-[96px] text-white"
        style={{
          background: 'linear-gradient(to bottom right, var(--brand-primary), var(--brand-primary-active))',
        }}
      >
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center max-w-[640px] mx-auto">
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold text-white leading-[1.1] mb-4"
              style={{ letterSpacing: '-1.44px' }}
            >
              Ready to get started?
            </h2>
            <p
              className="text-[18px] lg:text-[20px] text-white/80 leading-[1.5] mb-8"
              style={{ letterSpacing: '-0.4px' }}
            >
              Sign up today and join thousands of students verifying their finances faster.
            </p>
            <div className="mt-8 flex justify-center">
              <Link href="/signup">
                <Button
                  size="lg"
                  variant="outline"
                  className="!bg-white !text-[var(--brand-primary)] hover:!bg-gray-100 font-semibold rounded-[10px] px-8 border-white/20"
                >
                  Sign up free
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-6 text-[14px] text-white/70">
              <span className="flex items-center gap-2">
                <Check className="w-4 h-4 text-white" />
                98% accuracy
              </span>
              <span className="flex items-center gap-2">
                <Check className="w-4 h-4 text-white" />
                No credit card required
              </span>
              <span className="flex items-center gap-2">
                <Check className="w-4 h-4 text-white" />
                Cancel anytime
              </span>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
