'use client'

/**
 * Combined Verification Dashboard Page
 * 
 * Shows combined financial status of student and sponsors,
 * including documents and Mono balances, with optional IPEDS comparison.
 */

import { useState, useEffect } from 'react'
import { CombinedVerificationStatus } from '@/interface/components/verification/CombinedVerificationStatus'
import { Button } from '@/interface/components/ui'
import { Download, RefreshCw } from 'lucide-react'

// ============================================================================
// Page Component
// ============================================================================

export default function CombinedVerificationPage() {
  const [includeMono, setIncludeMono] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [verificationData, setVerificationData] = useState<any>(null)

  // Fetch combined verification data
  const fetchVerification = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(
        `/api/v2/verifications/combined?includeMono=${includeMono}&compareWithIPEDS=true`
      )
      const data = await response.json()
      if (data.success) {
        setVerificationData(data.data)
      }
    } catch (error) {
      console.error('[CombinedVerificationPage] Error fetching:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Generate certificate
  const handleGenerateCertificate = async () => {
    try {
      const response = await fetch('/api/v2/verifications/combined/certificate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          includeMono,
          verificationMode: 'quality_based',
        }),
      })
      const data = await response.json()
      if (data.success) {
        // Download certificate
        const blob = new Blob([data.data.formatted.text], { type: 'text/plain' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `combined-verification-${data.data.certificate.certificateId}.txt`
        a.click()
        URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error('[CombinedVerificationPage] Error generating certificate:', error)
    }
  }

  // Load data on mount
  useEffect(() => {
    fetchVerification()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [includeMono])

  if (isLoading && !verificationData) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    )
  }

  if (!verificationData) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <p className="text-muted-foreground">No verification data available</p>
          <Button onClick={fetchVerification} className="mt-4">
            Load Verification Status
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Combined Financial Verification</h1>
          <p className="text-muted-foreground mt-1">
            View your combined financial status with sponsors and bank accounts
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchVerification} disabled={isLoading}>
            <RefreshCw className={isLoading ? 'animate-spin' : ''} />
            Refresh
          </Button>
          {verificationData.canGenerateCertificate && (
            <Button onClick={handleGenerateCertificate}>
              <Download />
              Generate Certificate
            </Button>
          )}
        </div>
      </div>

      <CombinedVerificationStatus
        student={{
          documentsTotalCents: verificationData.student.documentsTotalCents,
          monoTotalCents: verificationData.student.monoTotalCents,
          totalCents: verificationData.student.totalCents,
          tier: verificationData.student.tier,
          monoIncluded: includeMono,
        }}
        sponsors={verificationData.sponsors}
        combined={verificationData.combined}
        ipedsComparison={verificationData.ipedsComparison}
        onToggleMono={(included) => {
          setIncludeMono(included)
          fetchVerification()
        }}
      />
    </div>
  )
}

