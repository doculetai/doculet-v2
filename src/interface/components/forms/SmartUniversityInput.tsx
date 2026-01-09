'use client'

/**
 * Smart University Input Component
 * 
 * Auto-suggests universities from IPEDS as user types or pastes URLs.
 * Features:
 * - Auto-suggest on focus (show recent/popular)
 * - Auto-suggest on type (2+ chars, search IPEDS)
 * - Auto-suggest on paste (detect IPEDS URLs, extract data)
 * - Auto-fill: When university selected → auto-fill IPEDS requirements
 */

import { useState, useCallback, useRef, useEffect } from 'react'
import { Input } from '@/interface/components/ui'
import { Search, Loader2, MapPin, GraduationCap } from 'lucide-react'
import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

export interface UniversitySuggestion {
  value: string // UNITID
  label: string
  confidence: number
  source: 'ipeds' | 'recent' | 'popular'
  metadata?: {
    tuition?: number
    sector?: string
    level?: string
    city?: string
    state?: string
  }
}

export interface SmartUniversityInputProps {
  value: string
  onChange: (value: string) => void
  onUniversitySelect?: (suggestion: UniversitySuggestion) => void
  autoSuggest?: boolean
  placeholder?: string
  className?: string
  disabled?: boolean
}

// ============================================================================
// Component
// ============================================================================

export function SmartUniversityInput({
  value,
  onChange,
  onUniversitySelect,
  autoSuggest = true,
  placeholder = 'Search for a university...',
  className,
  disabled,
}: SmartUniversityInputProps) {
  const [suggestions, setSuggestions] = useState<UniversitySuggestion[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const suggestionsRef = useRef<HTMLDivElement>(null)
  const debounceRef = useRef<NodeJS.Timeout>()

  // Auto-suggest on focus
  const handleFocus = useCallback(async () => {
    if (autoSuggest && !value) {
      // Show recent/popular on focus (empty query)
      try {
        const response = await fetch('/api/v2/auto-suggest?endpoint=universities&q=&limit=5')
        const data = await response.json()
        if (data.success) {
          setSuggestions(data.data.suggestions || [])
          setShowSuggestions(true)
        }
      } catch (error) {
        console.error('[SmartUniversityInput] Error fetching recent:', error)
      }
    }
  }, [autoSuggest, value])

  // Auto-suggest on type
  const handleChange = useCallback(
    async (newValue: string) => {
      onChange(newValue)

      if (!autoSuggest) return

      // Clear previous debounce
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }

      if (newValue.length < 2) {
        setSuggestions([])
        setShowSuggestions(false)
        return
      }

      // Debounce search
      debounceRef.current = setTimeout(async () => {
        setIsLoading(true)
        try {
          const response = await fetch(
            `/api/v2/auto-suggest?endpoint=universities&q=${encodeURIComponent(newValue)}&limit=10`
          )
          const data = await response.json()
          if (data.success) {
            setSuggestions(data.data.suggestions || [])
            setShowSuggestions(true)
          }
        } catch (error) {
          console.error('[SmartUniversityInput] Error searching:', error)
        } finally {
          setIsLoading(false)
        }
      }, 300) // 300ms debounce
    },
    [onChange, autoSuggest]
  )

  // Auto-suggest on paste
  const handlePaste = useCallback(
    async (e: React.ClipboardEvent) => {
      const pasted = e.clipboardData.getData('text')

      if (pasted.startsWith('http')) {
        // Detect IPEDS URL
        try {
          const response = await fetch('/api/v2/auto-suggest/url', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: pasted }),
          })

          const data = await response.json()
          if (data.success && data.data.extracted) {
            const extracted = data.data.extracted

            if (extracted.type === 'university' && extracted.data?.name) {
              // Auto-fill university
              onChange(extracted.data.name)
              if (extracted.suggestions?.ipedsId && onUniversitySelect) {
                onUniversitySelect({
                  value: extracted.suggestions.ipedsId,
                  label: extracted.data.name,
                  confidence: 1.0,
                  source: 'ipeds',
                  metadata: {
                    city: extracted.data.city,
                    state: extracted.data.state,
                  },
                })
              }

              // Auto-suggest amount if IPEDS data available
              if (extracted.suggestions?.autoFillAmount && extracted.suggestions.ipedsId) {
                // Trigger amount auto-fill (handled by parent component)
                // This could emit an event or call a callback
              }
            }
          }
        } catch (error) {
          console.error('[SmartUniversityInput] Error detecting URL:', error)
        }
      }
    },
    [onChange, onUniversitySelect]
  )

  // Handle suggestion selection
  const handleSelectSuggestion = useCallback(
    (suggestion: UniversitySuggestion) => {
      onChange(suggestion.label)
      setShowSuggestions(false)
      setSelectedIndex(-1)
      if (onUniversitySelect) {
        onUniversitySelect(suggestion)
      }
    },
    [onChange, onUniversitySelect]
  )

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!showSuggestions || suggestions.length === 0) return

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault()
          setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : prev))
          break
        case 'ArrowUp':
          e.preventDefault()
          setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1))
          break
        case 'Enter':
          e.preventDefault()
          if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
            const suggestion = suggestions[selectedIndex]
            if (suggestion) {
              handleSelectSuggestion(suggestion)
            }
          }
          break
        case 'Escape':
          setShowSuggestions(false)
          break
      }
    },
    [showSuggestions, suggestions, selectedIndex, handleSelectSuggestion]
  )

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className={cn('relative', className)}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={handleFocus}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className="pl-9"
        />
        {isLoading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <div
          ref={suggestionsRef}
          className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-md"
        >
          <div className="max-h-60 overflow-auto p-1">
            {suggestions.map((suggestion, index) => (
              <div
                key={suggestion.value}
                onClick={() => handleSelectSuggestion(suggestion)}
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm transition-colors',
                  index === selectedIndex
                    ? 'bg-accent text-accent-foreground'
                    : 'hover:bg-accent hover:text-accent-foreground'
                )}
              >
                <GraduationCap className="h-4 w-4 text-muted-foreground" />
                <div className="flex-1">
                  <div className="font-medium">{suggestion.label}</div>
                  {suggestion.metadata && (
                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                      {suggestion.metadata.city && suggestion.metadata.state && (
                        <>
                          <MapPin className="h-3 w-3" />
                          {suggestion.metadata.city}, {suggestion.metadata.state}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

