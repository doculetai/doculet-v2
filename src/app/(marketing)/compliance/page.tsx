import { Metadata } from 'next'
import { Shield, CheckCircle2, FileCheck, Lock } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Compliance - Doculet',
  description: 'Compliance and regulatory information for Doculet document verification platform.',
  alternates: {
    canonical: '/compliance',
  },
  openGraph: {
    title: 'Compliance - Doculet',
    description: 'Learn about Doculet\'s compliance with data protection and financial regulations.',
    url: '/compliance',
  },
}

const certifications = [
  {
    icon: Shield,
    title: 'NDPR Compliant',
    description: 'Nigerian Data Protection Regulation compliance',
    status: 'Certified',
  },
  {
    icon: Lock,
    title: 'ISO 27001',
    description: 'Information Security Management System',
    status: 'In Progress',
  },
  {
    icon: FileCheck,
    title: 'SOC 2 Type II',
    description: 'Security, availability, and confidentiality controls',
    status: 'In Progress',
  },
  {
    icon: CheckCircle2,
    title: 'PCI DSS',
    description: 'Payment Card Industry Data Security Standard',
    status: 'Compliant',
  },
]

const regulations = [
  {
    title: 'Nigerian Data Protection Regulation (NDPR)',
    description: 'We comply with NDPR requirements for data protection, including data subject rights, data breach notification, and data processing agreements.',
  },
  {
    title: 'Central Bank of Nigeria (CBN) Guidelines',
    description: 'We adhere to CBN guidelines for financial services, including Know Your Customer (KYC) and Anti-Money Laundering (AML) requirements.',
  },
  {
    title: 'General Data Protection Regulation (GDPR)',
    description: 'For users in the European Union, we comply with GDPR requirements including data portability, right to erasure, and lawful basis for processing.',
  },
  {
    title: 'Bank Verification Number (BVN) Regulations',
    description: 'We comply with BVN regulations for identity verification and maintain secure handling of BVN data.',
  },
]

export default function CompliancePage() {
  return (
    <>
      {/* Hero */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="max-w-[1000px]">
            <div
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium mb-6"
              style={{
                backgroundColor: 'var(--brand-primary)',
                color: 'white',
              }}
            >
              <Shield className="w-4 h-4" />
              Compliance
            </div>
            <h1
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Compliance & Certifications
            </h1>
            <p
              className="text-[18px] lg:text-[20px]"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              We maintain the highest standards of security, privacy, and regulatory compliance.
            </p>
          </div>
        </div>
      </section>

      {/* Certifications */}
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
              Certifications & Standards
            </h2>
            <p
              className="text-[18px] lg:text-[20px]"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              We are committed to maintaining industry-leading security and compliance standards.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 max-w-[1000px] mx-auto">
            {certifications.map((cert) => (
              <div
                key={cert.title}
                className="bg-white rounded-[12px] p-6 border text-center transition-all duration-500 hover:shadow-marketing-card-hover"
                style={{ borderColor: 'var(--marketing-border)' }}
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <cert.icon className="w-6 h-6 text-white" />
                </div>
                <h3
                  className="text-lg font-semibold mb-2"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  {cert.title}
                </h3>
                <p className="text-sm mb-3 leading-relaxed" style={{ color: 'var(--marketing-text-muted)' }}>
                  {cert.description}
                </p>
                <span
                  className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${
                    cert.status === 'Certified' || cert.status === 'Compliant'
                      ? 'bg-[var(--status-success-bg)] text-[var(--status-success)]'
                      : 'bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
                  }`}
                >
                  {cert.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Regulatory Compliance */}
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
              Regulatory Compliance
            </h2>
            <p
              className="text-[18px] lg:text-[20px]"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              We comply with all applicable regulations in Nigeria and internationally.
            </p>
          </div>

          <div className="space-y-5 max-w-[1000px] mx-auto">
            {regulations.map((regulation) => (
              <div
                key={regulation.title}
                className="bg-white rounded-[12px] p-6 border transition-all duration-500 hover:shadow-marketing-card-hover"
                style={{ borderColor: 'var(--marketing-border)' }}
              >
                <h3
                  className="text-xl font-semibold mb-3"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  {regulation.title}
                </h3>
                <p className="leading-relaxed" style={{ color: 'var(--marketing-text-muted)' }}>
                  {regulation.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security Measures */}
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
              Security Measures
            </h2>
            <p
              className="text-[18px] lg:text-[20px]"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              We implement comprehensive security controls to protect your data.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-5 max-w-[1000px] mx-auto">
            {[
              {
                title: 'Encryption',
                items: ['AES-256 encryption at rest', 'TLS 1.3 encryption in transit', 'End-to-end encryption for sensitive data'],
              },
              {
                title: 'Access Controls',
                items: ['Multi-factor authentication', 'Role-based access control', 'Regular access reviews'],
              },
              {
                title: 'Monitoring & Auditing',
                items: ['24/7 security monitoring', 'Automated threat detection', 'Regular security audits'],
              },
              {
                title: 'Data Protection',
                items: ['Automatic data deletion', 'Secure data backups', 'Data minimization principles'],
              },
            ].map((measure) => (
              <div
                key={measure.title}
                className="bg-white rounded-[12px] p-6 border transition-all duration-500 hover:shadow-marketing-card-hover"
                style={{ borderColor: 'var(--marketing-border)' }}
              >
                <h3
                  className="text-lg font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  {measure.title}
                </h3>
                <ul className="space-y-2">
                  {measure.items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm leading-relaxed" style={{ color: 'var(--marketing-text-muted)' }}>
                      <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: 'var(--status-success)' }} />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="max-w-[1000px] mx-auto text-center">
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Questions About Compliance?
            </h2>
            <p
              className="text-[18px] lg:text-[20px] mb-8"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Contact our compliance team for more information.
            </p>
            <div className="space-y-2" style={{ color: 'var(--marketing-text-primary)' }}>
              <p><strong>Email:</strong> <a href="mailto:compliance@doculet.dev" className="underline" style={{ color: 'var(--brand-primary)' }}>compliance@doculet.dev</a></p>
              <p><strong>Address:</strong> Doculet, Lagos, Nigeria</p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

