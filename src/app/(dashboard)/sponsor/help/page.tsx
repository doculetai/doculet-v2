'use client'

/**
 * Sponsor Help Center Page
 *
 * Help and support center for sponsors with:
 * - FAQ accordion with common questions
 * - Getting started guide
 * - How to invite students
 * - How to view documents
 * - Contact support form
 * - Video tutorials (placeholder)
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
  category: 'getting-started' | 'students' | 'documents' | 'billing' | 'account'
}

interface VideoTutorial {
  id: string
  title: string
  description: string
  duration: string
  thumbnailUrl?: string
}

// ============================================================================
// FAQ Data
// ============================================================================

const FAQ_ITEMS: FAQItem[] = [
  {
    id: '1',
    category: 'getting-started',
    question: 'How do I get started as a sponsor?',
    answer:
      'Getting started is easy! First, complete your profile verification. Then, you can invite students via email or share your sponsor link. Once students accept your invitation, you can allocate credits and start sponsoring their document verifications.',
  },
  {
    id: '2',
    category: 'getting-started',
    question: 'What are credits and how do they work?',
    answer:
      'Credits are the currency used to pay for document verifications. When you sponsor a student, you allocate a credit limit to them. Each verification request deducts credits from this allocation. You can top up credits anytime from your wallet.',
  },
  {
    id: '3',
    category: 'students',
    question: 'How do I invite a student to sponsor?',
    answer:
      'Go to the "Invitations" page and click "Invite Student". Enter the student\'s email address and set their initial credit allocation. The student will receive an email invitation and can accept to join your sponsorship program.',
  },
  {
    id: '4',
    category: 'students',
    question: 'Can I sponsor multiple students?',
    answer:
      'Yes! You can sponsor as many students as you want. Each student has their own credit allocation, and you can manage all sponsorships from your dashboard. There is no limit to the number of students you can sponsor.',
  },
  {
    id: '5',
    category: 'students',
    question: 'How do I remove a student from my sponsorship?',
    answer:
      'You can terminate a sponsorship at any time from the student\'s profile page. Click "Terminate Sponsorship" and confirm. Any unused credits allocated to that student will be returned to your wallet.',
  },
  {
    id: '6',
    category: 'documents',
    question: 'Can I view the documents my sponsored students upload?',
    answer:
      'Yes, you can view documents that students have explicitly shared with you. Go to the "Documents" section to see all shared documents. Students control which documents are visible to their sponsors.',
  },
  {
    id: '7',
    category: 'documents',
    question: 'How do I know when a document is verified?',
    answer:
      'You\'ll receive notifications when documents are verified. You can also check the status in the "Verifications" section of your dashboard. Each verification shows the document type, status, and verification date.',
  },
  {
    id: '8',
    category: 'billing',
    question: 'How do I add credits to my account?',
    answer:
      'Go to your "Wallet" page and click "Top Up Credits". You can pay using bank transfer, card payment, or other supported payment methods. Credits are added instantly after successful payment.',
  },
  {
    id: '9',
    category: 'billing',
    question: 'Can I get a refund for unused credits?',
    answer:
      'Unused credits remain in your wallet and can be used for future sponsorships. If you need a refund, please contact our support team with your request. Refund policies may vary based on payment method.',
  },
  {
    id: '10',
    category: 'account',
    question: 'How do I update my organization details?',
    answer:
      'Go to Settings > Organization to update your company name, address, logo, and other details. Some changes may require verification before they take effect.',
  },
]

// ============================================================================
// Video Tutorials Data
// ============================================================================

const VIDEO_TUTORIALS: VideoTutorial[] = [
  {
    id: '1',
    title: 'Getting Started as a Sponsor',
    description: 'Learn how to set up your sponsor account and start sponsoring students.',
    duration: '5:30',
  },
  {
    id: '2',
    title: 'Managing Student Sponsorships',
    description: 'How to invite students, allocate credits, and manage sponsorships.',
    duration: '8:15',
  },
  {
    id: '3',
    title: 'Understanding Document Verification',
    description: 'Learn about the verification process and how to track document status.',
    duration: '6:45',
  },
  {
    id: '4',
    title: 'Billing and Credit Management',
    description: 'How to top up credits, view transactions, and manage your wallet.',
    duration: '4:20',
  },
]

// ============================================================================
// Getting Started Steps
// ============================================================================

const GETTING_STARTED_STEPS = [
  {
    step: 1,
    title: 'Complete Your Profile',
    description: 'Add your organization details and verify your account to get started.',
    href: '/sponsor/settings/profile',
    icon: ProfileIcon,
  },
  {
    step: 2,
    title: 'Add Credits',
    description: 'Top up your wallet with credits to sponsor student verifications.',
    href: '/sponsor/wallet',
    icon: WalletIcon,
  },
  {
    step: 3,
    title: 'Invite Students',
    description: 'Send invitations to students you want to sponsor.',
    href: '/sponsor/invitations',
    icon: InviteIcon,
  },
  {
    step: 4,
    title: 'Monitor Progress',
    description: 'Track verifications and manage your sponsorships from the dashboard.',
    href: '/sponsor',
    icon: DashboardIcon,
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
// Video Tutorial Card
// ============================================================================

function VideoTutorialCard({ tutorial }: { tutorial: VideoTutorial }) {
  return (
    <div className="group bg-surface rounded-xl border border-border-light overflow-hidden hover:shadow-card transition-all duration-200">
      {/* Thumbnail placeholder */}
      <div className="relative aspect-video bg-surface-tertiary flex items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-br from-brand/10 to-brand-gold/10" />
        <div className="relative w-16 h-16 rounded-full bg-brand/90 flex items-center justify-center group-hover:bg-brand transition-colors">
          <PlayIcon className="w-6 h-6 text-white ml-1" />
        </div>
        <div className="absolute bottom-2 right-2">
          <Badge variant="secondary" size="sm">
            {tutorial.duration}
          </Badge>
        </div>
      </div>
      <div className="p-4">
        <h3 className="text-label-md text-fg font-medium group-hover:text-brand transition-colors">
          {tutorial.title}
        </h3>
        <p className="text-body-sm text-fg-muted mt-1">{tutorial.description}</p>
      </div>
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
        },
        {
          onSuccess: () => {
            setSubmitted(true)
            setFormData({ subject: '', category: '', message: '' })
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
          Message Sent Successfully
        </h3>
        <p className="text-body-md text-fg-muted mb-4">
          Our support team will get back to you within 24 hours.
        </p>
        <Button variant="secondary" onClick={() => setSubmitted(false)}>
          Send Another Message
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
          <option value="billing">Billing & Payments</option>
          <option value="students">Student Management</option>
          <option value="documents">Document Verification</option>
          <option value="account">Account Settings</option>
          <option value="technical">Technical Issue</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div>
        <label className="block text-label-sm font-medium text-fg mb-1.5">
          Message
        </label>
        <textarea
          value={formData.message}
          onChange={(e) => setFormData((prev) => ({ ...prev, message: e.target.value }))}
          className="w-full min-h-[120px] px-3 py-2 bg-surface text-fg border border-border rounded-md text-body-md focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition-all resize-y"
          placeholder="Please describe your issue in detail..."
          required
        />
      </div>

      <Button type="submit" variant="primary" fullWidth loading={isPending}>
        <SendIcon className="w-4 h-4 mr-2" />
        Send Message
      </Button>
    </form>
  )
}

