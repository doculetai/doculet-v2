'use client'

/**
 * Identity Verification Page
 *
 * Allows students to verify their identity using:
 * - BVN (Bank Verification Number)
 * - NIN (National Identification Number)
 * - Liveness check
 * - Face matching
 */

import { useState } from 'react'
import { Card, CardHeader, CardContent } from '@/interface/components/ui'
import { Button } from '@/interface/components/ui'
import {
  useVerifyBVN,
  useVerifyNIN,
  useCheckLiveness,
  useMatchFace,
} from '@/lib/react-query/hooks/identity'
import { IdCard, Camera, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

type VerificationMethod = 'bvn' | 'nin' | 'liveness' | 'face-match'

export default function IdentityVerificationPage() {
  const [selectedMethod, setSelectedMethod] = useState<VerificationMethod | null>(null)
  const [bvn, setBvn] = useState('')
  const [nin, setNin] = useState('')
  const [name, setName] = useState('')
  const [selfieFile, setSelfieFile] = useState<File | null>(null)
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null)

  const verifyBVN = useVerifyBVN()
  const verifyNIN = useVerifyNIN()
  const checkLiveness = useCheckLiveness()
  const matchFace = useMatchFace()

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelfieFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setSelfiePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const convertFileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = () => {
        const base64 = reader.result as string
        // Remove data URL prefix
        const base64Data = base64.split(',')[1]
        if (!base64Data) {
          reject(new Error('Failed to convert file to base64'))
          return
        }
        resolve(base64Data)
      }
      reader.onerror = (error) => reject(error)
    })
  }

  const handleBVNVerification = async () => {
    if (!bvn || !name) return

    try {
      await verifyBVN.mutateAsync({
        bvn,
        providedName: name,
      })
      alert('BVN verification initiated successfully!')
      setSelectedMethod(null)
      setBvn('')
      setName('')
    } catch (error) {
      alert(error instanceof Error ? error.message : 'BVN verification failed')
    }
  }

  const handleNINVerification = async () => {
    if (!nin || !name) return

    try {
      await verifyNIN.mutateAsync({
        nin,
        providedName: name,
      })
      alert('NIN verification initiated successfully!')
      setSelectedMethod(null)
      setNin('')
      setName('')
    } catch (error) {
      alert(error instanceof Error ? error.message : 'NIN verification failed')
    }
  }

  const handleLivenessCheck = async () => {
    if (!selfieFile) return

    try {
      const base64 = await convertFileToBase64(selfieFile)
      const result = await checkLiveness.mutateAsync({
        selfieBase64: base64,
      })

      if (result.isLive) {
        alert(`Liveness check passed! Confidence: ${result.confidence}%`)
      } else {
        alert('Liveness check failed. Please ensure you are a live person.')
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Liveness check failed')
    }
  }

  const handleFaceMatch = async () => {
    if (!selfieFile || (!bvn && !nin)) return

    try {
      const base64 = await convertFileToBase64(selfieFile)
      const result = await matchFace.mutateAsync({
        selfieBase64: base64,
        bvn: bvn || undefined,
        nin: nin || undefined,
      })

      if (result.matched) {
        alert(
          `Face match successful! Liveness: ${result.livenessScore}%, Match: ${result.faceMatchScore}%`
        )
      } else {
        alert('Face does not match. Please try again.')
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Face matching failed')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-heading-lg text-fg">Identity Verification</h1>
        <p className="text-body-md text-fg-muted mt-2">
          Verify your identity using BVN, NIN, or biometric verification
        </p>
      </div>

      {/* Verification Methods */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card
          className={cn(
            'cursor-pointer transition-all',
            selectedMethod === 'bvn' && 'ring-2 ring-brand-primary'
          )}
          onClick={() => setSelectedMethod(selectedMethod === 'bvn' ? null : 'bvn')}
        >
          <CardHeader>
            <div className="flex items-center gap-3">
              <IdCard className="w-5 h-5 text-brand-primary" />
              <h3 className="text-heading-sm font-semibold text-fg">BVN Verification</h3>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-body-sm text-fg-muted">
              Verify your identity using your Bank Verification Number
            </p>
          </CardContent>
        </Card>

        <Card
          className={cn(
            'cursor-pointer transition-all',
            selectedMethod === 'nin' && 'ring-2 ring-brand-primary'
          )}
          onClick={() => setSelectedMethod(selectedMethod === 'nin' ? null : 'nin')}
        >
          <CardHeader>
            <div className="flex items-center gap-3">
              <IdCard className="w-5 h-5 text-brand-primary" />
              <h3 className="text-heading-sm font-semibold text-fg">NIN Verification</h3>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-body-sm text-fg-muted">
              Verify your identity using your National Identification Number
            </p>
          </CardContent>
        </Card>

        <Card
          className={cn(
            'cursor-pointer transition-all',
            selectedMethod === 'liveness' && 'ring-2 ring-brand-primary'
          )}
          onClick={() => setSelectedMethod(selectedMethod === 'liveness' ? null : 'liveness')}
        >
          <CardHeader>
            <div className="flex items-center gap-3">
              <Camera className="w-5 h-5 text-brand-primary" />
              <h3 className="text-heading-sm font-semibold text-fg">Liveness Check</h3>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-body-sm text-fg-muted">
              Verify that you are a live person using a selfie
            </p>
          </CardContent>
        </Card>

        <Card
          className={cn(
            'cursor-pointer transition-all',
            selectedMethod === 'face-match' && 'ring-2 ring-brand-primary'
          )}
          onClick={() => setSelectedMethod(selectedMethod === 'face-match' ? null : 'face-match')}
        >
          <CardHeader>
            <div className="flex items-center gap-3">
              <Camera className="w-5 h-5 text-brand-primary" />
              <h3 className="text-heading-sm font-semibold text-fg">Face Matching</h3>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-body-sm text-fg-muted">
              Match your face against BVN or NIN photo
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Verification Forms */}
      {selectedMethod && (
        <Card>
          <CardHeader>
            <h3 className="text-heading-sm font-semibold text-fg">
              {selectedMethod === 'bvn' && 'BVN Verification'}
              {selectedMethod === 'nin' && 'NIN Verification'}
              {selectedMethod === 'liveness' && 'Liveness Check'}
              {selectedMethod === 'face-match' && 'Face Matching'}
            </h3>
          </CardHeader>
          <CardContent className="space-y-4">
            {(selectedMethod === 'bvn' || selectedMethod === 'nin' || selectedMethod === 'face-match') && (
              <>
                <div>
                  <label className="block text-body-sm font-medium text-fg mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-lg"
                    placeholder="Enter your full name"
                  />
                </div>

                {selectedMethod === 'bvn' && (
                  <div>
                    <label className="block text-body-sm font-medium text-fg mb-2">BVN</label>
                    <input
                      type="text"
                      value={bvn}
                      onChange={(e) => setBvn(e.target.value)}
                      className="w-full px-3 py-2 border border-border rounded-lg"
                      placeholder="Enter your 11-digit BVN"
                      maxLength={11}
                    />
                  </div>
                )}

                {selectedMethod === 'nin' && (
                  <div>
                    <label className="block text-body-sm font-medium text-fg mb-2">NIN</label>
                    <input
                      type="text"
                      value={nin}
                      onChange={(e) => setNin(e.target.value)}
                      className="w-full px-3 py-2 border border-border rounded-lg"
                      placeholder="Enter your 11-digit NIN"
                      maxLength={11}
                    />
                  </div>
                )}

                {selectedMethod === 'face-match' && (
                  <>
                    <div>
                      <label className="block text-body-sm font-medium text-fg mb-2">
                        BVN or NIN
                      </label>
                      <div className="grid grid-cols-2 gap-4">
                        <input
                          type="text"
                          value={bvn}
                          onChange={(e) => setBvn(e.target.value)}
                          className="w-full px-3 py-2 border border-border rounded-lg"
                          placeholder="BVN (optional)"
                          maxLength={11}
                        />
                        <input
                          type="text"
                          value={nin}
                          onChange={(e) => setNin(e.target.value)}
                          className="w-full px-3 py-2 border border-border rounded-lg"
                          placeholder="NIN (optional)"
                          maxLength={11}
                        />
                      </div>
                    </div>
                  </>
                )}
              </>
            )}

            {(selectedMethod === 'liveness' || selectedMethod === 'face-match') && (
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">Selfie Photo</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="w-full px-3 py-2 border border-border rounded-lg"
                />
                {selfiePreview && (
                  <img
                    src={selfiePreview}
                    alt="Selfie preview"
                    className="mt-4 w-48 h-48 object-cover rounded-lg"
                  />
                )}
              </div>
            )}

            <div className="flex gap-3">
              <Button
                variant="primary"
                onClick={() => {
                  if (selectedMethod === 'bvn') handleBVNVerification()
                  if (selectedMethod === 'nin') handleNINVerification()
                  if (selectedMethod === 'liveness') handleLivenessCheck()
                  if (selectedMethod === 'face-match') handleFaceMatch()
                }}
                disabled={
                  verifyBVN.isPending ||
                  verifyNIN.isPending ||
                  checkLiveness.isPending ||
                  matchFace.isPending ||
                  (selectedMethod === 'bvn' && (!bvn || !name)) ||
                  (selectedMethod === 'nin' && (!nin || !name)) ||
                  (selectedMethod === 'liveness' && !selfieFile) ||
                  (selectedMethod === 'face-match' && (!selfieFile || (!bvn && !nin)))
                }
              >
                {(verifyBVN.isPending ||
                  verifyNIN.isPending ||
                  checkLiveness.isPending ||
                  matchFace.isPending) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Verify
              </Button>
              <Button variant="outline" onClick={() => setSelectedMethod(null)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

