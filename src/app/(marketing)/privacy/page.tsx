import { Metadata } from 'next'
import { Shield, Lock, Eye, Clock, Server } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Privacy Policy - Doculet',
  description: 'Privacy Policy for Doculet document verification platform. Learn how we protect your data.',
  alternates: {
    canonical: '/privacy',
  },
  openGraph: {
    title: 'Privacy Policy - Doculet',
    description: 'Learn how Doculet protects your privacy and data.',
    url: '/privacy',
  },
}

const highlights = [
  {
    icon: Lock,
    title: 'AES-256 Encryption',
    description: 'All data encrypted at rest and in transit',
  },
  {
    icon: Clock,
    title: 'Auto-Deletion',
    description: 'Documents deleted after verification',
  },
  {
    icon: Eye,
    title: 'Minimal Collection',
    description: 'We only collect what we need',
  },
  {
    icon: Server,
    title: 'Secure Storage',
    description: 'Enterprise-grade infrastructure',
  },
]

export default function PrivacyPage() {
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
              Your privacy matters
            </div>
            <h1
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Privacy Policy
            </h1>
            <p
              className="text-[18px] lg:text-[20px]"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Last updated: January 5, 2026
            </p>
          </div>
        </div>
      </section>

      {/* Highlights */}
      <section className="py-12 border-b" style={{ backgroundColor: 'var(--marketing-bg-light)', borderColor: 'var(--marketing-border)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 max-w-[1000px] mx-auto">
            {highlights.map((item) => (
              <div key={item.title} className="text-center">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <item.icon className="w-6 h-6 text-white" />
                </div>
                <h3
                  className="text-[15px] font-medium mb-1"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  {item.title}
                </h3>
                <p className="text-sm" style={{ color: 'var(--marketing-text-muted)' }}>
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="max-w-[1000px] prose prose-lg">
            <div className="space-y-12">
              {/* Introduction */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  1. Introduction
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    Doculet (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;) is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our document verification platform.
                  </p>
                  <p className="leading-relaxed">
                    Please read this policy carefully. By using our Service, you consent to the practices described in this Privacy Policy.
                  </p>
                </div>
              </div>

              {/* Information We Collect */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  2. Information We Collect
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <h3 className="text-lg font-medium mt-6 mb-3" style={{ color: 'var(--marketing-text-primary)' }}>
                    2.1 Information You Provide
                  </h3>
                  <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                    <li><strong>Account Information:</strong> Name, email address, phone number, and password when you register</li>
                    <li><strong>Identity Information:</strong> BVN, NIN, or passport details for verification purposes</li>
                    <li><strong>Documents:</strong> Bank statements, transcripts, and other documents you upload for verification</li>
                    <li><strong>Payment Information:</strong> Payment method details processed securely through third-party payment processors</li>
                  </ul>

                  <h3 className="text-lg font-medium mt-6 mb-3" style={{ color: 'var(--marketing-text-primary)' }}>
                    2.2 Automatically Collected Information
                  </h3>
                  <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                    <li><strong>Usage Data:</strong> How you interact with our Service, pages visited, features used</li>
                    <li><strong>Device Information:</strong> IP address, browser type, device type, operating system</li>
                    <li><strong>Cookies:</strong> We use cookies and similar tracking technologies (see Cookie Policy)</li>
                  </ul>
                </div>
              </div>

              {/* How We Use Information */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  3. How We Use Your Information
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                    <li>Provide, maintain, and improve our Service</li>
                    <li>Process document verifications and generate certificates</li>
                    <li>Verify your identity and prevent fraud</li>
                    <li>Process payments and manage your account</li>
                    <li>Send you service-related communications</li>
                    <li>Respond to your inquiries and provide customer support</li>
                    <li>Comply with legal obligations and enforce our Terms</li>
                  </ul>
                </div>
              </div>

              {/* Data Sharing */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  4. Data Sharing and Disclosure
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    We do not sell your personal information. We may share your information only in the following circumstances:
                  </p>
                  <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                    <li><strong>With Your Consent:</strong> When you explicitly authorize sharing (e.g., sharing verification with universities)</li>
                    <li><strong>Service Providers:</strong> Trusted third parties who assist in operating our Service (payment processors, cloud storage, analytics)</li>
                    <li><strong>Legal Requirements:</strong> When required by law, court order, or government regulation</li>
                    <li><strong>Business Transfers:</strong> In connection with a merger, acquisition, or sale of assets</li>
                  </ul>
                </div>
              </div>

              {/* Data Security */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  5. Data Security
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    We implement industry-standard security measures to protect your information:
                  </p>
                  <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                    <li>AES-256 encryption for data at rest</li>
                    <li>TLS 1.3 encryption for data in transit</li>
                    <li>Regular security audits and penetration testing</li>
                    <li>Access controls and authentication requirements</li>
                    <li>Automatic deletion of documents after verification (configurable)</li>
                  </ul>
                  <p className="leading-relaxed">
                    However, no method of transmission over the Internet is 100% secure. While we strive to protect your data, we cannot guarantee absolute security.
                  </p>
                </div>
              </div>

              {/* Your Rights */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  6. Your Privacy Rights
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    Depending on your location, you may have the following rights:
                  </p>
                  <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                    <li><strong>Access:</strong> Request a copy of your personal data</li>
                    <li><strong>Correction:</strong> Update or correct inaccurate information</li>
                    <li><strong>Deletion:</strong> Request deletion of your data (subject to legal retention requirements)</li>
                    <li><strong>Portability:</strong> Receive your data in a structured, machine-readable format</li>
                    <li><strong>Objection:</strong> Object to processing of your data for certain purposes</li>
                    <li><strong>Withdrawal:</strong> Withdraw consent where processing is based on consent</li>
                  </ul>
                  <p className="leading-relaxed">
                    To exercise these rights, contact us at <a href="mailto:privacy@doculet.dev" className="underline" style={{ color: 'var(--brand-primary)' }}>privacy@doculet.dev</a>
                  </p>
                </div>
              </div>

              {/* Data Retention */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  7. Data Retention
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    We retain your information only for as long as necessary to fulfill the purposes outlined in this policy:
                  </p>
                  <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                    <li><strong>Account Data:</strong> Retained while your account is active and for 7 years after closure for legal compliance</li>
                    <li><strong>Documents:</strong> Deleted automatically after verification completion (default) or upon your request</li>
                    <li><strong>Verification Records:</strong> Retained for 7 years for audit and compliance purposes</li>
                    <li><strong>Payment Records:</strong> Retained for 7 years as required by financial regulations</li>
                  </ul>
                </div>
              </div>

              {/* Children's Privacy */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  8. Children&apos;s Privacy
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    Our Service is not intended for individuals under 18 years of age. We do not knowingly collect personal information from children. If you believe we have collected information from a child, please contact us immediately.
                  </p>
                </div>
              </div>

              {/* International Transfers */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  9. International Data Transfers
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    Your information may be transferred to and processed in countries other than your country of residence. We ensure appropriate safeguards are in place to protect your data in accordance with this Privacy Policy and applicable data protection laws.
                  </p>
                </div>
              </div>

              {/* Changes to Policy */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  10. Changes to This Privacy Policy
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    We may update this Privacy Policy from time to time. We will notify you of any material changes by posting the new policy on this page and updating the &quot;Last updated&quot; date. Your continued use of the Service after such changes constitutes acceptance of the updated policy.
                  </p>
                </div>
              </div>

              {/* Contact */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  11. Contact Us
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    If you have questions about this Privacy Policy or our data practices, please contact us:
                  </p>
                  <div className="space-y-2" style={{ color: 'var(--marketing-text-primary)' }}>
                    <p><strong>Email:</strong> <a href="mailto:privacy@doculet.dev" className="underline" style={{ color: 'var(--brand-primary)' }}>privacy@doculet.dev</a></p>
                    <p><strong>Address:</strong> Doculet, Lagos, Nigeria</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

