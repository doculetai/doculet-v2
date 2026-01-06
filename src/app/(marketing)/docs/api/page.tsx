import { Metadata } from 'next'
import Link from 'next/link'
import {
  Key,
  Webhook,
  Code,
  FileText,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/interface/components/ui'

export const metadata: Metadata = {
  title: 'API Documentation - Doculet',
  description: 'Complete API reference for Doculet document verification platform. Authentication, endpoints, webhooks, and examples.',
  alternates: {
    canonical: '/docs/api',
  },
  openGraph: {
    title: 'API Documentation - Doculet',
    description: 'Complete API reference for Doculet document verification platform.',
    url: '/docs/api',
  },
}

const endpoints = [
  {
    method: 'POST',
    path: '/api/v2/documents',
    description: 'Upload and create a new document for verification',
    auth: 'Required',
  },
  {
    method: 'GET',
    path: '/api/v2/documents',
    description: 'List all documents for the authenticated user',
    auth: 'Required',
  },
  {
    method: 'GET',
    path: '/api/v2/documents/{id}',
    description: 'Get details of a specific document',
    auth: 'Required',
  },
  {
    method: 'POST',
    path: '/api/v2/verifications',
    description: 'Create a new verification request',
    auth: 'Required',
  },
  {
    method: 'GET',
    path: '/api/v2/verifications/{id}',
    description: 'Get verification status and results',
    auth: 'Required',
  },
  {
    method: 'GET',
    path: '/api/v2/verify/{token}',
    description: 'Public endpoint to verify a certificate by token',
    auth: 'Not Required',
  },
]

const codeExample = `// Example: Upload a document
const response = await fetch('https://api.doculet.dev/api/v2/documents', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer YOUR_API_KEY',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    file: 'base64_encoded_file',
    type: 'bank_statement',
    metadata: {
      bankName: 'Access Bank',
      accountNumber: '1234567890',
    },
  }),
});

const document = await response.json();
console.log(document);`

export default function APIDocsPage() {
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
              API DOCUMENTATION
            </p>
            <h1
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-6"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              API Reference
            </h1>
            <p
              className="text-[18px] lg:text-[20px] leading-[1.5] max-w-[600px] mx-auto"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Complete API documentation for integrating Doculet into your application. RESTful API with JSON responses.
            </p>
          </div>
        </div>
      </section>

      {/* Base URL */}
      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="max-w-[1000px] mx-auto">
            <h2
              className="text-2xl font-semibold mb-4"
              style={{ color: 'var(--marketing-text-primary)' }}
            >
              Base URL
            </h2>
            <div
              className="bg-white rounded-[12px] p-6 border mb-8"
              style={{ borderColor: 'var(--marketing-border)' }}
            >
              <code className="text-lg font-mono" style={{ color: 'var(--marketing-text-primary)' }}>
                https://api.doculet.dev
              </code>
            </div>

            {/* Authentication */}
            <div className="mb-12">
              <div className="flex items-center gap-3 mb-6">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <Key className="w-5 h-5 text-white" />
                </div>
                <h2
                  className="text-2xl font-semibold"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  Authentication
                </h2>
              </div>
              <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
                <p className="leading-relaxed">
                  All API requests require authentication using a Bearer token in the Authorization header:
                </p>
                <div
                  className="bg-white rounded-[12px] p-6 border font-mono text-sm"
                  style={{ borderColor: 'var(--marketing-border)' }}
                >
                  <code style={{ color: 'var(--marketing-text-primary)' }}>
                    Authorization: Bearer YOUR_API_KEY
                  </code>
                </div>
                <p className="leading-relaxed">
                  Get your API key from your dashboard settings. Keep it secure and never expose it in client-side code.
                </p>
              </div>
            </div>

            {/* Endpoints */}
            <div className="mb-12">
              <div className="flex items-center gap-3 mb-6">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <Code className="w-5 h-5 text-white" />
                </div>
                <h2
                  className="text-2xl font-semibold"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  Endpoints
                </h2>
              </div>
              <div className="space-y-4">
                {endpoints.map((endpoint) => (
                  <div
                    key={endpoint.path}
                    className="bg-white rounded-[12px] p-6 border transition-all duration-500 hover:shadow-marketing-card-hover"
                    style={{ borderColor: 'var(--marketing-border)' }}
                  >
                    <div className="flex items-start gap-4 mb-3">
                      <span
                        className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                          endpoint.method === 'GET'
                            ? 'bg-blue-100 text-blue-700'
                            : endpoint.method === 'POST'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-purple-100 text-purple-700'
                        }`}
                      >
                        {endpoint.method}
                      </span>
                      <code className="flex-1 font-mono text-sm" style={{ color: 'var(--marketing-text-primary)' }}>
                        {endpoint.path}
                      </code>
                      <span
                        className={`px-3 py-1 rounded-lg text-xs font-medium ${
                          endpoint.auth === 'Required'
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {endpoint.auth}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--marketing-text-muted)' }}>
                      {endpoint.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Code Example */}
            <div>
              <div className="flex items-center gap-3 mb-6">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <h2
                  className="text-2xl font-semibold"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  Code Example
                </h2>
              </div>
              <div
                className="bg-[#1e1e1e] rounded-[12px] p-6 border overflow-x-auto"
                style={{ borderColor: 'var(--marketing-border)' }}
              >
                <pre className="text-sm text-gray-300">
                  <code>{codeExample}</code>
                </pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Webhooks */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="max-w-[1000px] mx-auto">
            <div className="flex items-center gap-3 mb-6">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                <Webhook className="w-5 h-5 text-white" />
              </div>
              <h2
                className="text-2xl font-semibold"
                style={{ color: 'var(--marketing-text-primary)' }}
              >
                Webhooks
              </h2>
            </div>
            <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
              <p className="leading-relaxed">
                Receive real-time notifications when events occur in your account. Configure webhooks in your dashboard settings.
              </p>
              <div className="space-y-3">
                {[
                  'verification.completed',
                  'verification.failed',
                  'document.uploaded',
                  'document.processed',
                  'payment.completed',
                ].map((event) => (
                  <div
                    key={event}
                    className="flex items-center gap-3 p-4 bg-[var(--marketing-bg-light)] rounded-lg"
                  >
                    <CheckCircle2 className="w-5 h-5 flex-shrink-0" style={{ color: 'var(--status-success)' }} />
                    <code className="font-mono text-sm" style={{ color: 'var(--marketing-text-primary)' }}>
                      {event}
                    </code>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Rate Limits */}
      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="max-w-[1000px] mx-auto">
            <h2
              className="text-2xl font-semibold mb-6"
              style={{ color: 'var(--marketing-text-primary)' }}
            >
              Rate Limits
            </h2>
            <div className="space-y-4" style={{ color: 'var(--marketing-text-muted)' }}>
              <p className="leading-relaxed">
                API rate limits are applied per API key:
              </p>
              <div className="grid md:grid-cols-2 gap-4">
                {[
                  { plan: 'Free', limit: '100 requests/hour' },
                  { plan: 'Basic', limit: '1,000 requests/hour' },
                  { plan: 'Premium', limit: '10,000 requests/hour' },
                  { plan: 'Enterprise', limit: 'Unlimited' },
                ].map((tier) => (
                  <div
                    key={tier.plan}
                    className="bg-white rounded-[12px] p-6 border"
                    style={{ borderColor: 'var(--marketing-border)' }}
                  >
                    <h3 className="font-semibold mb-2" style={{ color: 'var(--marketing-text-primary)' }}>
                      {tier.plan}
                    </h3>
                    <p className="text-sm">{tier.limit}</p>
                  </div>
                ))}
              </div>
              <p className="text-sm leading-relaxed">
                Rate limit headers are included in all responses: <code className="font-mono">X-RateLimit-Limit</code>, <code className="font-mono">X-RateLimit-Remaining</code>, <code className="font-mono">X-RateLimit-Reset</code>
              </p>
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
            Ready to Integrate?
          </h2>
          <p
            className="text-[18px] lg:text-[20px] text-white/80 mb-8 max-w-[500px] mx-auto"
            style={{ letterSpacing: '-0.4px' }}
          >
            Get your API key and start integrating Doculet into your application.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/signup">
              <Button
                size="lg"
                variant="outline"
                className="!bg-white !text-[var(--brand-primary)] hover:!bg-gray-100 font-semibold rounded-[10px] px-8 border-white/20"
              >
                Get API Key
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Link href="/contact">
              <Button
                size="lg"
                variant="ghost"
                className="text-white border border-white/30 hover:bg-white/10 rounded-[10px] px-8"
              >
                Contact Sales
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

