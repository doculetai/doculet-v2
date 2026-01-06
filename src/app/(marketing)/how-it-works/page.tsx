import Link from 'next/link'
import { Metadata } from 'next'
import {
  ArrowRight,
  Upload,
  Cpu,
  Shield,
  Share2,
  Check,
  FileText,
  Lock,
  Eye,
  Clock,
  BadgeCheck,
  Users,
  Globe,
} from 'lucide-react'
// MarketingLayout is provided by layout.tsx
import { Button } from '@/interface/components/ui'

export const metadata: Metadata = {
  title: 'How It Works - Doculet',
  description: 'Learn how Doculet verifies your documents with AI-powered technology and secure bank integration.',
  alternates: {
    canonical: 'https://doculet.dev/how-it-works',
  },
}

const steps = [
  {
    number: '01',
    icon: Upload,
    title: 'Upload your document',
    description: 'Drag and drop your document. Supports PDF, PNG, and JPG up to 25MB.',
    details: [
      'Secure encrypted upload',
      'Automatic format detection',
      'Multi-page support',
    ],
  },
  {
    number: '02',
    icon: Cpu,
    title: 'AI analyzes & verifies',
    description: 'AI extracts data, verifies with banks, and detects fraud.',
    details: [
      'OCR text extraction',
      'Bank verification',
      'Fraud detection',
    ],
  },
  {
    number: '03',
    icon: Shield,
    title: 'Receive trust score',
    description: 'Get a trust score based on authenticity and fraud risk.',
    details: [
      'Trust score (0-100)',
      'Component breakdown',
      'Risk indicators',
    ],
  },
  {
    number: '04',
    icon: Share2,
    title: 'Share securely',
    description: 'Generate secure share links and track views.',
    details: [
      'Expiring links',
      'View tracking',
      'QR codes',
    ],
  },
]

const verificationTypes = [
  {
    icon: FileText,
    title: 'Bank Statements',
    description: 'Verify statements from all major Nigerian banks.',
    features: ['Balance verification', 'Transaction analysis', 'Fraud detection'],
  },
  {
    icon: BadgeCheck,
    title: 'Identity Documents',
    description: 'Verify identity documents through secure verification services.',
    features: ['Identity verification', 'Document validation', 'Photo matching'],
  },
  {
    icon: Users,
    title: 'Sponsor Attestations',
    description: 'Enable sponsors to digitally attest to their financial commitment.',
    features: ['Digital signatures', 'Amount confirmation', 'Legal compliance'],
  },
]

const securityFeatures = [
  {
    icon: Lock,
    title: 'AES-256 Encryption',
    description: 'All documents encrypted at rest and in transit using military-grade encryption.',
  },
  {
    icon: Eye,
    title: 'Zero-Knowledge Architecture',
    description: 'We verify without permanently storing sensitive document contents.',
  },
  {
    icon: Clock,
    title: 'Auto-Deletion',
    description: 'Documents automatically deleted after verification or at your request.',
  },
  {
    icon: Shield,
    title: 'Secure by Design',
    description: 'Enterprise-grade security controls following industry best practices.',
  },
]

