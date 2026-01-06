import { Metadata } from 'next'
import { FileText } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Terms of Service - Doculet',
  description: 'Terms of Service for using Doculet document verification platform.',
  alternates: {
    canonical: '/terms',
  },
  openGraph: {
    title: 'Terms of Service - Doculet',
    description: 'Terms of Service for using Doculet document verification platform.',
    url: '/terms',
  },
}

export default function TermsPage() {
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
              <FileText className="w-4 h-4" />
              Legal
            </div>
            <h1
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Terms of Service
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
                    Welcome to Doculet (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;). These Terms of Service (&quot;Terms&quot;) govern your access to and use of the Doculet platform, including our website, mobile applications, and services (collectively, the &quot;Service&quot;).
                  </p>
                  <p className="leading-relaxed">
                    By accessing or using the Service, you agree to be bound by these Terms. If you disagree with any part of these Terms, you may not access the Service.
                  </p>
                </div>
              </div>

              {/* Eligibility */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  2. Eligibility
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    You must be at least 18 years old to use the Service. By using the Service, you represent and warrant that you meet this age requirement and have the legal capacity to enter into these Terms.
                  </p>
                  <p className="leading-relaxed">
                    If you are using the Service on behalf of an organization, you represent that you have the authority to bind that organization to these Terms.
                  </p>
                </div>
              </div>

              {/* Account Registration */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  3. Account Registration
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    To access certain features of the Service, you must register for an account. When you register, you agree to:
                  </p>
                  <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                    <li>Provide accurate, current, and complete information</li>
                    <li>Maintain and promptly update your account information</li>
                    <li>Keep your password secure and confidential</li>
                    <li>Notify us immediately of any unauthorized access to your account</li>
                    <li>Be responsible for all activities that occur under your account</li>
                  </ul>
                </div>
              </div>

              {/* Document Verification Services */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  4. Document Verification Services
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    Doculet provides AI-powered document verification services. You understand and agree that:
                  </p>
                  <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                    <li>You will only submit documents that you have the legal right to submit</li>
                    <li>All documents submitted must be authentic and unaltered</li>
                    <li>Submitting falsified, forged, or fraudulent documents is strictly prohibited</li>
                    <li>Verification results are based on our AI analysis and may not be 100% accurate</li>
                    <li>We reserve the right to refuse or terminate service for any document</li>
                  </ul>
                  <p className="leading-relaxed">
                    Fraudulent use of the Service may result in immediate account termination and referral to appropriate legal authorities.
                  </p>
                </div>
              </div>

              {/* Acceptable Use */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  5. Acceptable Use
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">You agree not to:</p>
                  <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                    <li>Use the Service for any illegal purpose or in violation of any laws</li>
                    <li>Submit false, fraudulent, or misleading information</li>
                    <li>Attempt to gain unauthorized access to the Service or other accounts</li>
                    <li>Interfere with or disrupt the Service or servers</li>
                    <li>Use automated systems to access the Service without permission</li>
                    <li>Reproduce, duplicate, or copy any portion of the Service</li>
                    <li>Reverse engineer or attempt to extract source code</li>
                  </ul>
                </div>
              </div>

              {/* Payment Terms */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  6. Payment Terms
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    Our Service operates on a pay-per-verification model. By purchasing credits or using paid features, you agree to:
                  </p>
                  <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                    <li>Pay all fees associated with your use of the Service</li>
                    <li>Provide accurate payment information</li>
                    <li>Authorize us to charge your payment method</li>
                    <li>Understand that all fees are non-refundable except as required by law</li>
                    <li>Accept that prices may change with 30 days&apos; notice</li>
                  </ul>
                </div>
              </div>

              {/* Intellectual Property */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  7. Intellectual Property
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    The Service, including its original content, features, and functionality, is owned by Doculet and protected by international copyright, trademark, and other intellectual property laws.
                  </p>
                  <p className="leading-relaxed">
                    You retain ownership of documents you submit. By submitting documents, you grant us a limited license to use, process, and store them solely for the purpose of providing verification services.
                  </p>
                </div>
              </div>

              {/* Disclaimers */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  8. Disclaimers
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    THE SERVICE IS PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED. WE DISCLAIM ALL WARRANTIES, INCLUDING BUT NOT LIMITED TO:
                  </p>
                  <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                    <li>Accuracy, completeness, or reliability of verification results</li>
                    <li>Uninterrupted or error-free operation</li>
                    <li>Security or freedom from viruses or harmful components</li>
                    <li>Fitness for a particular purpose</li>
                  </ul>
                </div>
              </div>

              {/* Limitation of Liability */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  9. Limitation of Liability
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    TO THE MAXIMUM EXTENT PERMITTED BY LAW, DOCULET SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING BUT NOT LIMITED TO LOSS OF PROFITS, DATA, OR USE, ARISING OUT OF OR RELATING TO YOUR USE OF THE SERVICE.
                  </p>
                  <p className="leading-relaxed">
                    Our total liability for any claims arising from the Service shall not exceed the amount you paid to us in the 12 months preceding the claim.
                  </p>
                </div>
              </div>

              {/* Termination */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  10. Termination
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    We may terminate or suspend your account immediately, without prior notice, for conduct that we believe violates these Terms or is harmful to other users, us, or third parties.
                  </p>
                  <p className="leading-relaxed">
                    You may terminate your account at any time by contacting us or using the account deletion feature in your settings.
                  </p>
                </div>
              </div>

              {/* Changes to Terms */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  11. Changes to Terms
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    We reserve the right to modify these Terms at any time. We will notify you of material changes by posting the updated Terms on this page and updating the &quot;Last updated&quot; date. Your continued use of the Service after such changes constitutes acceptance of the updated Terms.
                  </p>
                </div>
              </div>

              {/* Governing Law */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  12. Governing Law
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    These Terms shall be governed by and construed in accordance with the laws of Nigeria, without regard to its conflict of law provisions. Any disputes arising from these Terms shall be subject to the exclusive jurisdiction of the courts of Lagos, Nigeria.
                  </p>
                </div>
              </div>

              {/* Contact */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  13. Contact Us
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    If you have questions about these Terms, please contact us:
                  </p>
                  <div className="space-y-2" style={{ color: 'var(--marketing-text-primary)' }}>
                    <p><strong>Email:</strong> <a href="mailto:legal@doculet.dev" className="underline" style={{ color: 'var(--brand-primary)' }}>legal@doculet.dev</a></p>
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

