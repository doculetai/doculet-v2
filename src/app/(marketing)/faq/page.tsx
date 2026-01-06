'use client'

/**
 * FAQ Page
 *
 * Brex-style FAQ page with searchable, categorized questions.
 */

import { useState } from 'react'
import Link from 'next/link'
import {
  ChevronDown,
  Search,
  MessageCircle,
  Mail,
  ArrowRight,
} from 'lucide-react'
import { Button } from '@/interface/components/ui'
import { cn } from '@/lib/utils'

const faqs = [
  {
    category: 'General',
    questions: [
      {
        question: 'What is Doculet?',
        answer: 'Doculet verifies financial documents for international students. We verify bank statements and sponsor letters, providing certified proof universities trust.',
      },
      {
        question: 'Who can use Doculet?',
        answer: 'Students verify documents for visa applications. Sponsors provide financial support. Universities verify student financial standing.',
      },
      {
        question: 'How does Doculet verification work?',
        answer: 'AI analyzes documents and verifies with banks. Upload a document, AI extracts data. For bank statements, we connect to your bank. Receive a tamper-proof certificate with QR code.',
      },
      {
        question: 'Is Doculet secure?',
        answer: 'Yes. We use bank-grade encryption, secure connections, and comply with international data protection standards. Your documents are never shared without your explicit consent.',
      },
    ],
  },
  {
    category: 'For Students',
    questions: [
      {
        question: 'How do I verify my bank statement?',
        answer: 'Create an account, upload your bank statement, and connect your bank account for instant verification or wait for manual review. Download certificate when verified.',
      },
      {
        question: 'What documents can I verify?',
        answer: 'We support bank statements, sponsor affidavit letters, proof of funds letters, and employment/income verification letters.',
      },
      {
        question: 'How long does verification take?',
        answer: 'Bank-linked verification is instant. Manual review takes 1-3 business days. AI pre-analysis provides results within minutes.',
      },
      {
        question: 'Can I share my verification with multiple universities?',
        answer: 'Yes. Generate shareable links or download certificates to send to multiple universities. Each share is tracked.',
      },
      {
        question: 'What if my verification fails?',
        answer: 'If verification fails, you\'ll receive detailed feedback. You can correct issues and resubmit. Our support team is available to help.',
      },
    ],
  },
  {
    category: 'For Sponsors',
    questions: [
      {
        question: 'How do I sponsor a student?',
        answer: 'Create a sponsor account, receive an invitation, or invite students directly. Verify identity and provide attestation.',
      },
      {
        question: 'What is sponsor attestation?',
        answer: 'Your official confirmation of financial support. Creates a verified link and adds credibility to their financial proof.',
      },
      {
        question: 'Can I sponsor multiple students?',
        answer: 'Yes, you can sponsor as many students as needed. Each sponsorship is tracked separately, and you can manage all your sponsorships from your dashboard.',
      },
      {
        question: 'What information do I need to provide?',
        answer: 'You\'ll need to verify your identity (BVN or NIN), provide proof of funds, and confirm your sponsorship commitment.',
      },
    ],
  },
  {
    category: 'For Universities',
    questions: [
      {
        question: 'How do we integrate with Doculet?',
        answer: 'Sign up for an institutional account. Receive verification links from students, access our API, and set custom requirements.',
      },
      {
        question: 'How do we verify a student\'s certificate?',
        answer: 'Each Doculet certificate has a unique QR code. Simply scan it or enter the certificate ID on our verification page to instantly confirm its authenticity and view the verified details.',
      },
      {
        question: 'Is there an API for bulk verification?',
        answer: 'Yes. Our API allows you to verify multiple certificates programmatically. Contact sales for API access and documentation.',
      },
      {
        question: 'What information is included in a verification?',
        answer: 'Each verification includes document authenticity, trust score, fraud risk assessment, bank confirmation (if applicable), and identity verification status.',
      },
    ],
  },
  {
    category: 'Pricing & Payments',
    questions: [
      {
        question: 'How much does Doculet cost?',
        answer: 'We offer flexible pay-per-verification pricing. AI verification starts at ₦500, Bank verification at ₦2,000, and Full verification (with identity check) at ₦5,000. Buy credit packages for discounts up to 15%.',
      },
      {
        question: 'What payment methods do you accept?',
        answer: 'We accept card payments (Visa, Mastercard), bank transfers, and mobile money. International cards are supported.',
      },
      {
        question: 'How do I get started?',
        answer: 'Sign up for a free account, add credits to your wallet, and start verifying documents. No subscription required.',
      },
      {
        question: 'Do credits expire?',
        answer: 'No, credits never expire. Use them whenever you need to verify documents.',
      },
      {
        question: 'Can I get a refund?',
        answer: 'Credits are non-refundable, but you can use them for any verification at any time. Contact support if you have concerns.',
      },
    ],
  },
  {
    category: 'Security & Privacy',
    questions: [
      {
        question: 'How is my data protected?',
        answer: 'We use AES-256 encryption, TLS 1.3 for data in transit, and comply with NDPR and GDPR. Documents are automatically deleted after verification unless you choose to keep them.',
      },
      {
        question: 'Who can see my documents?',
        answer: 'Only you and the universities you explicitly share with. We never share your documents with third parties without your consent.',
      },
      {
        question: 'Can I delete my data?',
        answer: 'Yes. You can request data deletion at any time through your account settings or by contacting privacy@doculet.dev. Some data may be retained for legal compliance.',
      },
      {
        question: 'What happens if there\'s a data breach?',
        answer: 'We have comprehensive security measures in place. In the unlikely event of a breach, we will notify affected users within 72 hours as required by law.',
      },
    ],
  },
]