export default function HowItWorksPage() {
  return (
    <>
      {/* Hero */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center max-w-[1000px] mx-auto">
            <p
              className="text-[11px] font-medium uppercase tracking-[0.1em] mb-4"
              style={{ color: 'var(--marketing-text-muted)' }}
            >
              AI-POWERED VERIFICATION
            </p>
            <h1
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-6"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              How Doculet works
            </h1>
            <p
              className="text-[18px] lg:text-[20px] leading-[1.5] max-w-[600px] mx-auto"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              From upload to verified certificate, everything happens automatically. No manual review, no waiting.
            </p>
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="space-y-24 max-w-[1000px] mx-auto">
            {steps.map((step, index) => (
              <div
                key={step.number}
                className={`grid lg:grid-cols-2 gap-12 lg:gap-20 items-center ${
                  index % 2 === 1 ? 'lg:flex-row-reverse' : ''
                }`}
              >
                <div className={index % 2 === 1 ? 'lg:order-2' : ''}>
                  <div
                    className="text-5xl font-light mb-4"
                    style={{ color: 'var(--brand-primary)', opacity: 0.6 }}
                  >
                    {step.number}
                  </div>
                  <h2
                    className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
                    style={{
                      color: 'var(--marketing-text-primary)',
                      letterSpacing: '-1.44px',
                    }}
                  >
                    {step.title}
                  </h2>
                  <p
                    className="text-[18px] lg:text-[20px] leading-[1.5] mb-6"
                    style={{
                      color: 'var(--marketing-text-muted)',
                      letterSpacing: '-0.4px',
                    }}
                  >
                    {step.description}
                  </p>
                  <ul className="space-y-2">
                    {step.details.slice(0, 2).map((detail) => (
                      <li key={detail} className="flex items-center gap-3" style={{ color: 'var(--marketing-text-muted)' }}>
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: 'var(--status-success)' }}
                        >
                          <Check className="w-3 h-3 text-white" />
                        </div>
                        {detail}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={index % 2 === 1 ? 'lg:order-1' : ''}>
                  <div
                    className="bg-white rounded-[12px] p-12 border flex items-center justify-center"
                    style={{ borderColor: 'var(--marketing-border)' }}
                  >
                    <step.icon className="w-24 h-24" style={{ color: 'var(--brand-primary)' }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Verification Types */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center mb-16 max-w-[1000px] mx-auto">
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold mb-4"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              What we verify
            </h2>
            <p
              className="text-lg max-w-[600px] mx-auto"
              style={{ color: 'var(--marketing-text-muted)' }}
            >
              Comprehensive verification for all document types required for visa and university applications.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-[1000px] mx-auto">
            {verificationTypes.map((type) => (
              <div
                key={type.title}
                className="bg-white rounded-3xl p-8 border transition-all duration-500 hover:shadow-marketing-card-hover"
                style={{ borderColor: 'var(--marketing-border)' }}
              >
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <type.icon className="w-7 h-7 text-white" />
                </div>
                <h3
                  className="text-xl font-semibold mb-3"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  {type.title}
                </h3>
                <p
                  className="leading-relaxed mb-6"
                  style={{ color: 'var(--marketing-text-muted)' }}
                >
                  {type.description}
                </p>
                <ul className="space-y-2">
                  {type.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm" style={{ color: 'var(--marketing-text-muted)' }}>
                      <Check className="w-4 h-4" style={{ color: 'var(--status-success)' }} />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security & Privacy */}
      <section
        id="security"
        className="py-[72px] lg:py-[96px] text-white"
        style={{
          background: 'linear-gradient(to bottom right, var(--brand-primary), var(--brand-primary-active))',
        }}
      >
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center mb-16 max-w-[1000px] mx-auto">
            <p
              className="text-[11px] font-medium text-white/80 uppercase tracking-[0.1em] mb-4"
            >
              ENTERPRISE-GRADE SECURITY
            </p>
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold text-white leading-[1.1] mb-4"
              style={{ letterSpacing: '-1.44px' }}
            >
              Your documents are safe with us
            </h2>
            <p
              className="text-[18px] lg:text-[20px] text-white/80 leading-[1.5] max-w-[600px] mx-auto"
              style={{ letterSpacing: '-0.4px' }}
            >
              We take security seriously. Your sensitive documents are protected with the same standards used by banks and government agencies.
            </p>
          </div>

          {/* Security Features */}
          <div className="mb-16">
            <h3
              className="text-2xl font-semibold text-white mb-8 text-center"
            >
              How we protect your data
            </h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-[1000px] mx-auto">
              {securityFeatures.map((feature) => (
                <div
                  key={feature.title}
                  className="bg-white/10 rounded-[12px] p-6 border border-white/20"
                >
                  <div className="w-12 h-12 bg-white/20 rounded-[10px] flex items-center justify-center mb-4">
                    <feature.icon className="w-6 h-6 text-white" />
                  </div>
                  <h4 className="text-lg font-medium text-white mb-2">{feature.title}</h4>
                  <p className="text-sm text-white/70 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Security Standards */}
          <div className="mb-16 pb-12 border-b border-white/20">
            <div className="flex flex-wrap justify-center items-center gap-8 lg:gap-16 max-w-[1000px] mx-auto">
              {[
                { name: 'AES-256', description: 'Bank-grade encryption' },
                { name: 'TLS 1.3', description: 'Secure data transmission' },
                { name: 'NDPR', description: 'Nigerian data protection' },
                { name: 'Secure by Design', description: 'Privacy-first architecture' },
              ].map((standard) => (
                <div key={standard.name} className="text-center">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <Check className="w-8 h-8 text-white" />
                  </div>
                  <p className="font-medium text-white">{standard.name}</p>
                  <p className="text-sm text-white/70">{standard.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* For Institutions */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center max-w-[1000px] mx-auto">
            <div>
              <p
                className="text-[11px] font-medium uppercase tracking-[0.1em] mb-4"
                style={{ color: 'var(--marketing-text-muted)' }}
              >
                FOR UNIVERSITIES & INSTITUTIONS
              </p>
              <h2
                className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
                style={{
                  color: 'var(--marketing-text-primary)',
                  letterSpacing: '-1.44px',
                }}
              >
                Instant verification for admissions teams
              </h2>
              <p
                className="text-[18px] lg:text-[20px] leading-[1.5] mb-6"
                style={{
                  color: 'var(--marketing-text-muted)',
                  letterSpacing: '-0.4px',
                }}
              >
                Receive verified documents through secure share links. No manual verification needed.
              </p>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center gap-3" style={{ color: 'var(--marketing-text-muted)' }}>
                  <Check className="w-5 h-5" style={{ color: 'var(--status-success)' }} />
                  Single-click verification of shared documents
                </li>
                <li className="flex items-center gap-3" style={{ color: 'var(--marketing-text-muted)' }}>
                  <Check className="w-5 h-5" style={{ color: 'var(--status-success)' }} />
                  Trust score and fraud risk assessment included
                </li>
                <li className="flex items-center gap-3" style={{ color: 'var(--marketing-text-muted)' }}>
                  <Check className="w-5 h-5" style={{ color: 'var(--status-success)' }} />
                  Bulk verification for high-volume processing
                </li>
                <li className="flex items-center gap-3" style={{ color: 'var(--marketing-text-muted)' }}>
                  <Check className="w-5 h-5" style={{ color: 'var(--status-success)' }} />
                  API integration for existing systems
                </li>
              </ul>
              <Link href="/contact">
                <Button
                  size="lg"
                  style={{ borderRadius: 'var(--marketing-button-radius)' }}
                >
                  Contact sales
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            </div>
            <div
              className="rounded-[12px] p-8 lg:p-12 border"
              style={{
                backgroundColor: 'var(--marketing-bg-light)',
                borderColor: 'var(--marketing-border)',
              }}
            >
              <div
                className="bg-white rounded-[12px] p-6 shadow-sm border mb-4"
                style={{ borderColor: 'var(--marketing-border)' }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-[10px] flex items-center justify-center"
                      style={{ backgroundColor: 'var(--brand-primary)' }}
                    >
                      <FileText className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="font-medium" style={{ color: 'var(--marketing-text-primary)' }}>
                        Bank Statement
                      </p>
                      <p className="text-sm" style={{ color: 'var(--marketing-text-muted)' }}>
                        Verified just now
                      </p>
                    </div>
                  </div>
                  <div
                    className="flex items-center gap-2 px-3 py-1 rounded-full"
                    style={{
                      backgroundColor: 'var(--status-success-bg)',
                      border: '1px solid var(--status-success-border)',
                    }}
                  >
                    <Check className="w-4 h-4" style={{ color: 'var(--status-success)' }} />
                    <span className="text-sm font-medium" style={{ color: 'var(--status-success)' }}>
                      Verified
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span style={{ color: 'var(--marketing-text-muted)' }}>Trust Score</span>
                  <span className="font-semibold" style={{ color: 'var(--marketing-text-primary)' }}>
                    98/100
                  </span>
                </div>
              </div>
              <div className="text-center">
                <Globe className="w-12 h-12 mx-auto mb-3" style={{ color: 'var(--marketing-text-primary)' }} />
                <p className="text-sm" style={{ color: 'var(--marketing-text-muted)' }}>
                  Designed for global university acceptance
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section
        className="py-[72px] lg:py-[96px] text-white"
        style={{
          background: 'linear-gradient(to bottom right, var(--brand-primary), var(--brand-primary-active))',
        }}
      >
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8 text-center">
          <h2
            className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold text-white leading-[1.1] mb-4"
            style={{ letterSpacing: '-1.44px' }}
          >
            Ready to verify your documents?
          </h2>
          <p
            className="text-[18px] lg:text-[20px] text-white/80 mb-8 max-w-[500px] mx-auto"
            style={{ letterSpacing: '-0.4px' }}
          >
            Get started with document verification for your university applications.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/signup">
              <Button
                size="lg"
                variant="outline"
                className="!bg-white !text-[var(--brand-primary)] hover:!bg-gray-100 font-semibold rounded-[10px] px-8 border-white/20"
              >
                Get started free
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Link href="/pricing">
              <Button
                size="lg"
                variant="ghost"
                className="text-white border border-white/30 hover:bg-white/10 rounded-[10px] px-8"
              >
                View pricing
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

