import { Metadata } from 'next'
import { Cookie } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Cookie Policy - Doculet',
  description: 'Cookie Policy for Doculet document verification platform.',
  alternates: {
    canonical: '/cookies',
  },
  openGraph: {
    title: 'Cookie Policy - Doculet',
    description: 'Learn about how Doculet uses cookies.',
    url: '/cookies',
  },
}

const cookieTypes = [
  {
    category: 'Essential Cookies',
    description: 'Required for the Service to function properly',
    examples: ['Authentication', 'Security', 'Session management'],
    necessary: true,
  },
  {
    category: 'Analytics Cookies',
    description: 'Help us understand how visitors use our Service',
    examples: ['Page views', 'User behavior', 'Performance metrics'],
    necessary: false,
  },
  {
    category: 'Functional Cookies',
    description: 'Enable enhanced functionality and personalization',
    examples: ['Language preferences', 'Theme settings', 'User preferences'],
    necessary: false,
  },
  {
    category: 'Marketing Cookies',
    description: 'Used to deliver relevant advertisements',
    examples: ['Ad targeting', 'Campaign tracking', 'Conversion tracking'],
    necessary: false,
  },
]

export default function CookiesPage() {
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
              <Cookie className="w-4 h-4" />
              Cookie Policy
            </div>
            <h1
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Cookie Policy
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
                  1. What Are Cookies?
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    Cookies are small text files that are placed on your device when you visit a website. They are widely used to make websites work more efficiently and provide information to website owners.
                  </p>
                  <p className="leading-relaxed">
                    Doculet uses cookies and similar tracking technologies to enhance your experience, analyze usage, and assist with marketing efforts.
                  </p>
                </div>
              </div>

              {/* Types of Cookies */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  2. Types of Cookies We Use
                </h2>
                <div className="space-y-6">
                  {cookieTypes.map((type) => (
                    <div
                      key={type.category}
                      className="p-6 rounded-[12px] border"
                      style={{ borderColor: 'var(--marketing-border)' }}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <h3
                          className="text-lg font-semibold"
                          style={{ color: 'var(--marketing-text-primary)' }}
                        >
                          {type.category}
                        </h3>
                        {type.necessary && (
                          <span
                            className="px-3 py-1 text-xs font-medium rounded-full"
                            style={{
                              backgroundColor: 'var(--status-success-bg)',
                              color: 'var(--status-success)',
                            }}
                          >
                            Required
                          </span>
                        )}
                      </div>
                      <p className="mb-3 leading-relaxed" style={{ color: 'var(--marketing-text-muted)' }}>
                        {type.description}
                      </p>
                      <div>
                        <p className="text-sm font-medium mb-2" style={{ color: 'var(--marketing-text-primary)' }}>
                          Examples:
                        </p>
                        <ul className="list-disc pl-6 space-y-1">
                          {type.examples.map((example) => (
                            <li key={example} className="text-sm leading-relaxed" style={{ color: 'var(--marketing-text-muted)' }}>
                              {example}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* How We Use Cookies */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  3. How We Use Cookies
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                    <li>Authenticate you and keep you signed in</li>
                    <li>Remember your preferences and settings</li>
                    <li>Analyze how you use our Service to improve it</li>
                    <li>Provide personalized content and features</li>
                    <li>Measure the effectiveness of our marketing campaigns</li>
                    <li>Ensure security and prevent fraud</li>
                  </ul>
                </div>
              </div>

              {/* Third-Party Cookies */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  4. Third-Party Cookies
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    We may use third-party services that set cookies on your device. These include:
                  </p>
                  <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                    <li><strong>Analytics:</strong> Google Analytics, PostHog (usage analytics)</li>
                    <li><strong>Payment Processing:</strong> PayStack (payment processing)</li>
                    <li><strong>Customer Support:</strong> Intercom, Zendesk (support chat)</li>
                    <li><strong>Marketing:</strong> Advertising platforms (if applicable)</li>
                  </ul>
                  <p className="leading-relaxed">
                    These third parties have their own privacy policies and cookie practices. We encourage you to review them.
                  </p>
                </div>
              </div>

              {/* Managing Cookies */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  5. Managing Cookies
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    You have the right to accept or reject cookies. Most web browsers automatically accept cookies, but you can usually modify your browser settings to decline cookies if you prefer.
                  </p>
                  <p className="leading-relaxed">
                    However, disabling cookies may affect the functionality of our Service. Essential cookies cannot be disabled as they are necessary for the Service to function.
                  </p>
                  <div className="mt-4">
                    <p className="font-medium mb-2" style={{ color: 'var(--marketing-text-primary)' }}>
                      Browser Settings:
                    </p>
                    <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                      <li><strong>Chrome:</strong> Settings → Privacy and security → Cookies and other site data</li>
                      <li><strong>Firefox:</strong> Options → Privacy & Security → Cookies and Site Data</li>
                      <li><strong>Safari:</strong> Preferences → Privacy → Cookies and website data</li>
                      <li><strong>Edge:</strong> Settings → Privacy, search, and services → Cookies and site permissions</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Cookie Duration */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  6. Cookie Duration
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    Cookies may be either &quot;persistent&quot; or &quot;session&quot; cookies:
                  </p>
                  <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                    <li><strong>Session Cookies:</strong> Temporary cookies that expire when you close your browser</li>
                    <li><strong>Persistent Cookies:</strong> Remain on your device for a set period or until you delete them</li>
                  </ul>
                  <p className="leading-relaxed">
                    We use both types of cookies to provide the best experience on our Service.
                  </p>
                </div>
              </div>

              {/* Updates */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  7. Updates to This Policy
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    We may update this Cookie Policy from time to time to reflect changes in our practices or for other operational, legal, or regulatory reasons. We will notify you of any material changes by posting the updated policy on this page.
                  </p>
                </div>
              </div>

              {/* Contact */}
              <div>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  8. Contact Us
                </h2>
                <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                  <p className="leading-relaxed">
                    If you have questions about our use of cookies, please contact us:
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

