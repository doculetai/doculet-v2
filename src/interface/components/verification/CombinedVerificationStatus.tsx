'use client'

/**
 * Combined Verification Status Component
 * 
 * Displays the combined financial status of student and sponsors,
 * including documents and Mono balances, with optional IPEDS comparison.
 */

import { Card, CardHeader, CardContent } from '@/interface/components/ui'
import { MonoBalanceToggle } from './MonoBalanceToggle'
import { Banknote, FileText, Users, TrendingUp, AlertCircle, CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

export interface CombinedVerificationStatusProps {
  student: {
    documentsTotalCents: number
    monoTotalCents: number
    totalCents: number
    tier: 'document' | 'bank_confirmed' | 'mixed'
    monoIncluded: boolean
  }
  sponsors: Array<{
    sponsorId: string
    sponsorName: string
    documentsTotalCents: number
    monoTotalCents: number
    totalCents: number
    commitmentCents: number | null
    tier: 'document' | 'bank_confirmed' | 'mixed'
  }>
  combined: {
    totalVerifiedCents: number
    totalCommittedCents: number
  }
  ipedsComparison?: {
    requiredCOACents: number
    sufficiency: 'sufficient' | 'insufficient'
    gapCents: number
    coveragePercent: number
  }
  onToggleMono?: (included: boolean) => void
  className?: string
}

// ============================================================================
// Component
// ============================================================================

export function CombinedVerificationStatus({
  student,
  sponsors,
  combined,
  ipedsComparison,
  onToggleMono,
  className,
}: CombinedVerificationStatusProps) {
  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(cents / 100)
  }

  const getTierBadge = (tier: string) => {
    const badges = {
      document: { label: 'Document-Verified', color: 'bg-blue-100 text-blue-800' },
      bank_confirmed: { label: 'Bank-Confirmed', color: 'bg-green-100 text-green-800' },
      mixed: { label: 'Mixed', color: 'bg-purple-100 text-purple-800' },
    }
    const badge = badges[tier as keyof typeof badges] || badges.document
    return (
      <span className={cn('text-xs px-2 py-0.5 rounded-full', badge.color)}>{badge.label}</span>
    )
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Student Section */}
      <Card>
        <CardHeader
          title={
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Your Financial Status
            </div>
          }
        />
        <CardContent className="space-y-4">
          {onToggleMono && (
            <MonoBalanceToggle
              studentId="current"
              currentIncluded={student.monoIncluded}
              onToggle={onToggleMono}
              totalMonoBalance={student.monoTotalCents}
            />
          )}

          <div className="space-y-3">
            {/* Documents */}
            <div className="flex items-center justify-between p-3 rounded-md border">
              <div>
                <p className="text-sm font-medium">Documents</p>
                <p className="text-xs text-muted-foreground">Tier: Document-Verified</p>
              </div>
              <p className="text-lg font-semibold">{formatCurrency(student.documentsTotalCents)}</p>
            </div>

            {/* Mono Balance */}
            {student.monoIncluded && student.monoTotalCents > 0 && (
              <div className="flex items-center justify-between p-3 rounded-md border bg-green-50">
                <div>
                  <div className="flex items-center gap-2">
                    <Banknote className="h-4 w-4 text-green-600" />
                    <p className="text-sm font-medium">Bank Accounts (Mono)</p>
                  </div>
                  <p className="text-xs text-muted-foreground">Tier: Bank-Confirmed</p>
                </div>
                <p className="text-lg font-semibold text-green-700">
                  {formatCurrency(student.monoTotalCents)}
                </p>
              </div>
            )}

            {/* Total */}
            <div className="flex items-center justify-between p-4 rounded-md border-t-2 border-brand bg-brand/5">
              <div>
                <p className="text-sm font-medium">Your Total</p>
                <div className="mt-1">{getTierBadge(student.tier)}</div>
              </div>
              <p className="text-2xl font-bold">{formatCurrency(student.totalCents)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sponsors Section */}
      {sponsors.length > 0 && (
        <Card>
        <CardHeader
          title={
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Sponsor Financial Status
            </div>
          }
        />
          <CardContent className="space-y-4">
            {sponsors.map((sponsor) => (
              <div key={sponsor.sponsorId} className="p-4 rounded-md border space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{sponsor.sponsorName}</p>
                  {getTierBadge(sponsor.tier)}
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Documents:</span>
                    <span>{formatCurrency(sponsor.documentsTotalCents)}</span>
                  </div>
                  {sponsor.monoTotalCents > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Bank Accounts:</span>
                      <span>{formatCurrency(sponsor.monoTotalCents)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-medium pt-1 border-t">
                    <span>Sponsor Total:</span>
                    <span>{formatCurrency(sponsor.totalCents)}</span>
                  </div>
                  {sponsor.commitmentCents && (
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Commitment:</span>
                      <span>{formatCurrency(sponsor.commitmentCents)}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Combined Total */}
      <Card>
        <CardHeader
          title={
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Combined Total
            </div>
          }
        />
        <CardContent>
          <div className="text-center p-6 rounded-md bg-brand/10 border-2 border-brand">
            <p className="text-sm text-muted-foreground mb-2">Total Verified</p>
            <p className="text-3xl font-bold">{formatCurrency(combined.totalVerifiedCents)}</p>
            {combined.totalCommittedCents > 0 && (
              <p className="text-sm text-muted-foreground mt-2">
                Total Committed: {formatCurrency(combined.totalCommittedCents)}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* IPEDS Comparison */}
      {ipedsComparison && (
        <Card>
          <CardHeader
            title={
              <div className="flex items-center gap-2">
                {ipedsComparison.sufficiency === 'sufficient' ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-600" />
                )}
                University Requirement
              </div>
            }
          />
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Required COA:</span>
                <span className="font-medium">{formatCurrency(ipedsComparison.requiredCOACents)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">You Have:</span>
                <span className="font-medium">{formatCurrency(combined.totalVerifiedCents)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t">
                <span className="font-medium">
                  {ipedsComparison.sufficiency === 'sufficient' ? 'Status:' : 'Gap:'}
                </span>
                <span
                  className={cn(
                    'font-bold',
                    ipedsComparison.sufficiency === 'sufficient'
                      ? 'text-green-600'
                      : 'text-red-600'
                  )}
                >
                  {ipedsComparison.sufficiency === 'sufficient' ? (
                    '✅ Sufficient'
                  ) : (
                    formatCurrency(ipedsComparison.gapCents)
                  )}
                </span>
              </div>
              <div className="pt-2 border-t">
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className={cn(
                      'h-2 rounded-full transition-all',
                      ipedsComparison.sufficiency === 'sufficient'
                        ? 'bg-green-600'
                        : 'bg-red-600'
                    )}
                    style={{ width: `${Math.min(100, ipedsComparison.coveragePercent)}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {ipedsComparison.coveragePercent.toFixed(1)}% coverage
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

