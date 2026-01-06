'use client'

/**
 * University Help Center Page
 *
 * Help and support center for universities with:
 * - FAQ accordion
 * - Integration guide (API documentation link)
 * - How to verify documents
 * - How to manage team
 * - Contact support form
 */

import { useState, useCallback } from 'react'
import Link from 'next/link'
import { Button, Input, Card, Badge } from '@/interface/components/ui'
import { useSubmitSupportTicket } from '@/lib/react-query/hooks/support'

// ============================================================================
// Types
// ============================================================================

interface FAQItem {
  id: string
  question: string
  answer: string
  category: 'verification' | 'integration' | 'team' | 'applications' | 'account'
}

interface GuideItem {
  id: string
  title: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  href: string
  badge?: string
}

// ============================================================================
// FAQ Data
// ============================================================================

const FAQ_ITEMS: FAQItem[] = [
  {
    id: '1',
    category: 'verification',
    question: 'How do I verify a student document?',
    answer:
      'Navigate to the "Verify" section from your dashboard. Enter the verification code or QR code from the document. The system will automatically validate the document authenticity and display the verification result.',
  },
  {
    id: '2',
    category: 'verification',
    question: 'What types of documents can I verify?',
    answer:
      'You can verify various document types including academic transcripts, certificates, bank statements, identification documents, and recommendation letters. Each document type has specific verification criteria.',
  },
  {
    id: '3',
    category: 'verification',
    question: 'How long does verification take?',
    answer:
      'Most document verifications are instant when using the verification code. Manual verification requests may take up to 24-48 hours depending on the document type and issuing institution.',
  },
  {
    id: '4',
    category: 'verification',
    question: 'What if a document fails verification?',
    answer:
      'If a document fails verification, you will see the specific reason for failure. Common issues include expired documents, mismatched information, or documents from unverified issuers. You can request additional documentation from the applicant.',
  },
  {
    id: '5',
    category: 'integration',
    question: 'How do I integrate Doculet with our existing systems?',
    answer:
      'We provide a comprehensive REST API for integration. Visit our API documentation to get started. You will need to generate API keys from Settings > Integrations and follow the integration guide for your specific use case.',
  },
  {
    id: '6',
    category: 'integration',
    question: 'Can I automate document verification?',
    answer:
      'Yes! Our API supports automated verification workflows. You can integrate verification checks into your application portal, student information system, or any other platform. Webhooks are available for real-time notifications.',
  },
  {
    id: '7',
    category: 'integration',
    question: 'Is the API secure?',
    answer:
      'All API communications are encrypted using TLS 1.3. API keys are scoped with specific permissions, and you can rotate them at any time. We also support IP whitelisting for additional security.',
  },
  {
    id: '8',
    category: 'team',
    question: 'How do I add team members?',
    answer:
      'Go to Settings > Team Management and click "Invite Member". Enter their email address and select their role (Admin, Verifier, or Viewer). They will receive an invitation email to join your organization.',
  },
  {
    id: '9',
    category: 'team',
    question: 'What are the different team member roles?',
    answer:
      'Admin: Full access including billing and settings. Verifier: Can verify documents and manage applications. Viewer: Read-only access to view verifications and reports. You can customize permissions for each role.',
  },
  {
    id: '10',
    category: 'team',
    question: 'How do I remove a team member?',
    answer:
      'Navigate to Settings > Team Management, find the team member, and click "Remove". Their access will be revoked immediately. Any ongoing tasks assigned to them will need to be reassigned.',
  },
  {
    id: '11',
    category: 'applications',
    question: 'How do I manage student applications?',
    answer:
      'All applications are listed in the "Applications" section. You can filter by status, program, or date. Click on any application to view details, verify documents, and update the application status.',
  },
  {
    id: '12',
    category: 'applications',
    question: 'Can I bulk process applications?',
    answer:
      'Yes! Use the bulk import feature to process multiple applications at once. You can also use the batch verification feature to verify multiple documents simultaneously.',
  },
  {
    id: '13',
    category: 'account',
    question: 'How do I update our university profile?',
    answer:
      'Go to Settings > Organization Profile to update your university name, logo, contact information, and programs offered. Some changes may require verification before taking effect.',
  },
]

// ============================================================================
// Integration Guide Items
// ============================================================================

