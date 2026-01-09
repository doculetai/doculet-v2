'use client'

/**
 * Mono Balance Toggle Component
 * 
 * Allows users to toggle inclusion of Mono-linked bank account balances
 * in combined verification. Shows total balance when included.
 */

// useState removed - not currently used
// Label component - using native label for now
import { Banknote, CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

export interface MonoBalanceToggleProps {
  studentId: string
  currentIncluded: boolean
  onToggle: (included: boolean) => void
  totalMonoBalance?: number
  currency?: string
  className?: string
}

// ============================================================================
// Component
// ============================================================================

export function MonoBalanceToggle({
  studentId: _studentId,
  currentIncluded,
  onToggle,
  totalMonoBalance = 0,
  currency = 'NGN',
  className,
}: MonoBalanceToggleProps) {
  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency,
    }).format(cents / 100)
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Banknote className="h-4 w-4 text-muted-foreground" />
            <label className="text-sm font-medium">Include Bank Account Balances</label>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Automatically include verified bank balances (higher trust tier)
          </p>
        </div>
        <button
          type="button"
          onClick={() => onToggle(!currentIncluded)}
          className={cn(
            'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
            currentIncluded ? 'bg-brand' : 'bg-muted',
            'focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2'
          )}
          role="switch"
          aria-checked={currentIncluded}
        >
          <span
            className={cn(
              'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
              currentIncluded ? 'translate-x-6' : 'translate-x-1'
            )}
          />
        </button>
      </div>

      {currentIncluded && totalMonoBalance > 0 && (
        <div className="rounded-md border bg-muted/50 p-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <div className="flex-1">
              <p className="text-sm font-medium">Bank Balance: {formatCurrency(totalMonoBalance)}</p>
              <p className="text-xs text-muted-foreground">
                Tier: Bank-Confirmed (Higher trust than documents)
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