export default function FAQPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [openItems, setOpenItems] = useState<Set<string>>(new Set())
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const toggleItem = (category: string, questionIndex: number) => {
    const key = `${category}-${questionIndex}`
    setOpenItems((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(key)) {
        newSet.delete(key)
      } else {
        newSet.add(key)
      }
      return newSet
    })
  }

  const filteredFaqs = faqs.filter((faq) => {
    if (selectedCategory && faq.category !== selectedCategory) return false
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      faq.category.toLowerCase().includes(query) ||
      faq.questions.some(
        (q) =>
          q.question.toLowerCase().includes(query) ||
          q.answer.toLowerCase().includes(query)
      )
    )
  })

  const allCategories = faqs.map((f) => f.category)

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
              FAQ
            </p>
            <h1
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-6"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Frequently asked questions
            </h1>
            <p
              className="text-[18px] lg:text-[20px] leading-[1.5] max-w-[600px] mx-auto mb-8"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Find answers to common questions about Doculet. Can&apos;t find what you&apos;re looking for? Contact our support team.
            </p>

            {/* Search */}
            <div className="max-w-md mx-auto mb-8">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: 'var(--marketing-text-muted)' }} />
                <input
                  type="text"
                  placeholder="Search questions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-12 pl-12 pr-4 rounded-[10px] border text-[15px] focus:outline-none focus:ring-2 transition-all"
                  style={{
                    borderColor: 'var(--marketing-border)',
                    color: 'var(--marketing-text-primary)',
                    backgroundColor: 'white',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = 'var(--brand-primary)'
                    e.currentTarget.style.boxShadow = '0 0 0 3px var(--brand-primary-subtle)'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = 'var(--marketing-border)'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                />
              </div>
            </div>

            {/* Category Filter */}
            <div className="flex flex-wrap justify-center gap-2">
              <button
                onClick={() => setSelectedCategory(null)}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-all',
                  !selectedCategory
                    ? 'bg-[var(--brand-primary)] text-white'
                    : 'bg-[var(--marketing-bg-light)] text-[var(--marketing-text-muted)] hover:bg-[var(--marketing-border)]'
                )}
              >
                All
              </button>
              {allCategories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    'px-4 py-2 rounded-lg text-sm font-medium transition-all',
                    selectedCategory === category
                      ? 'bg-[var(--brand-primary)] text-white'
                      : 'bg-[var(--marketing-bg-light)] text-[var(--marketing-text-muted)] hover:bg-[var(--marketing-border)]'
                  )}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Content */}
      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="max-w-[1000px] mx-auto space-y-8">
            {filteredFaqs.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-lg" style={{ color: 'var(--marketing-text-muted)' }}>
                  No questions found matching &quot;{searchQuery}&quot;
                </p>
              </div>
            ) : (
              filteredFaqs.map((faq) => (
                <div key={faq.category}>
                  <h2
                    className="text-2xl font-semibold mb-6"
                    style={{ color: 'var(--marketing-text-primary)' }}
                  >
                    {faq.category}
                  </h2>
                  <div className="space-y-4">
                    {faq.questions.map((item, index) => {
                      const key = `${faq.category}-${index}`
                      const isOpen = openItems.has(key)
                      return (
                        <div
                          key={index}
                          className="bg-white rounded-[12px] border overflow-hidden transition-all duration-200"
                          style={{ borderColor: 'var(--marketing-border)' }}
                        >
                          <button
                            onClick={() => toggleItem(faq.category, index)}
                            className="w-full px-6 py-5 flex items-center justify-between text-left group"
                          >
                            <span
                              className="font-semibold pr-4 transition-colors"
                              style={{
                                color: isOpen ? 'var(--brand-primary)' : 'var(--marketing-text-primary)',
                              }}
                            >
                              {item.question}
                            </span>
                            <ChevronDown
                              className={cn(
                                'w-5 h-5 flex-shrink-0 transition-transform duration-200',
                                isOpen && 'rotate-180'
                              )}
                              style={{ color: 'var(--marketing-text-muted)' }}
                            />
                          </button>
                          <div
                            className={cn(
                              'overflow-hidden transition-all duration-200',
                              isOpen ? 'max-h-96 pb-5' : 'max-h-0'
                            )}
                          >
                            <p className="px-6 leading-relaxed" style={{ color: 'var(--marketing-text-muted)' }}>
                              {item.answer}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Still Have Questions */}
      <section className="py-[72px] lg:py-[96px] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div
            className="max-w-[1000px] mx-auto rounded-[12px] p-12 text-center"
            style={{
              backgroundColor: 'var(--marketing-bg-light)',
              border: '1px solid var(--marketing-border)',
            }}
          >
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <MessageCircle className="w-8 h-8 text-white" />
            </div>
            <h2
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-4"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Still have questions?
            </h2>
            <p
              className="text-[18px] lg:text-[20px] mb-8 max-w-[600px] mx-auto"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Our support team is here to help. Get in touch and we&apos;ll respond within 24 hours.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/contact">
                <Button
                  size="lg"
                  style={{ borderRadius: 'var(--marketing-button-radius)' }}
                >
                  Contact Support
                  <Mail className="w-5 h-5 ml-2" />
                </Button>
              </Link>
              <Link href="/docs">
                <Button
                  size="lg"
                  variant="outline"
                  style={{ borderRadius: 'var(--marketing-button-radius)' }}
                >
                  View Documentation
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

