'use client'

/**
 * URL Input Field Component
 * 
 * Allows users to paste URLs (Zoom, NCES IPEDS) and automatically
 * extracts metadata to prepopulate university/program information.
 */

import { useState, useCallback } from 'react'
import { Input } from '@/interface/components/ui'
import { Link2, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

export interface ParsedUrlData {
  type: 'zoom' | 'ipeds_data' | 'ipeds_cip'
  meetingId?: string
  sessionId?: string
  reportTypeId?: string
  year?: number
  cipCode?: string
}

export interface UrlInputFieldProps {
  value: string
  onChange: (value: string) => void
  onParse?: (parsed: ParsedUrlData) => void
  placeholder?: string
  className?: string
  disabled?: boolean
}

// ============================================================================
// Component
// ============================================================================

export function UrlInputField({
  value,
  onChange,
  onParse,
  placeholder = 'Paste URL (Zoom meeting, NCES IPEDS data, etc.)',
  className,
  disabled,
}: UrlInputFieldProps) {
  const [isParsing, setIsParsing] = useState(false)
  const [parseStatus, setParseStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [parseMessage, setParseMessage] = useState<string>('')

  const handlePaste = useCallback(async (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pastedText = (e.clipboardData as any).getText?.() || ''
    
    // Check if it looks like a URL
    if (pastedText.match(/^https?:\/\//i) || pastedText.match(/^(zoom\.us|nces\.ed\.gov)/i)) {
      setIsParsing(true)
      setParseStatus('idle')
      setParseMessage('')

      try {
        // Call the URL parser API
        const response = await fetch('/api/v2/url-parser', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: pastedText, enrich: true }),
        })

        const data = await response.json()

        if (data.success && data.parsed) {
          setParseStatus('success')
          
          // Extract relevant data based on type
          const parsed: ParsedUrlData = {
            type: data.parsed.type,
            meetingId: data.parsed.meetingId,
            sessionId: data.parsed.sessionId,
            reportTypeId: data.parsed.reportTypeId,
            year: data.parsed.year,
            cipCode: data.parsed.cipCode,
          }

          // Set appropriate message
          if (data.parsed.type === 'zoom') {
            setParseMessage('Zoom meeting link detected')
          } else if (data.parsed.type === 'ipeds_data') {
            setParseMessage('NCES IPEDS data link detected - university data available')
          } else if (data.parsed.type === 'ipeds_cip') {
            setParseMessage('NCES IPEDS CIP code link detected')
          }

          // Call callback with parsed data
          if (onParse) {
            onParse(parsed)
          }

          // If enriched data is available, show success
          if (data.enriched) {
            setParseMessage(prev => prev + ' - Data loaded')
          }
        } else {
          setParseStatus('error')
          setParseMessage(data.error?.message || 'Could not parse URL')
        }
      } catch (error) {
        setParseStatus('error')
        setParseMessage('Failed to parse URL')
        console.error('URL parsing error:', error)
      } finally {
        setIsParsing(false)
      }
    }
  }, [onParse])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value)
    // Reset parse status when user types
    if (parseStatus !== 'idle') {
      setParseStatus('idle')
      setParseMessage('')
    }
  }, [onChange, parseStatus])

  return (
    <div className={cn('space-y-2', className)}>
      <div className="relative">
        <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted" />
        <Input
          type="url"
          value={value}
          onChange={handleChange}
          onPaste={handlePaste}
          placeholder={placeholder}
          disabled={disabled || isParsing}
          className={cn(
            'pl-10',
            parseStatus === 'success' && 'border-status-success',
            parseStatus === 'error' && 'border-status-error'
          )}
        />
        {isParsing && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <Loader2 className="w-4 h-4 text-fg-muted animate-spin" />
          </div>
        )}
        {!isParsing && parseStatus === 'success' && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <CheckCircle2 className="w-4 h-4 text-status-success" />
          </div>
        )}
        {!isParsing && parseStatus === 'error' && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <AlertCircle className="w-4 h-4 text-status-error" />
          </div>
        )}
      </div>
      
      {parseMessage && (
        <div className={cn(
          'flex items-center gap-2 text-body-xs px-2',
          parseStatus === 'success' && 'text-status-success',
          parseStatus === 'error' && 'text-status-error'
        )}>
          {parseStatus === 'success' ? (
            <CheckCircle2 className="w-3 h-3" />
          ) : (
            <AlertCircle className="w-3 h-3" />
          )}
          <span>{parseMessage}</span>
        </div>
      )}

      <p className="text-body-xs text-fg-muted px-1">
        Paste a Zoom meeting link or NCES IPEDS data center URL to automatically extract university information
      </p>
    </div>
  )
}

