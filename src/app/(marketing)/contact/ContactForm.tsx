'use client'

/**
 * Contact Form Component
 *
 * Dynamic role-based contact form with client-side interactivity.
 * Different fields for students, sponsors, and universities.
 */

import { useState } from 'react'
import { Button, Input } from '@/interface/components/ui'

// ============================================================================
// TYPES
// ============================================================================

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

// ============================================================================
// CONSTANTS
// ============================================================================

const roleOptions: { value: UserRole; label: string; description: string }[] = [
  { value: 'student', label: 'Student', description: "I'm a student looking to verify documents" },
  { value: 'sponsor', label: 'Sponsor', description: 'I want to sponsor students' },
  { value: 'university', label: 'University', description: 'I represent an educational institution' },
  { value: 'other', label: 'Other', description: 'General inquiry or partnership' },
]

// ============================================================================
// COMPONENT
// ============================================================================

export function ContactForm() {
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

  if (isSubmitted) {
    return (
      <section className="py-20 bg-surface-cream">
        <div className="mx-auto max-w-2xl px-6 lg:px-8">
          <div className="bg-surface rounded-2xl border border-border-light p-12 text-center">
            <div className="inline-flex items-center justify-center h-16 w-16 bg-success/10 text-success rounded-full mb-6">
              <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-fg mb-4">Message Sent!</h2>
            <p className="text-fg-muted mb-8">
              Thank you for reaching out. Our team will review your message and get back to you within 24 hours.
            </p>
            <Button onClick={() => setIsSubmitted(false)}>
              Send Another Message
            </Button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="py-20 bg-surface-cream">
      <div className="mx-auto max-w-2xl px-6 lg:px-8">
        <form onSubmit={handleSubmit} className="bg-surface rounded-2xl border border-border-light p-8 lg:p-10">
          {/* Role Selection */}
          <div className="mb-8">
            <label className="block text-sm font-medium text-fg mb-4">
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
                      ? 'border-brand bg-brand-primary-subtle'
                      : 'border-border-light hover:border-border-medium bg-surface-cream'
                  }`}
                >
                  <div className={`font-medium ${formData.role === option.value ? 'text-brand' : 'text-fg'}`}>
                    {option.label}
                  </div>
                  <div className="text-xs text-fg-muted mt-1">{option.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Common Fields */}
          <div className="space-y-5">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-fg mb-2">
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
              <label htmlFor="email" className="block text-sm font-medium text-fg mb-2">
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
              <label htmlFor="phone" className="block text-sm font-medium text-fg mb-2">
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
                <label htmlFor="studentId" className="block text-sm font-medium text-fg mb-2">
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
                <label htmlFor="organization" className="block text-sm font-medium text-fg mb-2">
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
                <label htmlFor="universityName" className="block text-sm font-medium text-fg mb-2">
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
              <label htmlFor="message" className="block text-sm font-medium text-fg mb-2">
                Message *
              </label>
              <textarea
                id="message"
                required
                rows={5}
                value={formData.message}
                onChange={(e) => updateField('message', e.target.value)}
                placeholder="How can we help you?"
                className="w-full px-4 py-3 bg-surface-cream border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-colors resize-none"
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
            >
              Send Message
            </Button>
          </div>

          {/* Privacy note */}
          <p className="mt-4 text-xs text-fg-muted text-center">
            By submitting this form, you agree to our{' '}
            <a href="/privacy" className="text-brand hover:underline">Privacy Policy</a>
            {' '}and{' '}
            <a href="/terms" className="text-brand hover:underline">Terms of Service</a>.
          </p>
        </form>
      </div>
    </section>
  )
}