const GUIDE_ITEMS: GuideItem[] = [
  {
    id: '1',
    title: 'API Documentation',
    description: 'Complete API reference with code examples for all endpoints.',
    icon: CodeIcon,
    href: '/docs/api',
    badge: 'Essential',
  },
  {
    id: '2',
    title: 'Quick Start Guide',
    description: 'Get up and running with Doculet in under 10 minutes.',
    icon: RocketIcon,
    href: '/docs/quickstart',
  },
  {
    id: '3',
    title: 'Webhook Integration',
    description: 'Set up real-time notifications for verification events.',
    icon: WebhookIcon,
    href: '/docs/webhooks',
  },
  {
    id: '4',
    title: 'SDK Libraries',
    description: 'Official SDKs for Node.js, Python, PHP, and more.',
    icon: PackageIcon,
    href: '/docs/sdks',
  },
]

// ============================================================================
// Quick Actions
// ============================================================================

const QUICK_ACTIONS = [
  {
    title: 'Verify Document',
    description: 'Verify a student document using code or QR',
    icon: VerifyIcon,
    href: '/university/verify',
    color: 'brand' as const,
  },
  {
    title: 'Manage Team',
    description: 'Add or remove team members',
    icon: TeamIcon,
    href: '/university/settings/team',
    color: 'success' as const,
  },
  {
    title: 'View Applications',
    description: 'Review pending applications',
    icon: ApplicationsIcon,
    href: '/university/applications',
    color: 'gold' as const,
  },
  {
    title: 'API Settings',
    description: 'Manage API keys and integrations',
    icon: SettingsIcon,
    href: '/university/settings/integrations',
    color: 'info' as const,
  },
]

// ============================================================================
// FAQ Accordion Component
// ============================================================================

