'use client'

/**
 * Solutions Page
 *
 * Brex-style solutions page with accordion sections for different user types.
 */

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Code,
  Shield,
  Zap,
  BarChart3,
  Users,
  FileCheck,
  Clock,
  Check,
  DollarSign,
  Headphones,
  Gift,
  Award,
  BadgeCheck,
  CheckCircle2,
  AlertCircle,
  School,
  GraduationCap,
  Lock,
} from 'lucide-react'
import { Button } from '@/interface/components/ui'
import { JsonLd } from '@/interface/components/seo'
import { generateOrganizationSchema } from '@/lib/seo/schemas'
import { cn } from '@/lib/utils'

const solutions = [
  {
    id: 'universities',
    title: 'For Universities',
    subtitle: 'Verify student documents in minutes, not weeks',
    icon: School,
    hero: {
      title: 'Verify student documents in',
      highlight: 'minutes, not weeks',
      description: 'Reduce fraud and speed up admissions with verified documents.',
      cta: { text: 'Request Demo', href: '/contact?type=university' },
      secondaryCta: { text: 'View API Docs', href: '/docs' },
    },
    features: [
      {
        icon: Code,
        title: 'API Integration',
        description: 'RESTful API with webhooks for seamless integration.',
      },
      {
        icon: Shield,
        title: 'Fraud Detection',
        description: 'AI-powered fraud detection with 99.7% accuracy.',
      },
      {
        icon: Zap,
        title: 'Instant Verification',
        description: 'Verify documents in under 2 minutes.',
      },
      {
        icon: BarChart3,
        title: 'Trust Score',
        description: 'Get a trust score (0-100) with detailed breakdown.',
      },
      {
        icon: Users,
        title: 'Bulk Processing',
        description: 'Process hundreds of documents simultaneously.',
      },
      {
        icon: FileCheck,
        title: 'QR Code Verification',
        description: 'Scan QR codes to instantly verify document authenticity.',
      },
    ],
    benefits: [
      { metric: '90%', label: 'Time Saved', description: 'Reduce verification time from weeks to minutes' },
      { metric: '99.7%', label: 'Accuracy Rate', description: 'AI-powered fraud detection' },
      { metric: '500+', label: 'Universities', description: 'Trusted by universities worldwide' },
      { metric: '₦850M+', label: 'Verified', description: 'Total funds verified for students' },
    ],
    integrationSteps: [
      { step: '01', title: 'Get API Key', description: 'Sign up and receive your API key instantly.' },
      { step: '02', title: 'Integrate API', description: 'Use our API or webhooks to receive results.' },
      { step: '03', title: 'Verify Documents', description: 'Students share links. Verify instantly via API or QR scan.' },
    ],
    testimonials: [
      {
        quote: 'Doculet transformed our admission verification. What took weeks now takes minutes, and we\'ve seen a 40% reduction in fraudulent documents.',
        author: 'Dr. Amara Okonkwo',
        role: 'Director of Admissions',
        org: 'Lagos Business School',
      },
      {
        quote: 'The API integration was seamless. We now verify all Nigerian student documents automatically, saving our team hours every week.',
        author: 'Sarah Johnson',
        role: 'Admissions Officer',
        org: 'Yale University',
      },
    ],
  },
  {
    id: 'agents',
    title: 'For Agents',
    subtitle: 'Earn 15-25% commission on every verification',
    icon: Users,
    hero: {
      title: 'Earn',
      highlight: '15-25% commission',
      description: 'Join our partner program and help students verify their documents while earning revenue. No caps, no limits.',
      cta: { text: 'Apply to Become a Partner', href: '/contact?type=agent' },
    },
    commissionTiers: [
      {
        tier: 'Standard',
        commission: '15%',
        requirements: 'Any agent',
        features: [
          'Dashboard access',
          'Marketing materials',
          'Email support',
          'Monthly reports',
        ],
      },
      {
        tier: 'Premium',
        commission: '20%',
        requirements: '50+ students/year',
        features: [
          'Everything in Standard',
          'Priority support',
          'Co-branded materials',
          'Training & certification',
          'Dedicated account manager',
        ],
      },
      {
        tier: 'Exclusive',
        commission: '25%',
        requirements: '100+ students/year',
        features: [
          'Everything in Premium',
          'White-label option',
          'Custom pricing',
          'Co-marketing opportunities',
          'Early feature access',
        ],
      },
    ],
    benefits: [
      {
        icon: DollarSign,
        title: 'Competitive Commission',
        description: 'Earn 15-25% on every verification, paid monthly.',
      },
      {
        icon: Users,
        title: 'Dedicated Dashboard',
        description: 'Track referrals, earnings, and student progress from your dashboard.',
      },
      {
        icon: FileCheck,
        title: 'Marketing Materials',
        description: 'Access marketing materials, banners, and educational content.',
      },
      {
        icon: Headphones,
        title: 'Priority Support',
        description: 'Get dedicated support with faster response times.',
      },
      {
        icon: Gift,
        title: 'Training & Certification',
        description: 'Become a certified partner with training and education.',
      },
      {
        icon: BarChart3,
        title: 'Analytics & Reports',
        description: 'Track performance with analytics and monthly reports.',
      },
    ],
    steps: [
      { step: '01', title: 'Apply to Join', description: 'Fill out our application form. We review within 2 business days.' },
      { step: '02', title: 'Get Approved', description: 'Receive your account, dashboard access, and marketing materials.' },
      { step: '03', title: 'Start Referring', description: 'Share your referral link and start earning commissions.' },
      { step: '04', title: 'Get Paid', description: 'Receive monthly payments to your bank account.' },
    ],
    testimonials: [
      {
        quote: 'Partnering with Doculet has been a game-changer. My students trust the verification process, and I earn consistent commissions.',
        author: 'Tunde Adeyemi',
        role: 'Education Consultant',
        org: 'Study Abroad Nigeria',
      },
    ],
  },
  {
    id: 'sponsors',
    title: 'For Sponsors',
    subtitle: 'Help students prove their financial support',
    icon: GraduationCap,
    hero: {
      title: 'Help students prove their',
      highlight: 'financial support',
      description: 'Simple, secure, and legally binding sponsor attestation for university admissions.',
      cta: { text: 'Start Attestation', href: '/sponsors/join' },
    },
    steps: [
      { step: '01', title: 'Receive Invitation', description: 'Student sends you an invitation link to attest their financial support.', icon: Users },
      { step: '02', title: 'Verify Your Identity', description: 'Complete KYC verification using your BVN or NIN.', icon: BadgeCheck },
      { step: '03', title: 'Review Documents', description: 'Review documents and confirm your sponsorship commitment.', icon: FileCheck },
      { step: '04', title: 'Provide Attestation', description: 'Digitally sign your attestation. Student receives instant verification.', icon: CheckCircle2 },
    ],
    benefits: [
      { icon: Shield, title: 'Secure & Legal', description: 'Legally binding and tamper-proof attestations.' },
      { icon: Clock, title: 'Fast Process', description: 'Complete in minutes. No paperwork required.' },
      { icon: Lock, title: 'Privacy Protected', description: 'Your information is encrypted and only shared with verified institutions.' },
      { icon: Users, title: 'Multiple Students', description: 'Attest for multiple students from one dashboard.' },
    ],
    kycRequirements: [
      { type: 'BVN Verification', description: 'Verify identity using your BVN.', required: true },
      { type: 'NIN Verification', description: 'Alternative verification using your NIN.', required: false },
      { type: 'Phone Verification', description: 'Verify phone number for secure communication.', required: true },
    ],
    testimonials: [
      {
        quote: 'Attesting for my nephew was simple and secure. The KYC process was quick, and I felt confident my attestation would be trusted.',
        author: 'Dr. Olumide Adeyemi',
        role: 'Medical Doctor',
        org: 'Private Practice',
      },
    ],
  },
]

