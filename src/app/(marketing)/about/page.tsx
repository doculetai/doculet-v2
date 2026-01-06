import { Metadata } from 'next'
import Link from 'next/link'
import {
  Shield,
  FileCheck,
  Zap,
  Award,
  ArrowRight,
  Check,
  Globe,
  Users,
  MapPin,
  Clock,
} from 'lucide-react'
// MarketingLayout is provided by layout.tsx
import { Button } from '@/interface/components/ui'
import { JsonLd } from '@/interface/components/seo'
import {
  generateOrganizationSchema,
  generateBreadcrumbSchema,
} from '@/lib/seo/schemas'

export const metadata: Metadata = {
  title: 'About - Doculet',
  description: 'Learn about Doculet and our mission to help students prove their financial standing.',
  alternates: {
    canonical: 'https://doculet.dev/about',
  },
}

const capabilities = [
  { value: 'AI-Powered', label: 'Document Analysis' },
  { value: '10+ Banks', label: 'API Integration' },
  { value: 'Global', label: 'University Support' },
  { value: 'Secure', label: 'Encryption' },
]

const values = [
  {
    icon: Shield,
    title: 'Trust & Security',
    description: 'Bank-grade encryption and verification for sensitive financial documents.',
  },
  {
    icon: Zap,
    title: 'Speed & Efficiency',
    description: 'Reduce verification time from weeks to minutes.',
  },
  {
    icon: Globe,
    title: 'Global Accessibility',
    description: 'Serving students from across Africa pursuing education worldwide.',
  },
  {
    icon: Users,
    title: 'User-Centric',
    description: 'Designed for students, sponsors, and institutions.',
  },
]

const team = [
  { name: 'Adebayo Oluwaseun', role: 'CEO & Founder', initials: 'AO' },
  { name: 'Funke Ibitoye', role: 'CTO', initials: 'FI' },
  { name: 'Emmanuel Okonkwo', role: 'Head of Operations', initials: 'EO' },
  { name: 'Amina Bello', role: 'Head of Partnerships', initials: 'AB' },
]