function FAQAccordion({
  items,
  openId,
  onToggle,
}: {
  items: FAQItem[]
  openId: string | null
  onToggle: (id: string) => void
}) {
  return (
    <div className="divide-y divide-border-light rounded-xl border border-border-light overflow-hidden">
      {items.map((item) => (
        <div key={item.id} className="bg-surface">
          <button
            type="button"
            className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-surface-hover transition-colors"
            onClick={() => onToggle(item.id)}
            aria-expanded={openId === item.id}
          >
            <span className="text-label-md text-fg font-medium pr-4">
              {item.question}
            </span>
            <ChevronIcon
              className={`w-5 h-5 text-fg-muted flex-shrink-0 transition-transform duration-200 ${
                openId === item.id ? 'rotate-180' : ''
              }`}
            />
          </button>
          <div
            className={`overflow-hidden transition-all duration-200 ${
              openId === item.id ? 'max-h-96' : 'max-h-0'
            }`}
          >
            <div className="px-5 pb-4 text-body-md text-fg-muted">
              {item.answer}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ============================================================================
// Contact Support Form
// ============================================================================

function ContactSupportForm() {
  const [formData, setFormData] = useState({
    subject: '',
    category: '',
    message: '',
    priority: 'normal',
  })
  const [submitted, setSubmitted] = useState(false)

  const { mutate: submitTicket, isPending } = useSubmitSupportTicket()

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      submitTicket(
        {
          subject: formData.subject,
          category: formData.category,
          message: formData.message,
          priority: formData.priority,
        },
        {
          onSuccess: () => {
            setSubmitted(true)
            setFormData({ subject: '', category: '', message: '', priority: 'normal' })
          },
        }
      )
    },
    [formData, submitTicket]
  )

  if (submitted) {
    return (
      <div className="text-center py-8">
        <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
          <CheckIcon className="w-8 h-8 text-success" />
        </div>
        <h3 className="text-label-lg text-fg font-medium mb-2">
          Support Request Submitted
        </h3>
        <p className="text-body-md text-fg-muted mb-4">
          Our team will respond within 24 hours. Check your email for updates.
        </p>
        <Button variant="secondary" onClick={() => setSubmitted(false)}>
          Submit Another Request
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Subject"
        placeholder="Brief description of your issue"
        value={formData.subject}
        onChange={(e) => setFormData((prev) => ({ ...prev, subject: e.target.value }))}
        required
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-label-sm font-medium text-fg mb-1.5">
            Category
          </label>
          <select
            value={formData.category}
            onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
            className="w-full h-10 px-3 bg-surface text-fg border border-border rounded-md text-body-md focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition-all"
            required
          >
            <option value="">Select a category</option>
            <option value="verification">Document Verification</option>
            <option value="integration">API & Integration</option>
            <option value="team">Team Management</option>
            <option value="applications">Applications</option>
            <option value="billing">Billing</option>
            <option value="technical">Technical Issue</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label className="block text-label-sm font-medium text-fg mb-1.5">
            Priority
          </label>
          <select
            value={formData.priority}
            onChange={(e) => setFormData((prev) => ({ ...prev, priority: e.target.value }))}
            className="w-full h-10 px-3 bg-surface text-fg border border-border rounded-md text-body-md focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition-all"
          >
            <option value="low">Low - General inquiry</option>
            <option value="normal">Normal - Issue affecting work</option>
            <option value="high">High - Urgent issue</option>
            <option value="critical">Critical - System down</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-label-sm font-medium text-fg mb-1.5">
          Message
        </label>
        <textarea
          value={formData.message}
          onChange={(e) => setFormData((prev) => ({ ...prev, message: e.target.value }))}
          className="w-full min-h-[120px] px-3 py-2 bg-surface text-fg border border-border rounded-md text-body-md focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition-all resize-y"
          placeholder="Please describe your issue in detail. Include any error messages or steps to reproduce..."
          required
        />
      </div>

      <Button type="submit" variant="primary" fullWidth loading={isPending}>
        <SendIcon className="w-4 h-4 mr-2" />
        Submit Request
      </Button>
    </form>
  )
}

// ============================================================================
// University Help Page
// ============================================================================

export default function UniversityHelpPage() {
  const [openFAQId, setOpenFAQId] = useState<string | null>(null)
  const [faqFilter, setFaqFilter] = useState<string>('all')

  const handleToggleFAQ = useCallback((id: string) => {
    setOpenFAQId((prev) => (prev === id ? null : id))
  }, [])

  const filteredFAQs = FAQ_ITEMS.filter(
    (item) => faqFilter === 'all' || item.category === faqFilter
  )

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-2 h-8 bg-gradient-to-b from-brand to-brand-gold rounded-full" />
          <h1 className="text-heading-xl text-fg">Help Center</h1>
        </div>
        <p className="text-body-md text-fg-muted ml-5">
          Resources and support for university administrators
        </p>
      </section>

      {/* Quick Actions */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {QUICK_ACTIONS.map((action, index) => {
            const colorClasses = {
              brand: 'bg-brand-primary-subtle text-brand group-hover:bg-brand',
              success: 'bg-success/10 text-success group-hover:bg-success',
              gold: 'bg-brand-gold/10 text-brand-gold group-hover:bg-brand-gold',
              info: 'bg-info/10 text-info group-hover:bg-info',
            }

            return (
              <Link
                key={action.title}
                href={action.href}
                className="group p-5 bg-surface rounded-xl border border-border-light hover:border-brand/30 hover:shadow-card transition-all"
                style={{ animationDelay: `${75 + index * 25}ms` }}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 transition-colors ${colorClasses[action.color]} group-hover:text-white`}
                >
                  <action.icon className="w-5 h-5" />
                </div>
                <h3 className="text-label-md text-fg font-medium group-hover:text-brand transition-colors">
                  {action.title}
                </h3>
                <p className="text-body-sm text-fg-muted mt-1">{action.description}</p>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Integration Guide */}
      <section className="animate-fade-up" style={{ animationDelay: '100ms' }}>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1.5 h-6 bg-brand rounded-full" />
          <h2 className="text-heading-md text-fg">Integration Guide</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {GUIDE_ITEMS.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="group flex items-start gap-4 p-5 bg-surface rounded-xl border border-border-light hover:border-brand/30 hover:shadow-card transition-all"
            >
              <div className="w-12 h-12 rounded-xl bg-surface-tertiary flex items-center justify-center flex-shrink-0 group-hover:bg-brand-primary-subtle transition-colors">
                <item.icon className="w-6 h-6 text-fg-muted group-hover:text-brand transition-colors" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-label-md text-fg font-medium group-hover:text-brand transition-colors">
                    {item.title}
                  </h3>
                  {item.badge && (
                    <Badge variant="brand" size="sm">
                      {item.badge}
                    </Badge>
                  )}
                </div>
                <p className="text-body-sm text-fg-muted mt-1">{item.description}</p>
              </div>
              <ArrowRightIcon className="w-5 h-5 text-fg-muted group-hover:text-brand group-hover:translate-x-1 transition-all flex-shrink-0" />
            </Link>
          ))}
        </div>

        {/* API Key Notice */}
        <div className="mt-4 p-4 bg-info/5 border border-info/20 rounded-xl flex items-start gap-3">
          <InfoIcon className="w-5 h-5 text-info flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-body-sm text-fg">
              <strong>Need API access?</strong> Generate your API keys from{' '}
              <Link href="/university/settings/integrations" className="text-brand hover:underline">
                Settings &gt; Integrations
              </Link>
              . Make sure to keep your keys secure and never expose them in client-side code.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="scroll-mt-8 animate-fade-up" style={{ animationDelay: '150ms' }}>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1.5 h-6 bg-success rounded-full" />
          <h2 className="text-heading-md text-fg">Frequently Asked Questions</h2>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { value: 'all', label: 'All' },
            { value: 'verification', label: 'Verification' },
            { value: 'integration', label: 'Integration' },
            { value: 'team', label: 'Team' },
            { value: 'applications', label: 'Applications' },
            { value: 'account', label: 'Account' },
          ].map((category) => (
            <button
              key={category.value}
              type="button"
              onClick={() => setFaqFilter(category.value)}
              className={`px-4 py-2 rounded-full text-label-sm font-medium transition-colors ${
                faqFilter === category.value
                  ? 'bg-brand text-white'
                  : 'bg-surface-tertiary text-fg-muted hover:bg-surface-hover'
              }`}
            >
              {category.label}
            </button>
          ))}
        </div>

        <FAQAccordion
          items={filteredFAQs}
          openId={openFAQId}
          onToggle={handleToggleFAQ}
        />
      </section>

      {/* Contact Support */}
      <section id="contact" className="scroll-mt-8 animate-fade-up" style={{ animationDelay: '200ms' }}>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1.5 h-6 bg-brand-gold rounded-full" />
          <h2 className="text-heading-md text-fg">Contact Support</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Contact Form */}
          <div className="lg:col-span-2">
            <Card padding="lg">
              <h3 className="text-label-lg text-fg font-medium mb-4">
                Submit a Support Request
              </h3>
              <ContactSupportForm />
            </Card>
          </div>

          {/* Contact Info & Resources */}
          <div className="space-y-4">
            <Card padding="md">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-primary-subtle flex items-center justify-center flex-shrink-0">
                  <EmailIcon className="w-5 h-5 text-brand" />
                </div>
                <div>
                  <h4 className="text-label-md text-fg font-medium">Enterprise Support</h4>
                  <p className="text-body-sm text-fg-muted mt-1">
                    enterprise@doculet.com
                  </p>
                  <p className="text-body-xs text-fg-placeholder mt-0.5">
                    Priority response for enterprise clients
                  </p>
                </div>
              </div>
            </Card>

            <Card padding="md">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center flex-shrink-0">
                  <BookIcon className="w-5 h-5 text-success" />
                </div>
                <div>
                  <h4 className="text-label-md text-fg font-medium">Documentation</h4>
                  <p className="text-body-sm text-fg-muted mt-1">
                    Comprehensive guides and tutorials
                  </p>
                  <Link
                    href="/docs"
                    className="text-label-xs text-brand hover:underline mt-2 inline-block"
                  >
                    Browse docs
                  </Link>
                </div>
              </div>
            </Card>

            <Card padding="md">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-gold/10 flex items-center justify-center flex-shrink-0">
                  <StatusIcon className="w-5 h-5 text-brand-gold" />
                </div>
                <div>
                  <h4 className="text-label-md text-fg font-medium">System Status</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                    <span className="text-body-sm text-success">All systems operational</span>
                  </div>
                  <Link
                    href="/status"
                    className="text-label-xs text-brand hover:underline mt-2 inline-block"
                  >
                    View status page
                  </Link>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  )
}

function VerifyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function TeamIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
    </svg>
  )
}

function ApplicationsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
    </svg>
  )
}

function SettingsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

function CodeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
    </svg>
  )
}

function RocketIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.39a4.493 4.493 0 00-1.757 4.306 4.493 4.493 0 004.306-1.758M16.5 9a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
    </svg>
  )
}

function WebhookIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
    </svg>
  )
}

function PackageIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
    </svg>
  )
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
    </svg>
  )
}

function InfoIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  )
}

function SendIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
    </svg>
  )
}

function EmailIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
    </svg>
  )
}

function BookIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
    </svg>
  )
}

function StatusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
  )
}
