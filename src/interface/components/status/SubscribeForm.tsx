'use client'

/**
 * SubscribeForm Component
 *
 * Email subscription form for status updates.
 * Includes validation, loading states, and success/error feedback.
 */

import { useState } from 'react'
import { Mail, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SubscribeFormProps {
  className?: string
}

type FormState = 'idle' | 'loading' | 'success' | 'error'

export function SubscribeForm({ className }: SubscribeFormProps) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<FormState>('idle')
  const [message, setMessage] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Basic validation
    if (!email) {
      setState('error')
      setMessage('Please enter your email address')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setState('error')
      setMessage('Please enter a valid email address')
      return
    }

    setState('loading')

    try {
      const response = await fetch('/api/v2/status/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      })

      const data = await response.json()

      if (!response.ok) {
        setState('error')
        setMessage(data.error || 'Failed to subscribe. Please try again.')
        return
      }

      setState('success')
      setMessage(data.message || 'Successfully subscribed to status updates!')
      setEmail('')
    } catch {
      setState('error')
      setMessage('Failed to subscribe. Please try again.')
    }
  }

  return (
    <div className={cn('w-full max-w-md', className)}>
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Mail
            className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5"
            style={{ color: 'var(--marketing-text-muted)' }}
          />
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (state === 'error') setState('idle')
            }}
            placeholder="Enter your email"
            disabled={state === 'loading' || state === 'success'}
            className={cn(
              'w-full h-12 pl-10 pr-4 rounded-lg border text-[15px]',
              'focus:outline-none focus:ring-2 transition-all',
              'disabled:opacity-60 disabled:cursor-not-allowed',
              state === 'error' && 'border-red-500 focus:ring-red-500/20'
            )}
            style={{
              borderColor: state === 'error' ? undefined : 'var(--marketing-border)',
              color: 'var(--marketing-text-primary)',
              backgroundColor: 'white',
            }}
            onFocus={(e) => {
              if (state !== 'error') {
                e.currentTarget.style.borderColor = 'var(--brand-primary)'
                e.currentTarget.style.boxShadow = '0 0 0 3px var(--brand-primary-subtle)'
              }
            }}
            onBlur={(e) => {
              if (state !== 'error') {
                e.currentTarget.style.borderColor = 'var(--marketing-border)'
                e.currentTarget.style.boxShadow = 'none'
              }
            }}
          />
        </div>

        <button
          type="submit"
          disabled={state === 'loading' || state === 'success'}
          className={cn(
            'h-12 px-6 rounded-lg font-medium text-[15px] transition-all',
            'hover:-translate-y-0.5 hover:shadow-lg',
            'disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none',
            state === 'success' && 'bg-emerald-500 hover:bg-emerald-500'
          )}
          style={{
            backgroundColor: state === 'success' ? undefined : 'var(--brand-primary)',
            color: 'white',
          }}
          onMouseEnter={(e) => {
            if (state !== 'loading' && state !== 'success') {
              e.currentTarget.style.backgroundColor = 'var(--brand-primary-hover)'
            }
          }}
          onMouseLeave={(e) => {
            if (state !== 'loading' && state !== 'success') {
              e.currentTarget.style.backgroundColor = 'var(--brand-primary)'
            }
          }}
        >
          {state === 'loading' && (
            <span className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Subscribing...
            </span>
          )}
          {state === 'success' && (
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Subscribed
            </span>
          )}
          {(state === 'idle' || state === 'error') && 'Subscribe'}
        </button>
      </form>

      {/* Status message */}
      {message && (state === 'success' || state === 'error') && (
        <div
          className={cn(
            'flex items-center gap-2 mt-3 text-sm',
            state === 'success' && 'text-emerald-600',
            state === 'error' && 'text-red-600'
          )}
        >
          {state === 'success' && <CheckCircle2 className="w-4 h-4 flex-shrink-0" />}
          {state === 'error' && <AlertCircle className="w-4 h-4 flex-shrink-0" />}
          <span>{message}</span>
        </div>
      )}
    </div>
  )
}

export default SubscribeForm