export default function SolutionsPage() {
  const [openSections, setOpenSections] = useState<Set<string>>(new Set(['universities']))
  const [_activeSection, setActiveSection] = useState<string>('universities')

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.slice(1)
      if (hash && ['universities', 'agents', 'sponsors'].includes(hash)) {
        // Use setTimeout to avoid calling setState synchronously in effect
        setTimeout(() => {
          setActiveSection(hash)
          setOpenSections(new Set([hash]))
          setTimeout(() => {
            const element = document.getElementById(hash)
            if (element) {
              const headerOffset = 80
              const elementPosition = element.getBoundingClientRect().top
              const offsetPosition = elementPosition + window.pageYOffset - headerOffset
              window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth',
              })
            }
          }, 100)
        }, 0)
      }
    }
  }, [])

  const toggleSection = (id: string) => {
    setOpenSections((prev) => {
      const newSet = new Set<string>(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
    setActiveSection(id)
  }

  return (
    <>
      <JsonLd data={[generateOrganizationSchema()]} />

      {/* Hero */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center max-w-[1000px] mx-auto">
            <p
              className="text-[11px] font-medium uppercase tracking-[0.1em] mb-4"
              style={{ color: 'var(--marketing-text-muted)' }}
            >
              SOLUTIONS
            </p>
            <h1
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-6"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Solutions for every need
            </h1>
            <p
              className="text-[18px] lg:text-[20px] leading-[1.5] max-w-[600px] mx-auto"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Whether you&apos;re a university, education agent, or sponsor, we have a solution tailored for you.
            </p>
          </div>
        </div>
      </section>

      {/* Accordion Solutions */}
      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="max-w-[1000px] mx-auto space-y-4">
            {solutions.map((solution) => {
              const Icon = solution.icon
              const isOpen = openSections.has(solution.id)

              return (
                <div
                  key={solution.id}
                  id={solution.id}
                  className={cn(
                    'bg-white rounded-[12px] border transition-all duration-500',
                    isOpen
                      ? 'border-[var(--brand-primary)] shadow-marketing-card-hover'
                      : 'border-[var(--marketing-border)] hover:border-[var(--marketing-border-hover)]'
                  )}
                  style={{ scrollMarginTop: '80px' }}
                >
                  {/* Accordion Header */}
                  <button
                    onClick={() => toggleSection(solution.id)}
                    className="w-full flex items-center gap-4 p-6 text-left transition-colors hover:bg-[var(--marketing-bg-light)]"
                    aria-expanded={isOpen}
                    aria-controls={`${solution.id}-content`}
                  >
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: 'var(--brand-primary)' }}
                    >
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3
                        className="text-xl font-semibold mb-1"
                        style={{ color: 'var(--marketing-text-primary)' }}
                      >
                        {solution.title}
                      </h3>
                      <p className="text-sm" style={{ color: 'var(--marketing-text-muted)' }}>
                        {solution.subtitle}
                      </p>
                    </div>
                    <ArrowRight
                      className={cn(
                        'w-5 h-5 flex-shrink-0 transition-transform',
                        isOpen && 'rotate-90'
                      )}
                      style={{ color: 'var(--marketing-text-muted)' }}
                    />
                  </button>

                  {/* Accordion Content */}
                  <div
                    id={`${solution.id}-content`}
                    className={cn(
                      'overflow-hidden transition-all duration-500',
                      isOpen ? 'max-h-[10000px] opacity-100' : 'max-h-0 opacity-0'
                    )}
                  >
                    <div className="px-6 pb-6 space-y-12">
                      {/* Hero Section */}
                      {solution.hero && (
                        <div className="pt-6 border-t" style={{ borderColor: 'var(--marketing-border)' }}>
                          <div className="text-center max-w-[800px] mx-auto">
                            <h2
                              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
                              style={{
                                color: 'var(--marketing-text-primary)',
                                letterSpacing: '-1.44px',
                              }}
                            >
                              {solution.hero.title}
                              <br />
                              <span style={{ color: 'var(--brand-primary)' }}>
                                {solution.hero.highlight}
                              </span>
                            </h2>
                            <p
                              className="text-[18px] lg:text-[20px] leading-[1.5] mb-8"
                              style={{
                                color: 'var(--marketing-text-muted)',
                                letterSpacing: '-0.4px',
                              }}
                            >
                              {solution.hero.description}
                            </p>
                            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                              <Link href={solution.hero.cta.href}>
                                <Button
                                  size="lg"
                                  style={{ borderRadius: 'var(--marketing-button-radius)' }}
                                >
                                  {solution.hero.cta.text}
                                  <ArrowRight className="w-5 h-5 ml-2" />
                                </Button>
                              </Link>
                              {solution.hero.secondaryCta && (
                                <Link href={solution.hero.secondaryCta.href}>
                                  <Button
                                    size="lg"
                                    variant="outline"
                                    style={{ borderRadius: 'var(--marketing-button-radius)' }}
                                  >
                                    {solution.hero.secondaryCta.text}
                                  </Button>
                                </Link>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Benefits Stats */}
                      {solution.benefits && Array.isArray(solution.benefits) && 'metric' in (solution.benefits[0] ?? {}) && (
                        <div className="py-12 border-t rounded-[12px]" style={{ backgroundColor: 'var(--marketing-bg-light)', borderColor: 'var(--marketing-border)' }}>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                            {solution.benefits.map((benefit) => {
                              if (!('metric' in benefit)) return null
                              return (
                                <div key={benefit.label} className="text-center">
                                  <p
                                    className="text-[48px] lg:text-[72px] font-semibold leading-none mb-3"
                                    style={{
                                      color: 'var(--brand-primary)',
                                      letterSpacing: '-1.44px',
                                    }}
                                  >
                                    {benefit.metric}
                                  </p>
                                  <p
                                    className="text-[13px] font-medium uppercase tracking-[0.08em] mb-1"
                                    style={{ color: 'var(--marketing-text-muted)' }}
                                  >
                                    {benefit.label}
                                  </p>
                                  <p className="text-[12px]" style={{ color: 'var(--marketing-text-muted)' }}>
                                    {benefit.description}
                                  </p>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )}

                      {/* Features */}
                      {solution.features && (
                        <div>
                          <h3
                            className="text-2xl font-semibold mb-8 text-center"
                            style={{ color: 'var(--marketing-text-primary)' }}
                          >
                            Everything you need
                          </h3>
                          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {solution.features.map((feature) => (
                              <div
                                key={feature.title}
                                className="group bg-white rounded-[12px] p-6 border transition-all duration-500 hover:shadow-marketing-card-hover"
                                style={{ borderColor: 'var(--marketing-border)' }}
                              >
                                <div
                                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                                  style={{ backgroundColor: 'var(--brand-primary)' }}
                                >
                                  <feature.icon className="w-6 h-6 text-white" />
                                </div>
                                <h4
                                  className="text-lg font-semibold mb-2"
                                  style={{ color: 'var(--marketing-text-primary)' }}
                                >
                                  {feature.title}
                                </h4>
                                <p className="text-sm leading-relaxed" style={{ color: 'var(--marketing-text-muted)' }}>
                                  {feature.description}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Commission Tiers (for agents) */}
                      {solution.commissionTiers && (
                        <div>
                          <h3
                            className="text-2xl font-semibold mb-8 text-center"
                            style={{ color: 'var(--marketing-text-primary)' }}
                          >
                            Commission structure
                          </h3>
                          <div className="grid md:grid-cols-3 gap-5">
                            {solution.commissionTiers.map((tier, index) => (
                              <div
                                key={tier.tier}
                                className={cn(
                                  'rounded-[12px] p-8 h-full flex flex-col transition-all duration-500 relative',
                                  index === 1
                                    ? 'bg-[var(--brand-primary)] text-white shadow-2xl lg:scale-105'
                                    : 'bg-white border hover:shadow-marketing-card-hover'
                                )}
                                style={{
                                  borderColor: index === 1 ? 'transparent' : 'var(--marketing-border)',
                                }}
                              >
                                {index === 1 && (
                                  <span
                                    className="absolute -top-4 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-4 py-2 text-black text-xs font-bold rounded-full uppercase tracking-wider"
                                    style={{ backgroundColor: 'var(--brand-gold)' }}
                                  >
                                    <Award className="w-3.5 h-3.5" />
                                    Popular
                                  </span>
                                )}
                                <div className="mb-6">
                                  <h4
                                    className={cn(
                                      'text-2xl font-bold mb-2',
                                      index === 1 ? 'text-white' : ''
                                    )}
                                    style={{
                                      color: index === 1 ? 'white' : 'var(--marketing-text-primary)',
                                    }}
                                  >
                                    {tier.tier}
                                  </h4>
                                  <div className="flex items-baseline gap-2 mb-4">
                                    <span
                                      className={cn(
                                        'text-[48px] font-semibold',
                                        index === 1 ? 'text-white' : ''
                                      )}
                                      style={{
                                        color: index === 1 ? 'white' : 'var(--brand-primary)',
                                      }}
                                    >
                                      {tier.commission}
                                    </span>
                                    <span
                                      className={index === 1 ? 'text-white/70' : ''}
                                      style={{
                                        color: index === 1 ? 'rgba(255,255,255,0.7)' : 'var(--marketing-text-muted)',
                                      }}
                                    >
                                      commission
                                    </span>
                                  </div>
                                  <p
                                    className={index === 1 ? 'text-white/80' : ''}
                                    style={{
                                      color: index === 1 ? 'rgba(255,255,255,0.8)' : 'var(--marketing-text-muted)',
                                    }}
                                  >
                                    {tier.requirements}
                                  </p>
                                </div>
                                <ul className="flex-1 space-y-3 mb-8">
                                  {tier.features.map((feature, i) => (
                                    <li
                                      key={i}
                                      className={cn(
                                        'flex items-start gap-3 text-sm',
                                        index === 1 ? 'text-white' : ''
                                      )}
                                      style={{
                                        color: index === 1 ? 'white' : 'var(--marketing-text-primary)',
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          'w-5 h-5 mt-0.5 flex-shrink-0',
                                          index === 1 ? 'text-[var(--brand-gold)]' : 'text-[var(--status-success)]'
                                        )}
                                      />
                                      {feature}
                                    </li>
                                  ))}
                                </ul>
                                <Link href="/contact?type=agent">
                                  <Button
                                    size="lg"
                                    variant={index === 1 ? "outline" : "primary"}
                                    className={cn(
                                      'w-full',
                                      index === 1
                                        ? '!bg-white !text-[var(--brand-primary)] hover:!bg-gray-100 border-white/20'
                                        : ''
                                    )}
                                    style={{
                                      borderRadius: 'var(--marketing-button-radius)',
                                    }}
                                  >
                                    Apply Now
                                    <ArrowRight className="w-4 h-4 ml-2" />
                                  </Button>
                                </Link>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Benefits Grid (for agents/sponsors) */}
                      {solution.benefits && Array.isArray(solution.benefits) && 'icon' in (solution.benefits[0] ?? {}) && (
                        <div>
                          <h3
                            className="text-2xl font-semibold mb-8 text-center"
                            style={{ color: 'var(--marketing-text-primary)' }}
                          >
                            {solution.id === 'agents' ? 'Partner benefits' : 'Why sponsors choose Doculet'}
                          </h3>
                          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {solution.benefits.map((benefit) => {
                              if (!('icon' in benefit)) return null
                              const BenefitIcon = benefit.icon
                              return (
                                <div
                                  key={benefit.title}
                                  className="group bg-white rounded-[12px] p-6 border transition-all duration-500 hover:shadow-marketing-card-hover"
                                  style={{ borderColor: 'var(--marketing-border)' }}
                                >
                                  <div
                                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                                    style={{ backgroundColor: 'var(--brand-primary)' }}
                                  >
                                    <BenefitIcon className="w-6 h-6 text-white" />
                                  </div>
                                  <h4
                                    className="text-lg font-semibold mb-2"
                                    style={{ color: 'var(--marketing-text-primary)' }}
                                  >
                                    {benefit.title}
                                  </h4>
                                  <p className="text-sm leading-relaxed" style={{ color: 'var(--marketing-text-muted)' }}>
                                    {benefit.description}
                                  </p>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )}

                      {/* Integration Steps (for universities) */}
                      {solution.integrationSteps && (
                        <div>
                          <h3
                            className="text-2xl font-semibold mb-8 text-center"
                            style={{ color: 'var(--marketing-text-primary)' }}
                          >
                            Simple integration in 3 steps
                          </h3>
                          <div className="grid md:grid-cols-3 gap-5">
                            {solution.integrationSteps.map((step) => (
                              <div
                                key={step.step}
                                className="group bg-white rounded-[12px] p-8 border transition-all duration-500 hover:shadow-marketing-card-hover text-center"
                                style={{ borderColor: 'var(--marketing-border)' }}
                              >
                                <div
                                  className="text-5xl font-light mb-4"
                                  style={{ color: 'var(--brand-primary)', opacity: 0.6 }}
                                >
                                  {step.step}
                                </div>
                                <h4
                                  className="text-xl font-semibold mb-3"
                                  style={{ color: 'var(--marketing-text-primary)' }}
                                >
                                  {step.title}
                                </h4>
                                <p className="leading-relaxed" style={{ color: 'var(--marketing-text-muted)' }}>
                                  {step.description}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Steps (for agents/sponsors) */}
                      {solution.steps && solution.steps[0] && 'icon' in solution.steps[0] && solution.steps[0].icon && (
                        <div>
                          <h3
                            className="text-2xl font-semibold mb-8 text-center"
                            style={{ color: 'var(--marketing-text-primary)' }}
                          >
                            How it works
                          </h3>
                          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
                            {solution.steps.map((step) => {
                              if (!('icon' in step) || !step.icon) return null
                              const StepIcon = step.icon
                              return (
                                <div
                                  key={step.step}
                                  className="group bg-white rounded-[12px] p-8 border transition-all duration-500 hover:shadow-marketing-card-hover text-center"
                                  style={{ borderColor: 'var(--marketing-border)' }}
                                >
                                  <div
                                    className="text-5xl font-light mb-4"
                                    style={{ color: 'var(--brand-primary)', opacity: 0.6 }}
                                  >
                                    {step.step}
                                  </div>
                                  {StepIcon && (
                                    <div
                                      className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4"
                                      style={{ backgroundColor: 'var(--brand-primary)' }}
                                    >
                                      <StepIcon className="w-6 h-6 text-white" />
                                    </div>
                                  )}
                                  <h4
                                    className="text-xl font-semibold mb-3"
                                    style={{ color: 'var(--marketing-text-primary)' }}
                                  >
                                    {step.title}
                                  </h4>
                                  <p className="leading-relaxed" style={{ color: 'var(--marketing-text-muted)' }}>
                                    {step.description}
                                  </p>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )}

                      {/* KYC Requirements (for sponsors) */}
                      {solution.kycRequirements && (
                        <div>
                          <h3
                            className="text-2xl font-semibold mb-8"
                            style={{ color: 'var(--marketing-text-primary)' }}
                          >
                            Simple identity verification
                          </h3>
                          <div className="space-y-4">
                            {solution.kycRequirements.map((req, index) => (
                              <div
                                key={index}
                                className="flex items-start gap-4 p-4 bg-white rounded-[12px] border"
                                style={{ borderColor: 'var(--marketing-border)' }}
                              >
                                {req.required ? (
                                  <CheckCircle2 className="w-6 h-6 flex-shrink-0 mt-0.5" style={{ color: 'var(--status-success)' }} />
                                ) : (
                                  <AlertCircle className="w-6 h-6 flex-shrink-0 mt-0.5" style={{ color: 'var(--marketing-text-muted)' }} />
                                )}
                                <div>
                                  <p
                                    className="font-semibold mb-1"
                                    style={{ color: 'var(--marketing-text-primary)' }}
                                  >
                                    {req.type}
                                  </p>
                                  <p className="text-sm" style={{ color: 'var(--marketing-text-muted)' }}>
                                    {req.description}
                                  </p>
                                  {req.required && (
                                    <span
                                      className="inline-block mt-2 px-2 py-0.5 text-xs font-medium rounded"
                                      style={{
                                        backgroundColor: 'var(--status-success-bg)',
                                        color: 'var(--status-success)',
                                      }}
                                    >
                                      Required
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Testimonials */}
                      {solution.testimonials && solution.testimonials.length > 0 && (
                        <div>
                          <h3
                            className="text-2xl font-semibold mb-8 text-center"
                            style={{ color: 'var(--marketing-text-primary)' }}
                          >
                            {solution.id === 'universities' ? 'Trusted by leading universities' : solution.id === 'agents' ? 'What partners say' : 'What sponsors say'}
                          </h3>
                          <div
                            className={cn(
                              'grid gap-5 max-w-[1000px] mx-auto',
                              solution.testimonials.length === 1 ? 'grid-cols-1' : solution.testimonials.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-3'
                            )}
                          >
                            {solution.testimonials.map((testimonial, index) => (
                              <div
                                key={index}
                                className="bg-white rounded-[12px] p-8 border transition-all duration-500 hover:shadow-marketing-card-hover"
                                style={{ borderColor: 'var(--marketing-border)' }}
                              >
                                <p className="leading-relaxed mb-6" style={{ color: 'var(--marketing-text-muted)' }}>
                                  &quot;{testimonial.quote}&quot;
                                </p>
                                <div>
                                  <p
                                    className="font-semibold"
                                    style={{ color: 'var(--marketing-text-primary)' }}
                                  >
                                    {testimonial.author}
                                  </p>
                                  <p className="text-sm" style={{ color: 'var(--marketing-text-muted)' }}>
                                    {testimonial.role}
                                  </p>
                                  <p className="text-sm" style={{ color: 'var(--marketing-text-muted)' }}>
                                    {testimonial.org}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* CTA */}
                      <div className="pt-6 border-t" style={{ borderColor: 'var(--marketing-border)' }}>
                        <div
                          className="rounded-[12px] p-8 lg:p-12 text-center"
                          style={{ backgroundColor: 'var(--brand-primary)' }}
                        >
                          <h3 className="text-2xl font-semibold text-white mb-4">
                            {solution.id === 'universities' && 'Ready to streamline your admissions?'}
                            {solution.id === 'agents' && 'Ready to start earning?'}
                            {solution.id === 'sponsors' && 'Ready to help a student?'}
                          </h3>
                          <p className="text-white/80 mb-8 max-w-[500px] mx-auto">
                            {solution.id === 'universities' && 'Request a demo and see how Doculet can transform your verification process.'}
                            {solution.id === 'agents' && 'Join our partner program and help students while earning competitive commissions.'}
                            {solution.id === 'sponsors' && 'Start the attestation process and help students secure their university admissions.'}
                          </p>
                          <Link href={solution.hero.cta.href}>
                            <Button
                              size="lg"
                              variant="outline"
                              className="!bg-white !text-[var(--brand-primary)] hover:!bg-gray-100 font-semibold rounded-[10px] px-8 border-white/20"
                            >
                              {solution.hero.cta.text}
                              <ArrowRight className="w-5 h-5 ml-2" />
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </>
  )
}