const steps = [
  {
    icon: FileCheck,
    title: 'Upload Documents',
    description: 'Students upload bank statements and financial documents securely.',
  },
  {
    icon: Shield,
    title: 'AI Verification',
    description: 'AI analyzes documents and verifies via bank integration.',
  },
  {
    icon: Award,
    title: 'Get Certified',
    description: 'Receive a verified certificate with QR code for universities.',
  },
]

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={[
          generateOrganizationSchema({ includeContactPoint: true }),
          generateBreadcrumbSchema([
            { name: 'Home', url: '/' },
            { name: 'About' },
          ]),
        ]}
      />

      {/* Hero */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center max-w-[1000px] mx-auto">
            <p
              className="text-[11px] font-medium uppercase tracking-[0.1em] mb-4"
              style={{ color: 'var(--marketing-text-muted)' }}
            >
              ABOUT DOCULET
            </p>
            <h1
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-6"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Empowering Students to Prove Their Worth
            </h1>
            <p
              className="text-[18px] lg:text-[20px] leading-[1.5] max-w-[600px] mx-auto"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Doculet verifies financial documents for international students securing visa applications.
            </p>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="py-12 border-b" style={{ backgroundColor: 'var(--marketing-bg-light)', borderColor: 'var(--marketing-border)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-[1000px] mx-auto">
            {capabilities.map((item) => (
              <div key={item.label} className="text-center">
                <p
                  className="text-[48px] lg:text-[72px] font-semibold leading-none mb-3"
                  style={{
                    color: 'var(--marketing-text-primary)',
                    letterSpacing: '-1.44px',
                  }}
                >
                  {item.value}
                </p>
                <p
                  className="text-[13px] font-medium uppercase tracking-[0.08em]"
                  style={{ color: 'var(--marketing-text-muted)' }}
                >
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center mb-16 max-w-[1000px] mx-auto">
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Our Mission
            </h2>
            <p
              className="text-[18px] lg:text-[20px] leading-[1.5] max-w-[600px] mx-auto"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              We believe every student deserves a fair chance. By creating a transparent verification system, we&apos;re removing barriers and building trust.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-5 max-w-[1000px] mx-auto">
            {values.map((value) => (
              <div
                key={value.title}
                className="group bg-white rounded-[12px] p-8 border transition-all duration-500 hover:shadow-marketing-card-hover"
                style={{ borderColor: 'var(--marketing-border)' }}
              >
                <div className="flex items-start gap-4">
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    <value.icon className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h3
                      className="text-xl font-semibold mb-2"
                      style={{ color: 'var(--marketing-text-primary)' }}
                    >
                      {value.title}
                    </h3>
                    <p className="font-medium leading-relaxed" style={{ color: 'var(--marketing-text-muted)' }}>
                      {value.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How We Work */}
      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center mb-16 max-w-[1000px] mx-auto">
            <p
              className="text-[11px] font-medium uppercase tracking-[0.1em] mb-4"
              style={{ color: 'var(--marketing-text-muted)' }}
            >
              HOW IT WORKS
            </p>
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1]"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              How Doculet Works
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-5 max-w-[1000px] mx-auto">
            {steps.map((step, index) => (
              <div
                key={step.title}
                className="group bg-white rounded-[12px] p-8 border transition-all duration-500 hover:shadow-marketing-card-hover text-center"
                style={{ borderColor: 'var(--marketing-border)' }}
              >
                <div
                  className="w-12 h-12 rounded-[10px] mx-auto mb-6 transition-colors duration-300 bg-[var(--marketing-text-primary)] hover:bg-[var(--brand-primary)]"
                >
                  <span className="text-white font-semibold text-[18px]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <div
                  className="w-14 h-14 rounded-[10px] flex items-center justify-center mx-auto mb-5"
                  style={{ backgroundColor: 'var(--marketing-bg-light)' }}
                >
                  <step.icon className="w-7 h-7" style={{ color: 'var(--marketing-text-primary)' }} />
                </div>
                <h3
                  className="text-[20px] font-semibold mb-2"
                  style={{
                    color: 'var(--marketing-text-primary)',
                    letterSpacing: '-0.4px',
                  }}
                >
                  {step.title}
                </h3>
                <p
                  className="text-[16px] leading-[1.5]"
                  style={{
                    color: 'var(--marketing-text-muted)',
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

      {/* Team */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center mb-16 max-w-[1000px] mx-auto">
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Meet Our Team
            </h2>
            <p
              className="text-[18px] lg:text-[20px] leading-[1.5] max-w-[600px] mx-auto"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              A diverse team passionate about making financial verification accessible.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-5 max-w-[1000px] mx-auto">
            {team.map((member) => (
              <div
                key={member.name}
                className="group bg-white rounded-[12px] p-6 text-center border transition-all duration-500 hover:shadow-marketing-card-hover"
                style={{ borderColor: 'var(--marketing-border)' }}
              >
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"
                  style={{ backgroundColor: 'var(--brand-gold)' }}
                >
                  <span className="text-2xl font-medium" style={{ color: 'var(--marketing-text-primary)' }}>
                    {member.initials}
                  </span>
                </div>
                <h3 className="font-semibold" style={{ color: 'var(--marketing-text-primary)' }}>
                  {member.name}
                </h3>
                <p className="text-sm font-medium" style={{ color: 'var(--marketing-text-muted)' }}>
                  {member.role}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Technology */}
      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8 text-center">
          <div className="text-center mb-12 max-w-[1000px] mx-auto">
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Built With Modern Technology
            </h2>
            <p
              className="text-[18px] lg:text-[20px] leading-[1.5] max-w-[600px] mx-auto"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Doculet integrates with banks and identity verification services, enabling secure and reliable document authentication.
            </p>
          </div>

          <div className="flex flex-wrap justify-center items-center gap-8 lg:gap-12 max-w-[1000px] mx-auto">
            {['Bank Integration', 'Identity Verification', 'AI Analysis', 'QR Verification'].map((tech) => (
              <div key={tech} className="flex items-center gap-2">
                <Check className="w-5 h-5" style={{ color: 'var(--status-success)' }} />
                <span className="font-medium" style={{ color: 'var(--marketing-text-primary)' }}>
                  {tech}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Press & Media */}
      <section id="press" className="scroll-mt-20 py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="max-w-[1000px] mx-auto">
            <p
              className="text-[11px] font-medium uppercase tracking-[0.1em] mb-4"
              style={{ color: 'var(--marketing-text-muted)' }}
            >
              PRESS & MEDIA
            </p>
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-6"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Doculet in the News
            </h2>
            <p
              className="text-[18px] lg:text-[20px] mb-8 max-w-[600px]"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Press resources, company news, and media coverage.
            </p>
            <div className="flex gap-4 mb-12">
              <Link
                href="/press/media-kit.zip"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-[15px] font-medium transition-colors hover:opacity-90 bg-[var(--marketing-text-primary)] text-white"
              >
                <ArrowRight className="w-4 h-4" />
                Download Media Kit
              </Link>
              <Link
                href="mailto:press@doculet.dev"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-[15px] font-medium border transition-colors hover:bg-[var(--marketing-bg-light)] border-[var(--marketing-border)] text-[var(--marketing-text-primary)]"
              >
                Press Inquiries
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
              {[
                { label: 'AI-Powered', value: 'Verification' },
                { label: 'Bank API', value: 'Integration' },
                { label: 'Nigerian Banks', value: '10+ Supported' },
                { label: 'Launch Status', value: 'Early Access' },
              ].map((item) => (
                <div key={item.label} className="text-center">
                  <p
                    className="text-[48px] lg:text-[72px] font-semibold leading-none mb-1"
                    style={{
                      color: 'var(--marketing-text-primary)',
                      letterSpacing: '-1.44px',
                    }}
                  >
                    {item.value}
                  </p>
                  <p
                    className="text-[13px] font-medium uppercase tracking-[0.08em]"
                    style={{ color: 'var(--marketing-text-muted)' }}
                  >
                    {item.label}
                  </p>
                </div>
              ))}
            </div>

            <div
              className="rounded-[12px] p-8 border"
              style={{
                backgroundColor: 'var(--marketing-bg-light)',
                borderColor: 'var(--marketing-border)',
              }}
            >
              <h3
                className="text-xl font-medium mb-4"
                style={{ color: 'var(--marketing-text-primary)' }}
              >
                Press Contact
              </h3>
              <p className="font-medium mb-4" style={{ color: 'var(--marketing-text-muted)' }}>
                For press inquiries, interviews, or media requests:
              </p>
              <div className="space-y-2 text-[15px]" style={{ color: 'var(--marketing-text-primary)' }}>
                <p><strong>Email:</strong> press@doculet.dev</p>
                <p><strong>Phone:</strong> +234 800 DOC ULET</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Careers */}
      <section id="careers" className="scroll-mt-20 py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="max-w-[1000px] mx-auto">
            <p
              className="text-[11px] font-medium uppercase tracking-[0.1em] mb-4"
              style={{ color: 'var(--marketing-text-muted)' }}
            >
              JOIN OUR TEAM
            </p>
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-6"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Build the future of trust
            </h2>
            <p
              className="text-[18px] lg:text-[20px] leading-[1.5] max-w-[600px] mb-12"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              We&apos;re on a mission to make document verification instant, secure, and accessible across Africa. Join us.
            </p>

            {/* Benefits */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
              {[
                { icon: Globe, title: 'Remote First', description: 'Work from anywhere in the world' },
                { icon: Users, title: 'Health Coverage', description: 'Comprehensive health insurance' },
                { icon: Zap, title: 'Growth Budget', description: 'Annual learning & development fund' },
                { icon: Clock, title: 'Flexible Hours', description: 'Work when you\'re most productive' },
              ].map((item) => (
                <div key={item.title} className="text-center">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    <item.icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-[15px] font-medium mb-1" style={{ color: 'var(--marketing-text-primary)' }}>
                    {item.title}
                  </h3>
                  <p className="text-[13px] font-medium" style={{ color: 'var(--marketing-text-muted)' }}>
                    {item.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Open Roles */}
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-8">
                <div
                  className="w-10 h-10 rounded-[10px] flex items-center justify-center"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <Users className="w-5 h-5 text-white" />
                </div>
                <h3
                  className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1]"
                  style={{
                    color: 'var(--marketing-text-primary)',
                    letterSpacing: '-1.44px',
                  }}
                >
                  Open Roles
                </h3>
              </div>

              <div className="space-y-4">
                {[
                  { title: 'Senior Backend Engineer', department: 'Engineering', location: 'Remote (Africa)', type: 'Full-time' },
                  { title: 'Product Designer', department: 'Design', location: 'Remote (Africa)', type: 'Full-time' },
                  { title: 'Customer Success Manager', department: 'Operations', location: 'Lagos, Nigeria', type: 'Full-time' },
                  { title: 'DevOps Engineer', department: 'Engineering', location: 'Remote (Africa)', type: 'Full-time' },
                ].map((role) => (
                  <Link
                    key={role.title}
                    href={`/careers/${role.title.toLowerCase().replace(/\s+/g, '-')}`}
                    className="block p-6 bg-white rounded-[12px] hover:shadow-marketing-card-hover transition-all duration-500 group border"
                    style={{ borderColor: 'var(--marketing-border)' }}
                  >
                    <div className="flex flex-col md:flex-row md:items-center gap-4">
                      <div className="flex-1">
                        <h4
                          className="text-lg font-medium transition-colors text-[var(--marketing-text-primary)] hover:text-[var(--brand-primary)]"
                        >
                          {role.title}
                        </h4>
                        <p className="text-[14px] font-medium" style={{ color: 'var(--marketing-text-muted)' }}>
                          {role.department}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 text-[14px] font-medium" style={{ color: 'var(--marketing-text-muted)' }}>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {role.location}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {role.type}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              <div
                className="mt-12 p-8 bg-white rounded-[12px] text-center border"
                style={{ borderColor: 'var(--marketing-border)' }}
              >
                <h4 className="text-xl font-medium mb-2" style={{ color: 'var(--marketing-text-primary)' }}>
                  Don&apos;t see a fit?
                </h4>
                <p className="font-medium mb-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  We&apos;re always looking for talented people. Send us your resume and we&apos;ll reach out when there&apos;s a match.
                </p>
                <Link
                  href="mailto:careers@doculet.dev"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-[15px] font-medium transition-colors hover:opacity-90 bg-[var(--marketing-text-primary)] text-white"
                >
                  Send Your Resume
                  <ArrowRight className="w-4 h-4" />
                </Link>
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
            className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold text-white leading-[1.1] mb-6"
            style={{ letterSpacing: '-1.44px' }}
          >
            Ready to Get Started?
          </h2>
          <p
            className="text-[18px] lg:text-[20px] text-white/80 mb-8 max-w-[500px] mx-auto"
            style={{ letterSpacing: '-0.4px' }}
          >
            Join our early access program and experience faster, more reliable document verification.
          </p>
          <Link href="/signup">
            <Button
              size="lg"
              variant="outline"
              className="!bg-white !text-[var(--brand-primary)] hover:!bg-gray-100 font-semibold rounded-[10px] px-8 border-white/20"
            >
              Join Early Access
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </div>
      </section>
    </>
  )
}
