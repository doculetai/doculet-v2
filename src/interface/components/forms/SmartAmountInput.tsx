'use client'

/**
 * Smart Amount Input Component
 * 
 * Auto-prefills amounts from IPEDS when university selected.
 * Features:
 * - Auto-prefill from IPEDS when university context exists
 * - Auto-suggest based on previous entries
 * - Show breakdown (tuition + fees + room/board)
 */

import { useState, useEffect } from 'react'
import { Input } from '@/interface/components/ui'
import { DollarSign, Info } from 'lucide-react'
import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

export interface SmartAmountInputProps {
  value: string
  onChange: (value: string) => void
  universityIpedsId?: string
  placeholder?: string
  className?: string
  disabled?: boolean
  showBreakdown?: boolean
}

// ============================================================================
// Component
// ============================================================================

export function SmartAmountInput({
  value,
  onChange,
  universityIpedsId,
  placeholder = 'Enter amount...',
  className,
  disabled,
  showBreakdown = false,
}: SmartAmountInputProps) {
  const [suggestedAmount, setSuggestedAmount] = useState<number | null>(null)
  const [breakdown, setBreakdown] = useState<{
    tuition: number
    fees: number
    roomBoard: number
    total: number
  } | null>(null)
  const [_isLoading, setIsLoading] = useState(false)

  // Fetch IPEDS amount when university is selected
  useEffect(() => {
    if (universityIpedsId && !value) {
      setIsLoading(true)
      fetch(`/api/v2/auto-suggest?endpoint=amount&ipedsId=${encodeURIComponent(universityIpedsId)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.data.suggestion) {
            const suggestion = data.data.suggestion
            setSuggestedAmount(suggestion.suggestedAmount)
            setBreakdown(suggestion.breakdown || null)

            // Auto-fill if no value exists
            if (!value && suggestion.suggestedAmount > 0) {
              onChange((suggestion.suggestedAmount / 100).toFixed(2))
            }
          }
        })
        .catch((error) => {
          console.error('[SmartAmountInput] Error fetching amount:', error)
        })
        .finally(() => {
          setIsLoading(false)
        })
    } else {
      setSuggestedAmount(null)
      setBreakdown(null)
    }
  }, [universityIpedsId, value, onChange])

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(cents / 100)
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div className="relative">
        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="number"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className="pl-9"
        />
      </div>

      {suggestedAmount && suggestedAmount > 0 && (
        <div className="rounded-md border bg-muted/50 p-3 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Info className="h-4 w-4" />
            <span>Suggested from IPEDS: {formatCurrency(suggestedAmount)}</span>
          </div>

          {showBreakdown && breakdown && (
            <div className="mt-2 space-y-1 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>Tuition:</span>
                <span>{formatCurrency(breakdown.tuition)}</span>
              </div>
              <div className="flex justify-between">
                <span>Fees:</span>
                <span>{formatCurrency(breakdown.fees)}</span>
              </div>
              <div className="flex justify-between">
                <span>Room & Board:</span>
                <span>{formatCurrency(breakdown.roomBoard)}</span>
              </div>
              <div className="flex justify-between font-medium text-foreground">
                <span>Total COA:</span>
                <span>{formatCurrency(breakdown.total)}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

