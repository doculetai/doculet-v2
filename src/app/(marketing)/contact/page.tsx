'use client'

/**
 * Contact Page
 *
 * Brex-style contact page with clean form layout.
 */

import { useState } from 'react'
// Metadata type not used in this client component
// MarketingLayout is provided by layout.tsx
import { Button, Input } from '@/interface/components/ui'
import { JsonLd } from '@/interface/components/seo'
import {
  generateOrganizationSchema,
  generateBreadcrumbSchema,
} from '@/lib/seo/schemas'
import { Mail, Phone, MapPin, Clock } from 'lucide-react'

type UserRole = 'student' | 'sponsor' | 'university' | 'other'

interface FormData {
  role: UserRole
  name: string
  email: string
  phone: string
  organization?: string
  studentId?: string
  universityName?: string
  message: string
}

const roleOptions: { value: UserRole; label: string; description: string }[] = [
  { value: 'student', label: 'Student', description: "I'm a student looking to verify documents" },
  { value: 'sponsor', label: 'Sponsor', description: 'I want to sponsor students' },
  { value: 'university', label: 'University', description: 'I represent an educational institution' },
  { value: 'other', label: 'Other', description: 'General inquiry or partnership' },
]

export default function ContactPage() {
  const [formData, setFormData] = useState<FormData>({
    role: 'student',
    name: '',
    email: '',
    phone: '',
    message: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    // Simulate form submission
    await new Promise((resolve) => setTimeout(resolve, 1500))

    setIsSubmitting(false)
    setIsSubmitted(true)
  }

  const updateField = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  return (
    <>
      <JsonLd
        data={[
          generateOrganizationSchema({ includeContactPoint: true, includeAddress: true }),
          generateBreadcrumbSchema([
            { name: 'Home', url: '/' },
            { name: 'Contact' },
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
              CONTACT
            </p>
            <h1
              className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-6"
              style={{
                color: 'var(--marketing-text-primary)',
                letterSpacing: '-1.44px',
              }}
            >
              Get in touch
            </h1>
            <p
              className="text-[18px] lg:text-[20px] leading-[1.5] max-w-[600px] mx-auto"
              style={{
                color: 'var(--marketing-text-muted)',
                letterSpacing: '-0.4px',
              }}
            >
              Have a question or need assistance? We&apos;re here to help. Fill out the form below and we&apos;ll get back to you within 24 hours.
            </p>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-[72px] lg:py-[96px]" style={{ backgroundColor: 'var(--marketing-bg-light)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 max-w-[1000px] mx-auto">
            {/* Contact Info */}
            <div>
              <h2
                className="text-[36px] md:text-[44px] lg:text-[48px] font-semibold leading-[1.1] mb-8"
                style={{
                  color: 'var(--marketing-text-primary)',
                  letterSpacing: '-1.44px',
                }}
              >
                Contact information
              </h2>
              <p
                className="text-[18px] lg:text-[20px] leading-[1.5] mb-8"
                style={{
                  color: 'var(--marketing-text-muted)',
                  letterSpacing: '-0.4px',
                }}
              >
                Reach out to us through any of these channels. We typically respond within 24 hours.
              </p>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    <Mail className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3
                      className="font-semibold mb-1"
                      style={{ color: 'var(--marketing-text-primary)' }}
                    >
                      Email
                    </h3>
                    <a
                      href="mailto:hello@doculet.dev"
                      className="text-[15px] transition-colors"
                      style={{ color: 'var(--marketing-text-muted)' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = 'var(--brand-primary)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = 'var(--marketing-text-muted)'
                      }}
                    >
                      hello@doculet.dev
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    <Phone className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3
                      className="font-semibold mb-1"
                      style={{ color: 'var(--marketing-text-primary)' }}
                    >
                      Phone
                    </h3>
                    <a
                      href="tel:+234800DOCULET"
                      className="text-[15px] transition-colors"
                      style={{ color: 'var(--marketing-text-muted)' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = 'var(--brand-primary)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = 'var(--marketing-text-muted)'
                      }}
                    >
                      +234 800 DOCULET
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    <MapPin className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3
                      className="font-semibold mb-1"
                      style={{ color: 'var(--marketing-text-primary)' }}
                    >
                      Office
                    </h3>
                    <p className="text-[15px]" style={{ color: 'var(--marketing-text-muted)' }}>
                      Lagos, Nigeria
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    <Clock className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3
                      className="font-semibold mb-1"
                      style={{ color: 'var(--marketing-text-primary)' }}
                    >
                      Response Time
                    </h3>
                    <p className="text-[15px]" style={{ color: 'var(--marketing-text-muted)' }}>
                      Within 24 hours
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <div>
              {isSubmitted ? (
                <div
                  className="bg-white rounded-[12px] border p-12 text-center"
                  style={{ borderColor: 'var(--marketing-border)' }}
                >
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6"
                    style={{ backgroundColor: 'var(--status-success-bg)' }}
                  >
                    <svg className="w-8 h-8" style={{ color: 'var(--status-success)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h2
                    className="text-2xl font-semibold mb-4"
                    style={{ color: 'var(--marketing-text-primary)' }}
                  >
                    Message Sent!
                  </h2>
                  <p
                    className="mb-8"
                    style={{ color: 'var(--marketing-text-muted)' }}
                  >
                    Thank you for reaching out. Our team will review your message and get back to you within 24 hours.
                  </p>
                  <Button
                    onClick={() => setIsSubmitted(false)}
                    style={{ borderRadius: 'var(--marketing-button-radius)' }}
                  >
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="bg-white rounded-[12px] border p-8 lg:p-10"
                  style={{ borderColor: 'var(--marketing-border)' }}
                >
                  {/* Role Selection */}
                  <div className="mb-8">
                    <label
                      className="block text-sm font-medium mb-4"
                      style={{ color: 'var(--marketing-text-primary)' }}
                    >
                      I am a...
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {roleOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => updateField('role', option.value)}
                          className={`p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                            formData.role === option.value
                              ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-subtle)]'
                              : 'border-[var(--marketing-border)] hover:border-[var(--marketing-border-hover)] bg-white'
                          }`}
                        >
                          <div
                            className={`font-medium ${
                              formData.role === option.value
                                ? 'text-[var(--brand-primary)]'
                                : 'text-[var(--marketing-text-primary)]'
                            }`}
                          >
                            {option.label}
                          </div>
                          <div className="text-xs mt-1" style={{ color: 'var(--marketing-text-muted)' }}>
                            {option.description}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Common Fields */}
                  <div className="space-y-5">
                    <div>
                      <label
                        htmlFor="name"
                        className="block text-sm font-medium mb-2"
                        style={{ color: 'var(--marketing-text-primary)' }}
                      >
                        Full Name *
                      </label>
                      <Input
                        id="name"
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => updateField('name', e.target.value)}
                        placeholder="Enter your full name"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="email"
                        className="block text-sm font-medium mb-2"
                        style={{ color: 'var(--marketing-text-primary)' }}
                      >
                        Email Address *
                      </label>
                      <Input
                        id="email"
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => updateField('email', e.target.value)}
                        placeholder="you@example.com"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="phone"
                        className="block text-sm font-medium mb-2"
                        style={{ color: 'var(--marketing-text-primary)' }}
                      >
                        Phone Number
                      </label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => updateField('phone', e.target.value)}
                        placeholder="+234 XXX XXX XXXX"
                      />
                    </div>

                    {/* Role-specific Fields */}
                    {formData.role === 'student' && (
                      <div>
                        <label
                          htmlFor="studentId"
                          className="block text-sm font-medium mb-2"
                          style={{ color: 'var(--marketing-text-primary)' }}
                        >
                          Student ID (if applicable)
                        </label>
                        <Input
                          id="studentId"
                          type="text"
                          value={formData.studentId || ''}
                          onChange={(e) => updateField('studentId', e.target.value)}
                          placeholder="Enter your student ID"
                        />
                      </div>
                    )}

                    {formData.role === 'sponsor' && (
                      <div>
                        <label
                          htmlFor="organization"
                          className="block text-sm font-medium mb-2"
                          style={{ color: 'var(--marketing-text-primary)' }}
                        >
                          Organization / Company
                        </label>
                        <Input
                          id="organization"
                          type="text"
                          value={formData.organization || ''}
                          onChange={(e) => updateField('organization', e.target.value)}
                          placeholder="Your company or organization name"
                        />
                      </div>
                    )}

                    {formData.role === 'university' && (
                      <div>
                        <label
                          htmlFor="universityName"
                          className="block text-sm font-medium mb-2"
                          style={{ color: 'var(--marketing-text-primary)' }}
                        >
                          University Name *
                        </label>
                        <Input
                          id="universityName"
                          type="text"
                          required
                          value={formData.universityName || ''}
                          onChange={(e) => updateField('universityName', e.target.value)}
                          placeholder="Enter university name"
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="message"
                        className="block text-sm font-medium mb-2"
                        style={{ color: 'var(--marketing-text-primary)' }}
                      >
                        Message *
                      </label>
                      <textarea
                        id="message"
                        required
                        rows={5}
                        value={formData.message}
                        onChange={(e) => updateField('message', e.target.value)}
                        placeholder="How can we help you?"
                        className="w-full px-4 py-3 rounded-lg border transition-colors resize-none focus:outline-none focus:ring-2"
                        style={{
                          backgroundColor: 'white',
                          borderColor: 'var(--marketing-border)',
                          color: 'var(--marketing-text-primary)',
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

                  {/* Submit Button */}
                  <div className="mt-8">
                    <Button
                      type="submit"
                      size="lg"
                      fullWidth
                      loading={isSubmitting}
                      loadingText="Sending..."
                      style={{ borderRadius: 'var(--marketing-button-radius)' }}
                    >
                      Send Message
                    </Button>
                  </div>

                  {/* Privacy note */}
                  <p className="mt-4 text-xs text-center" style={{ color: 'var(--marketing-text-muted)' }}>
                    By submitting this form, you agree to our{' '}
                    <a
                      href="/privacy"
                      className="transition-colors"
                      style={{ color: 'var(--brand-primary)' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.textDecoration = 'underline'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.textDecoration = 'none'
                      }}
                    >
                      Privacy Policy
                    </a>
                    {' '}and{' '}
                    <a
                      href="/terms"
                      className="transition-colors"
                      style={{ color: 'var(--brand-primary)' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.textDecoration = 'underline'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.textDecoration = 'none'
                      }}
                    >
                      Terms of Service
                    </a>.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