// ============================================================================
// Sponsor Help Page
// ============================================================================

export default function SponsorHelpPage() {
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
          <div className="w-2 h-8 bg-gradient-to-b from-brand-gold to-brand rounded-full" />
          <h1 className="text-heading-xl text-fg">Help Center</h1>
        </div>
        <p className="text-body-md text-fg-muted ml-5">
          Find answers and get support for your sponsor account
        </p>
      </section>

      {/* Quick Links */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            href="#getting-started"
            className="group p-5 bg-surface rounded-xl border border-border-light hover:border-brand/30 hover:shadow-card transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-brand-primary-subtle flex items-center justify-center mb-3 group-hover:bg-brand group-hover:text-white transition-colors">
              <RocketIcon className="w-5 h-5 text-brand group-hover:text-white" />
            </div>
            <h3 className="text-label-md text-fg font-medium group-hover:text-brand transition-colors">
              Getting Started
            </h3>
            <p className="text-body-sm text-fg-muted mt-1">
              Learn the basics of sponsoring students
            </p>
          </Link>

          <Link
            href="#faq"
            className="group p-5 bg-surface rounded-xl border border-border-light hover:border-brand/30 hover:shadow-card transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center mb-3 group-hover:bg-success transition-colors">
              <QuestionIcon className="w-5 h-5 text-success group-hover:text-white" />
            </div>
            <h3 className="text-label-md text-fg font-medium group-hover:text-brand transition-colors">
              FAQ
            </h3>
            <p className="text-body-sm text-fg-muted mt-1">
              Common questions answered
            </p>
          </Link>

          <Link
            href="#contact"
            className="group p-5 bg-surface rounded-xl border border-border-light hover:border-brand/30 hover:shadow-card transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-brand-gold/10 flex items-center justify-center mb-3 group-hover:bg-brand-gold transition-colors">
              <SupportIcon className="w-5 h-5 text-brand-gold group-hover:text-white" />
            </div>
            <h3 className="text-label-md text-fg font-medium group-hover:text-brand transition-colors">
              Contact Support
            </h3>
            <p className="text-body-sm text-fg-muted mt-1">
              Get help from our team
            </p>
          </Link>
        </div>
      </section>

      {/* Getting Started Guide */}
      <section id="getting-started" className="scroll-mt-8 animate-fade-up" style={{ animationDelay: '100ms' }}>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1.5 h-6 bg-brand rounded-full" />
          <h2 className="text-heading-md text-fg">Getting Started</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {GETTING_STARTED_STEPS.map((item, index) => (
            <Link
              key={item.step}
              href={item.href}
              className="group relative p-5 bg-surface rounded-xl border border-border-light hover:border-brand/30 hover:shadow-card transition-all"
              style={{ animationDelay: `${150 + index * 50}ms` }}
            >
              <div className="absolute top-4 right-4">
                <span className="text-heading-lg text-surface-tertiary font-bold">
                  {item.step}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-brand-primary-subtle flex items-center justify-center mb-3 group-hover:bg-brand transition-colors">
                <item.icon className="w-5 h-5 text-brand group-hover:text-white" />
              </div>
              <h3 className="text-label-md text-fg font-medium group-hover:text-brand transition-colors">
                {item.title}
              </h3>
              <p className="text-body-sm text-fg-muted mt-1">{item.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Video Tutorials */}
      <section className="animate-fade-up" style={{ animationDelay: '150ms' }}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-6 bg-brand-gold rounded-full" />
            <h2 className="text-heading-md text-fg">Video Tutorials</h2>
            <Badge variant="info" size="sm">
              Coming Soon
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {VIDEO_TUTORIALS.map((tutorial) => (
            <VideoTutorialCard key={tutorial.id} tutorial={tutorial} />
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="scroll-mt-8 animate-fade-up" style={{ animationDelay: '200ms' }}>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1.5 h-6 bg-success rounded-full" />
          <h2 className="text-heading-md text-fg">Frequently Asked Questions</h2>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { value: 'all', label: 'All' },
            { value: 'getting-started', label: 'Getting Started' },
            { value: 'students', label: 'Students' },
            { value: 'documents', label: 'Documents' },
            { value: 'billing', label: 'Billing' },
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
      <section id="contact" className="scroll-mt-8 animate-fade-up" style={{ animationDelay: '250ms' }}>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1.5 h-6 bg-brand-gold rounded-full" />
          <h2 className="text-heading-md text-fg">Contact Support</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Contact Form */}
          <div className="lg:col-span-2">
            <Card padding="lg">
              <h3 className="text-label-lg text-fg font-medium mb-4">
                Send us a message
              </h3>
              <ContactSupportForm />
            </Card>
          </div>

          {/* Contact Info */}
          <div className="space-y-4">
            <Card padding="md">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-primary-subtle flex items-center justify-center flex-shrink-0">
                  <EmailIcon className="w-5 h-5 text-brand" />
                </div>
                <div>
                  <h4 className="text-label-md text-fg font-medium">Email</h4>
                  <p className="text-body-sm text-fg-muted mt-1">
                    support@doculet.com
                  </p>
                  <p className="text-body-xs text-fg-placeholder mt-0.5">
                    Response within 24 hours
                  </p>
                </div>
              </div>
            </Card>

            <Card padding="md">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center flex-shrink-0">
                  <PhoneIcon className="w-5 h-5 text-success" />
                </div>
                <div>
                  <h4 className="text-label-md text-fg font-medium">Phone</h4>
                  <p className="text-body-sm text-fg-muted mt-1">
                    +234 800 123 4567
                  </p>
                  <p className="text-body-xs text-fg-placeholder mt-0.5">
                    Mon-Fri, 9am-5pm WAT
                  </p>
                </div>
              </div>
            </Card>

            <Card padding="md">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-gold/10 flex items-center justify-center flex-shrink-0">
                  <ChatIcon className="w-5 h-5 text-brand-gold" />
                </div>
                <div>
                  <h4 className="text-label-md text-fg font-medium">Live Chat</h4>
                  <p className="text-body-sm text-fg-muted mt-1">
                    Available on dashboard
                  </p>
                  <p className="text-body-xs text-fg-placeholder mt-0.5">
                    Real-time support
                  </p>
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

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M8 5v14l11-7z" />
    </svg>
  )
}

function ProfileIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  )
}

function WalletIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
    </svg>
  )
}

function InviteIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
    </svg>
  )
}

function DashboardIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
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

function QuestionIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
    </svg>
  )
}

function SupportIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.712 4.33a9.027 9.027 0 011.652 1.306c.51.51.944 1.064 1.306 1.652M16.712 4.33l-3.448 4.138m3.448-4.138a9.014 9.014 0 00-9.424 0M19.67 7.288l-4.138 3.448m4.138-3.448a9.014 9.014 0 010 9.424m-4.138-5.976a3.736 3.736 0 00-.88-1.388 3.737 3.737 0 00-1.388-.88m2.268 2.268a3.765 3.765 0 010 2.528m-2.268-4.796a3.765 3.765 0 00-2.528 0m4.796 4.796c-.181.506-.475.982-.88 1.388a3.736 3.736 0 01-1.388.88m2.268-2.268l4.138 3.448m0 0a9.027 9.027 0 01-1.306 1.652c-.51.51-1.064.944-1.652 1.306m0 0l-3.448-4.138m3.448 4.138a9.014 9.014 0 01-9.424 0m5.976-4.138a3.765 3.765 0 01-2.528 0m0 0a3.736 3.736 0 01-1.388-.88 3.737 3.737 0 01-.88-1.388m2.268 2.268L7.288 19.67m0 0a9.024 9.024 0 01-1.652-1.306 9.027 9.027 0 01-1.306-1.652m0 0l4.138-3.448M4.33 16.712a9.014 9.014 0 010-9.424m4.138 5.976a3.765 3.765 0 010-2.528m0 0c.181-.506.475-.982.88-1.388a3.736 3.736 0 011.388-.88m-2.268 2.268L4.33 7.288m6.406 1.18L7.288 4.33m0 0a9.024 9.024 0 00-1.652 1.306A9.025 9.025 0 004.33 7.288" />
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

function PhoneIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
    </svg>
  )
}

function ChatIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
    </svg>
  )
}
