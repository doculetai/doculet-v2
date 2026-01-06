import { Metadata } from 'next'
import Link from 'next/link'
import {
  Book,
  Code,
  FileText,
  Key,
  Webhook,
  Zap,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/interface/components/ui'

export const metadata: Metadata = {
  title: 'Documentation - Doculet',
  description: 'Complete documentation for Doculet document verification platform. API guides, integration tutorials, and more.',
  alternates: {
    canonical: '/docs',
  },
  openGraph: {
    title: 'Documentation - Doculet',
    description: 'Complete documentation for Doculet document verification platform.',
    url: '/docs',
  },
}

const docSections = [
  {
    icon: Book,
    title: 'Getting Started',
    description: 'Learn the basics of Doculet and how to get started',
    links: [
      { name: 'Introduction', href: '/docs/getting-started' },
      { name: 'Quick Start Guide', href: '/docs/getting-started/quickstart' },
      { name: 'Account Setup', href: '/docs/getting-started/account' },
    ],
  },
  {
    icon: Code,
    title: 'API Reference',
    description: 'Complete API documentation for developers',
    links: [
      { name: 'API Overview', href: '/docs/api' },
      { name: 'Authentication', href: '/docs/api/authentication' },
      { name: 'Endpoints', href: '/docs/api/endpoints' },
      { name: 'Webhooks', href: '/docs/api/webhooks' },
    ],
  },
  {
    icon: FileText,
    title: 'Guides',
    description: 'Step-by-step guides for common tasks',
    links: [
      { name: 'Verifying Documents', href: '/docs/guides/verification' },
      { name: 'Sponsor Attestations', href: '/docs/guides/attestations' },
      { name: 'University Integration', href: '/docs/guides/university' },
      { name: 'Best Practices', href: '/docs/guides/best-practices' },
    ],
  },
  {
    icon: Key,
    title: 'Security',
    description: 'Security best practices and compliance',
    links: [
      { name: 'API Security', href: '/docs/security/api' },
      { name: 'Data Protection', href: '/docs/security/data' },
      { name: 'Compliance', href: '/docs/security/compliance' },
    ],
  },
]

const quickLinks = [
  {
    title: 'API Authentication',
    description: 'Learn how to authenticate API requests',
    href: '/docs/api/authentication',
    icon: Key,
  },
  {
    title: 'Webhook Setup',
    description: 'Configure webhooks for real-time notifications',
    href: '/docs/api/webhooks',
    icon: Webhook,
  },
  {
    title: 'SDK & Libraries',
    description: 'Use our SDKs for faster integration',
    href: '/docs/sdks',
    icon: Zap,
  },
]

export default function DocsPage() {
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
              DOCUMENTATION
            </p>
            <h1
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-6"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Documentation
            </h1>
            <p
              className="text-[18px] lg:text-[20px] leading-[1.5] max-w-[600px] mx-auto"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Everything you need to integrate and use Doculet. API reference, guides, tutorials, and best practices.
            </p>
          </div>
        </div>
      </section>

      {/* Quick Links */}
      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center mb-12 max-w-[1000px] mx-auto">
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Quick Links
            </h2>
            <p
              className="text-[18px] lg:text-[20px]"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Get started quickly with these popular resources
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-5 max-w-[1000px] mx-auto">
            {quickLinks.map((link) => (
              <Link
                key={link.title}
                href={link.href}
                className="group bg-white rounded-[12px] p-6 border transition-all duration-500 hover:shadow-marketing-card-hover"
                style={{ borderColor: 'var(--marketing-border)' }}
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <link.icon className="w-6 h-6 text-white" />
                </div>
                <h3
                  className="text-lg font-semibold mb-2 transition-colors text-[var(--marketing-text-primary)] group-hover:text-[var(--brand-primary)]"
                >
                  {link.title}
                </h3>
                <p className="text-sm leading-relaxed mb-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  {link.description}
                </p>
                <div className="flex items-center gap-2 text-sm font-medium" style={{ color: 'var(--brand-primary)' }}>
                  Read more
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Documentation Sections */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="text-center mb-12 max-w-[1000px] mx-auto">
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Documentation Sections
            </h2>
            <p
              className="text-[18px] lg:text-[20px]"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Browse documentation by category
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-5 max-w-[1000px] mx-auto">
            {docSections.map((section) => (
              <div
                key={section.title}
                className="bg-white rounded-[12px] p-8 border transition-all duration-500 hover:shadow-marketing-card-hover"
                style={{ borderColor: 'var(--marketing-border)' }}
              >
                <div className="flex items-start gap-4 mb-6">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    <section.icon className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3
                      className="text-xl font-semibold mb-2"
                      style={{ color: 'var(--marketing-text-primary)' }}
                    >
                      {section.title}
                    </h3>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--marketing-text-muted)' }}>
                      {section.description}
                    </p>
                  </div>
                </div>
                <ul className="space-y-2">
                  {section.links.map((link) => (
                    <li key={link.name}>
                      <Link
                        href={link.href}
                        className="flex items-center gap-2 text-sm transition-colors group text-[var(--marketing-text-muted)] hover:text-[var(--brand-primary)]"
                      >
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                        {link.name}
                        <ArrowRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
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
            Need Help?
          </h2>
          <p
            className="text-[18px] lg:text-[20px] text-white/80 mb-8 max-w-[500px] mx-auto"
            style={{ letterSpacing: '-0.4px' }}
          >
            Can&apos;t find what you&apos;re looking for? Our support team is here to help.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/contact">
              <Button
                size="lg"
                variant="outline"
                className="!bg-white !text-[var(--brand-primary)] hover:!bg-gray-100 font-semibold rounded-[10px] px-8 border-white/20"
              >
                Contact Support
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Link href="/faq">
              <Button
                size="lg"
                variant="ghost"
                className="text-white border border-white/30 hover:bg-white/10 rounded-[10px] px-8"
              >
                View FAQ
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

