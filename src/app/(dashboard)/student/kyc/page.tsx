'use client'

/**
 * KYC/Identity Verification Page
 *
 * Multi-step identity verification wizard with:
 * - BVN Verification (required)
 * - NIN Verification (optional)
 * - Face Verification with liveness check
 * - Completion status
 */

import { useState, useCallback, useRef, useEffect } from 'react'
import Link from 'next/link'
import { Button, Badge, Input, Card, CardHeader, CardContent } from '@/interface/components/ui'
import {
  useIdentityVerificationStatus,
  useVerifyBVN,
  useVerifyNIN,
  useLivenessCheck,
  useFaceMatch,
  useRetryVerification,
  useCompleteIdentityVerification,
} from '@/lib/react-query/hooks/identity'

// ============================================================================
// Types
// ============================================================================

// Identity verification status type (not exported from hooks)
type IdentityVerificationStatusType = 'pending' | 'in_progress' | 'completed' | 'failed' | 'expired'

type WizardStep = 'overview' | 'bvn' | 'nin' | 'face' | 'complete'

interface StepConfig {
  id: WizardStep
  title: string
  description: string
  required: boolean
}

// ============================================================================
// Constants
// ============================================================================

const STEPS: StepConfig[] = [
  {
    id: 'bvn',
    title: 'BVN Verification',
    description: 'Verify your Bank Verification Number',
    required: true,
  },
  {
    id: 'nin',
    title: 'NIN Verification',
    description: 'Verify your National Identification Number (Optional)',
    required: false,
  },
  {
    id: 'face',
    title: 'Face Verification',
    description: 'Take a selfie for liveness check',
    required: true,
  },
]

// ============================================================================
// Helper Functions
// ============================================================================

function getStatusVariant(status: IdentityVerificationStatusType | string): 'success' | 'warning' | 'danger' | 'info' | 'secondary' {
  switch (status) {
    case 'completed':
      return 'success'
    case 'in_progress':
    case 'bvn_verified':
    case 'nin_verified':
    case 'face_verified':
      return 'info'
    case 'failed':
      return 'danger'
    case 'expired':
      return 'warning'
    case 'pending':
    default:
      return 'secondary'
  }
}

function getStatusLabel(status: IdentityVerificationStatusType | string): string {
  const labels: Record<string, string> = {
    pending: 'Not Started',
    in_progress: 'In Progress',
    bvn_verified: 'BVN Verified',
    nin_verified: 'NIN Verified',
    face_verified: 'Face Verified',
    completed: 'Verified',
    failed: 'Failed',
    expired: 'Expired',
  }
  return labels[status] ?? status
}

function validateBVN(bvn: string): string | null {
  if (!bvn) return 'BVN is required'
  if (!/^\d{11}$/.test(bvn)) return 'BVN must be 11 digits'
  return null
}

function validateNIN(nin: string): string | null {
  if (!nin) return null // NIN is optional
  if (!/^\d{11}$/.test(nin)) return 'NIN must be 11 digits'
  return null
}

// ============================================================================
// KYC Page Component
// ============================================================================

export default function KYCPage() {
  const [currentStep, setCurrentStep] = useState<WizardStep>('overview')

  // Fetch verification status
  const { data: verificationStatus, isLoading, error, refetch } = useIdentityVerificationStatus()

  // Determine current step based on verification status
  useEffect(() => {
    if (verificationStatus) {
      // Use setTimeout to avoid calling setState synchronously in effect
      const timeoutId = setTimeout(() => {
        if (verificationStatus.status === 'completed') {
          setCurrentStep('complete')
        } else if (verificationStatus.faceVerified || verificationStatus.status === 'face_verified') {
          setCurrentStep('complete')
        } else if (verificationStatus.bvnVerified || verificationStatus.ninVerified) {
          setCurrentStep('face')
        }
      }, 0)
      return () => clearTimeout(timeoutId)
    }
    return undefined
  }, [verificationStatus])

  // Loading state
  if (isLoading) {
    return <KYCLoadingSkeleton />
  }

  // Error state
  if (error) {
    return (
      <KYCErrorState
        error={error instanceof Error ? error.message : 'Failed to load verification status'}
        onRetry={() => refetch()}
      />
    )
  }

  // Render based on current step
  const renderStep = () => {
    switch (currentStep) {
      case 'overview':
        return (
          <KYCOverview
            status={verificationStatus}
            onStartVerification={() => setCurrentStep('bvn')}
          />
        )
      case 'bvn':
        return (
          <BVNVerificationStep
            onSuccess={() => setCurrentStep('nin')}
            onBack={() => setCurrentStep('overview')}
          />
        )
      case 'nin':
        return (
          <NINVerificationStep
            onSuccess={() => setCurrentStep('face')}
            onSkip={() => setCurrentStep('face')}
            onBack={() => setCurrentStep('bvn')}
          />
        )
      case 'face':
        return (
          <FaceVerificationStep
            verificationStatus={verificationStatus}
            onSuccess={() => setCurrentStep('complete')}
            onBack={() => setCurrentStep('nin')}
          />
        )
      case 'complete':
        return (
          <VerificationComplete
            status={verificationStatus}
          />
        )
      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl text-fg">Identity Verification</h1>
          <p className="text-body-md text-fg-muted mt-1">
            Verify your identity to unlock all platform features
          </p>
        </div>
        {verificationStatus && (
          <Badge
            variant={getStatusVariant(verificationStatus.status)}
            size="md"
            dot
            pulse={verificationStatus.status === 'in_progress'}
          >
            {getStatusLabel(verificationStatus.status)}
          </Badge>
        )}
      </div>

      {/* Progress Steps */}
      {currentStep !== 'overview' && currentStep !== 'complete' && (
        <ProgressSteps
          steps={STEPS}
          currentStep={currentStep}
          verificationStatus={verificationStatus}
        />
      )}

      {/* Step Content */}
      <div className="animate-fade-up">{renderStep()}</div>
    </div>
  )
}

// ============================================================================
// Progress Steps Component
// ============================================================================

interface ProgressStepsProps {
  steps: StepConfig[]
  currentStep: WizardStep
  verificationStatus: ReturnType<typeof useIdentityVerificationStatus>['data']
}

function ProgressSteps({ steps, currentStep, verificationStatus }: ProgressStepsProps) {
  const getStepStatus = (stepId: WizardStep): 'completed' | 'current' | 'pending' => {
    if (stepId === currentStep) return 'current'

    if (verificationStatus) {
      if (stepId === 'bvn' && verificationStatus.bvnVerified) return 'completed'
      if (stepId === 'nin' && verificationStatus.ninVerified) return 'completed'
      if (stepId === 'face' && verificationStatus.faceVerified) return 'completed'
    }

    const currentIndex = steps.findIndex((s) => s.id === currentStep)
    const stepIndex = steps.findIndex((s) => s.id === stepId)
    return stepIndex < currentIndex ? 'completed' : 'pending'
  }

  return (
    <nav aria-label="Verification progress" className="bg-surface rounded-xl border border-border-light p-4">
      <ol className="flex items-center justify-between">
        {steps.map((step, index) => {
          const status = getStepStatus(step.id)
          return (
            <li key={step.id} className="flex items-center flex-1">
              <div className="flex items-center">
                {/* Step indicator */}
                <div
                  className={`
                    flex items-center justify-center w-8 h-8 rounded-full text-label-sm font-medium
                    transition-colors duration-200
                    ${status === 'completed'
                      ? 'bg-success text-white'
                      : status === 'current'
                        ? 'bg-brand text-white'
                        : 'bg-surface-tertiary text-fg-muted'
                    }
                  `}
                  aria-current={status === 'current' ? 'step' : undefined}
                >
                  {status === 'completed' ? (
                    <CheckIcon className="w-4 h-4" />
                  ) : (
                    index + 1
                  )}
                </div>
                {/* Step label */}
                <div className="ml-3 hidden sm:block">
                  <p
                    className={`text-label-sm font-medium ${
                      status === 'current' ? 'text-fg' : 'text-fg-muted'
                    }`}
                  >
                    {step.title}
                  </p>
                  {!step.required && (
                    <p className="text-body-xs text-fg-placeholder">Optional</p>
                  )}
                </div>
              </div>
              {/* Connector line */}
              {index < steps.length - 1 && steps[index + 1] ? (
                <div
                  className={`flex-1 h-0.5 mx-4 ${
                    getStepStatus(steps[index + 1]?.id ?? 'overview') !== 'pending'
                      ? 'bg-success'
                      : 'bg-border-light'
                  }`}
                  aria-hidden="true"
                />
              ) : null}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

// ============================================================================
// KYC Overview Component
// ============================================================================

interface KYCOverviewProps {
  status: ReturnType<typeof useIdentityVerificationStatus>['data']
  onStartVerification: () => void
}

function KYCOverview({ status, onStartVerification }: KYCOverviewProps) {
  const retryVerification = useRetryVerification()

  const canRetry = status?.status === 'failed' || status?.status === 'expired'
  const isVerified = status?.status === 'completed'
  const hasPartialVerification = status && ['bvn_verified', 'nin_verified', 'face_verified'].includes(status.status)

  const handleRetry = async () => {
    if (status) {
      // Retry verification - the API will handle the retry logic
      onStartVerification()
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Main Card */}
      <div className="lg:col-span-2">
        <Card padding="lg">
          <CardHeader
            title="Why Verify Your Identity?"
            description="Identity verification helps us ensure the security of our platform and comply with regulations."
          />
          <CardContent>
            <ul className="space-y-4 mb-6">
              <li className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-success-bg flex items-center justify-center">
                  <ShieldIcon className="w-4 h-4 text-success" />
                </div>
                <div>
                  <p className="text-label-md text-fg">Secure Your Account</p>
                  <p className="text-body-sm text-fg-muted">
                    Protect your account from unauthorized access and fraud
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-info-bg flex items-center justify-center">
                  <DocumentIcon className="w-4 h-4 text-info" />
                </div>
                <div>
                  <p className="text-label-md text-fg">Access All Features</p>
                  <p className="text-body-sm text-fg-muted">
                    Unlock document verification and other premium features
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-warning-bg flex items-center justify-center">
                  <SparklesIcon className="w-4 h-4 text-warning" />
                </div>
                <div>
                  <p className="text-label-md text-fg">Build Trust</p>
                  <p className="text-body-sm text-fg-muted">
                    Verified users are more trusted by institutions and sponsors
                  </p>
                </div>
              </li>
            </ul>

            <div className="flex flex-col sm:flex-row gap-3">
              {isVerified ? (
                <div className="flex items-center gap-2 text-success">
                  <CheckCircleIcon className="w-5 h-5" />
                  <span className="text-label-md">Your identity is verified</span>
                </div>
              ) : hasPartialVerification ? (
                <Button variant="primary" size="lg" onClick={onStartVerification}>
                  Continue Verification
                </Button>
              ) : canRetry ? (
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleRetry}
                  loading={retryVerification.isPending}
                >
                  Retry Verification
                </Button>
              ) : (
                <Button variant="primary" size="lg" onClick={onStartVerification}>
                  Start Verification
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Side Cards */}
      <div className="space-y-4">
        {/* Requirements Card */}
        <Card padding="md">
          <h3 className="text-label-md text-fg mb-3">What You Will Need</h3>
          <ul className="space-y-2">
            <li className="flex items-center gap-2 text-body-sm text-fg-muted">
              <CheckIcon className="w-4 h-4 text-success flex-shrink-0" />
              <span>Your 11-digit BVN</span>
            </li>
            <li className="flex items-center gap-2 text-body-sm text-fg-muted">
              <CheckIcon className="w-4 h-4 text-fg-placeholder flex-shrink-0" />
              <span>Your 11-digit NIN (optional)</span>
            </li>
            <li className="flex items-center gap-2 text-body-sm text-fg-muted">
              <CheckIcon className="w-4 h-4 text-success flex-shrink-0" />
              <span>A working camera for selfie</span>
            </li>
            <li className="flex items-center gap-2 text-body-sm text-fg-muted">
              <CheckIcon className="w-4 h-4 text-success flex-shrink-0" />
              <span>Good lighting conditions</span>
            </li>
          </ul>
        </Card>

        {/* Status Card */}
        {status && (
          <Card padding="md">
            <h3 className="text-label-md text-fg mb-3">Verification Status</h3>
            <div className="space-y-3">
              <StatusItem
                label="BVN"
                verified={status.bvnVerified}
                name={status.verifiedName || undefined}
              />
              <StatusItem
                label="NIN"
                verified={status.ninVerified}
                name={status.verifiedName || undefined}
                optional
              />
              <StatusItem
                label="Face"
                verified={status.faceVerified}
                score={status.overallScore || undefined}
              />
            </div>
            {status.overallScore !== undefined && (
              <div className="mt-4 pt-3 border-t border-border-light">
                <div className="flex items-center justify-between">
                  <span className="text-body-sm text-fg-muted">Overall Score</span>
                  <span className="text-label-md text-fg font-medium">{status.overallScore}%</span>
                </div>
              </div>
            )}
          </Card>
        )}

        {/* Failure Details */}
        {status?.failureReason && (
          <Card padding="md" className="border-error/20 bg-error-bg">
            <h3 className="text-label-md text-error mb-2">Verification Failed</h3>
            <p className="text-body-sm text-fg-muted mb-3">{status.failureReason}</p>
            {status.canRetry && (
              <p className="text-body-xs text-fg-placeholder">
                You can retry the verification process.
              </p>
            )}
          </Card>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// Status Item Component
// ============================================================================

interface StatusItemProps {
  label: string
  verified: boolean
  name?: string
  score?: number
  optional?: boolean
}

function StatusItem({ label, verified, name, score, optional }: StatusItemProps) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        {verified ? (
          <CheckCircleIcon className="w-4 h-4 text-success" />
        ) : (
          <CircleIcon className="w-4 h-4 text-fg-placeholder" />
        )}
        <span className="text-body-sm text-fg">{label}</span>
        {optional && <span className="text-body-xs text-fg-placeholder">(optional)</span>}
      </div>
      {verified && (
        <span className="text-body-xs text-fg-muted truncate max-w-[120px]">
          {name ?? (score !== undefined ? `${score}%` : 'Verified')}
        </span>
      )}
    </div>
  )
}

// ============================================================================
// BVN Verification Step
// ============================================================================

interface BVNVerificationStepProps {
  onSuccess: () => void
  onBack: () => void
}

function BVNVerificationStep({ onSuccess, onBack }: BVNVerificationStepProps) {
  const [bvn, setBvn] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [middleName, setMiddleName] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const verifyBVN = useVerifyBVN()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate
    const newErrors: Record<string, string> = {}
    const bvnError = validateBVN(bvn)
    if (bvnError) newErrors.bvn = bvnError
    if (!firstName.trim()) newErrors.firstName = 'First name is required'
    if (!lastName.trim()) newErrors.lastName = 'Last name is required'

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setErrors({})

    try {
      const result = await verifyBVN.mutateAsync({
        bvn: bvn.trim(),
        providedName: `${firstName.trim()} ${lastName.trim()}`.trim(),
      })

      if (result.status === 'completed') {
        onSuccess()
      } else if (result.status === 'failed') {
        setErrors({ bvn: 'BVN verification failed. Please check your details.' })
      }
    } catch (err) {
      setErrors({
        bvn: err instanceof Error ? err.message : 'Verification failed. Please try again.',
      })
    }
  }

  return (
    <Card padding="lg" className="max-w-2xl mx-auto">
      <CardHeader
        title="BVN Verification"
        description="Enter your Bank Verification Number and personal details for verification"
      />
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="BVN"
            placeholder="Enter your 11-digit BVN"
            value={bvn}
            onChange={(e) => setBvn(e.target.value.replace(/\D/g, '').slice(0, 11))}
            error={errors.bvn}
            maxLength={11}
            inputMode="numeric"
            required
            aria-describedby="bvn-help"
          />
          <p id="bvn-help" className="text-body-xs text-fg-placeholder -mt-2">
            Dial *565*0# on your registered phone to get your BVN
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="First Name"
              placeholder="As on BVN"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              error={errors.firstName}
              required
            />
            <Input
              label="Last Name"
              placeholder="As on BVN"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              error={errors.lastName}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Middle Name"
              placeholder="Optional"
              value={middleName}
              onChange={(e) => setMiddleName(e.target.value)}
            />
            <Input
              label="Date of Birth"
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              description="Optional, but improves matching accuracy"
            />
          </div>

          {verifyBVN.error && (
            <div className="p-3 rounded-lg bg-error-bg text-error text-body-sm" role="alert">
              {verifyBVN.error instanceof Error
                ? verifyBVN.error.message
                : 'Verification failed'}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
            <Button type="button" variant="ghost" onClick={onBack}>
              Back
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="flex-1 sm:flex-initial"
              loading={verifyBVN.isPending}
              loadingText="Verifying..."
            >
              Verify BVN
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// NIN Verification Step
// ============================================================================

interface NINVerificationStepProps {
  onSuccess: () => void
  onSkip: () => void
  onBack: () => void
}

function NINVerificationStep({ onSuccess, onSkip, onBack }: NINVerificationStepProps) {
  const [nin, setNin] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const verifyNIN = useVerifyNIN()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate
    const newErrors: Record<string, string> = {}
    const ninError = validateNIN(nin)
    if (ninError) newErrors.nin = ninError
    if (nin && !firstName.trim()) newErrors.firstName = 'First name is required'
    if (nin && !lastName.trim()) newErrors.lastName = 'Last name is required'

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setErrors({})

    try {
      const result = await verifyNIN.mutateAsync({
        nin: nin.trim(),
        providedName: `${firstName.trim()} ${lastName.trim()}`.trim(),
      })

      if (result.status === 'completed') {
        onSuccess()
      } else if (result.status === 'failed') {
        setErrors({ nin: 'NIN verification failed. Please check your details.' })
      }
    } catch (err) {
      setErrors({
        nin: err instanceof Error ? err.message : 'Verification failed. Please try again.',
      })
    }
  }

  return (
    <Card padding="lg" className="max-w-2xl mx-auto">
      <CardHeader
        title="NIN Verification"
        description="Adding your NIN provides additional verification and is optional"
        action={
          <Badge variant="secondary" size="sm">
            Optional
          </Badge>
        }
      />
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="NIN"
            placeholder="Enter your 11-digit NIN"
            value={nin}
            onChange={(e) => setNin(e.target.value.replace(/\D/g, '').slice(0, 11))}
            error={errors.nin}
            maxLength={11}
            inputMode="numeric"
            aria-describedby="nin-help"
          />
          <p id="nin-help" className="text-body-xs text-fg-placeholder -mt-2">
            Dial *346# on your phone or visit NIMC to get your NIN
          </p>

          {nin && (
            <div className="grid gap-4 sm:grid-cols-2 animate-fade-up">
              <Input
                label="First Name"
                placeholder="As on NIN slip"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                error={errors.firstName}
                required={!!nin}
              />
              <Input
                label="Last Name"
                placeholder="As on NIN slip"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                error={errors.lastName}
                required={!!nin}
              />
            </div>
          )}

          {verifyNIN.error && (
            <div className="p-3 rounded-lg bg-error-bg text-error text-body-sm" role="alert">
              {verifyNIN.error instanceof Error ? verifyNIN.error.message : 'Verification failed'}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
            <Button type="button" variant="ghost" onClick={onBack}>
              Back
            </Button>
            <Button type="button" variant="secondary" onClick={onSkip}>
              Skip for Now
            </Button>
            {nin && (
              <Button
                type="submit"
                variant="primary"
                className="flex-1 sm:flex-initial"
                loading={verifyNIN.isPending}
                loadingText="Verifying..."
              >
                Verify NIN
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Face Verification Step
// ============================================================================

interface FaceVerificationStepProps {
  verificationStatus: ReturnType<typeof useIdentityVerificationStatus>['data']
  onSuccess: () => void
  onBack: () => void
}

function FaceVerificationStep({ verificationStatus, onSuccess, onBack }: FaceVerificationStepProps) {
  const [cameraState, setCameraState] = useState<'idle' | 'requesting' | 'active' | 'captured' | 'error'>('idle')
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [verificationError, setVerificationError] = useState<string | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const livenessCheck = useLivenessCheck()
  const faceMatch = useFaceMatch()
  const completeVerification = useCompleteIdentityVerification()

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }
    }
  }, [])

  const startCamera = useCallback(async () => {
    setCameraState('requesting')
    setCameraError(null)

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
      })

      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        setCameraState('active')
      }
    } catch (err) {
      console.error('Camera error:', err)
      setCameraState('error')

      if (err instanceof Error) {
        if (err.name === 'NotAllowedError') {
          setCameraError('Camera access denied. Please allow camera access and try again.')
        } else if (err.name === 'NotFoundError') {
          setCameraError('No camera found. Please connect a camera and try again.')
        } else {
          setCameraError('Failed to access camera. Please check your camera settings.')
        }
      } else {
        setCameraError('An unexpected error occurred while accessing the camera.')
      }
    }
  }, [])

  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return

    const canvas = canvasRef.current
    const video = videoRef.current
    const ctx = canvas.getContext('2d')

    if (!ctx) return

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    // Mirror the image horizontally (selfie mode)
    ctx.translate(canvas.width, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(video, 0, 0)

    const imageData = canvas.toDataURL('image/jpeg', 0.9)
    setCapturedImage(imageData)
    setCameraState('captured')

    // Stop the camera
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }, [])

  const retakePhoto = useCallback(() => {
    setCapturedImage(null)
    setVerificationError(null)
    startCamera()
  }, [startCamera])

  const submitVerification = async () => {
    if (!capturedImage || !verificationStatus?.id) return

    setVerificationError(null)

    try {
      // Step 1: Liveness check
      const livenessResult = await livenessCheck.mutateAsync({
        selfieBase64: capturedImage.replace(/^data:image\/\w+;base64,/, ''),
      })

      if (!livenessResult.isLive) {
        setVerificationError('Liveness check failed. Please ensure you are in good lighting and try again.')
        return
      }

      // Step 2: Face match (against BVN or NIN photo)
      // Note: BVN/NIN values are not stored in the DTO for security reasons
      // The API will handle matching against the previously verified identity
      const matchResult = await faceMatch.mutateAsync({
        selfieBase64: capturedImage.replace(/^data:image\/\w+;base64,/, ''),
        ...(verificationStatus.bvnVerified ? {} : {}), // API will determine reference source
      })

      if (!matchResult.matched) {
        setVerificationError('Face does not match your ID photo. Please try again or contact support.')
        return
      }

      // Step 3: Complete verification
      await completeVerification.mutateAsync(verificationStatus.id)
      onSuccess()
    } catch (err) {
      setVerificationError(
        err instanceof Error ? err.message : 'Verification failed. Please try again.'
      )
    }
  }

  const isProcessing = livenessCheck.isPending || faceMatch.isPending || completeVerification.isPending

  return (
    <Card padding="lg" className="max-w-2xl mx-auto">
      <CardHeader
        title="Face Verification"
        description="Take a clear selfie for liveness verification"
      />
      <CardContent>
        <div className="space-y-6">
          {/* Camera/Preview Area */}
          <div className="relative aspect-[4/3] bg-surface-tertiary rounded-xl overflow-hidden">
            {cameraState === 'idle' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                <CameraIcon className="w-16 h-16 text-fg-placeholder mb-4" />
                <p className="text-body-md text-fg-muted mb-4">
                  Click the button below to start your camera
                </p>
                <Button variant="primary" onClick={startCamera}>
                  <CameraIcon className="w-4 h-4 mr-2" />
                  Start Camera
                </Button>
              </div>
            )}

            {cameraState === 'requesting' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin mb-4" />
                <p className="text-body-md text-fg-muted">Requesting camera access...</p>
              </div>
            )}

            {cameraState === 'error' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                <ExclamationCircleIcon className="w-16 h-16 text-error mb-4" />
                <p className="text-body-md text-error mb-4">{cameraError}</p>
                <Button variant="secondary" onClick={startCamera}>
                  Try Again
                </Button>
              </div>
            )}

            {cameraState === 'active' && (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="absolute inset-0 w-full h-full object-cover transform scale-x-[-1]"
                />
                {/* Face guide overlay */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-48 h-60 border-2 border-white/50 rounded-full" />
                </div>
              </>
            )}

            {cameraState === 'captured' && capturedImage && (
              <img
                src={capturedImage}
                alt="Captured selfie"
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}

            {/* Hidden canvas for capture */}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          {/* Instructions */}
          <div className="bg-surface-tertiary rounded-lg p-4">
            <h4 className="text-label-sm text-fg mb-2">Tips for a successful verification:</h4>
            <ul className="space-y-1.5 text-body-sm text-fg-muted">
              <li className="flex items-start gap-2">
                <CheckIcon className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                <span>Ensure your face is well-lit and clearly visible</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckIcon className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                <span>Remove glasses, hats, or anything covering your face</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckIcon className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                <span>Look directly at the camera with a neutral expression</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckIcon className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                <span>Keep your face within the oval guide</span>
              </li>
            </ul>
          </div>

          {/* Error Message */}
          {verificationError && (
            <div className="p-3 rounded-lg bg-error-bg text-error text-body-sm" role="alert">
              {verificationError}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row gap-3">
            <Button type="button" variant="ghost" onClick={onBack}>
              Back
            </Button>

            {cameraState === 'active' && (
              <Button variant="primary" className="flex-1 sm:flex-initial" onClick={capturePhoto}>
                <CameraIcon className="w-4 h-4 mr-2" />
                Capture Photo
              </Button>
            )}

            {cameraState === 'captured' && (
              <>
                <Button type="button" variant="secondary" onClick={retakePhoto}>
                  Retake
                </Button>
                <Button
                  variant="primary"
                  className="flex-1 sm:flex-initial"
                  onClick={submitVerification}
                  loading={isProcessing}
                  loadingText="Verifying..."
                >
                  Submit Verification
                </Button>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Verification Complete Component
// ============================================================================

interface VerificationCompleteProps {
  status: ReturnType<typeof useIdentityVerificationStatus>['data']
}

function VerificationComplete({ status }: VerificationCompleteProps) {
  const isFullyVerified = status?.status === 'completed'

  return (
    <Card padding="lg" className="max-w-2xl mx-auto text-center">
      <CardContent>
        <div className="py-8">
          {isFullyVerified ? (
            <>
              <div className="w-20 h-20 rounded-full bg-success-bg flex items-center justify-center mx-auto mb-6">
                <CheckCircleIcon className="w-10 h-10 text-success" />
              </div>
              <h2 className="text-heading-lg text-fg mb-2">Verification Complete!</h2>
              <p className="text-body-md text-fg-muted mb-6 max-w-md mx-auto">
                Your identity has been successfully verified. You now have full access to all platform features.
              </p>
            </>
          ) : (
            <>
              <div className="w-20 h-20 rounded-full bg-info-bg flex items-center justify-center mx-auto mb-6">
                <ClockIcon className="w-10 h-10 text-info" />
              </div>
              <h2 className="text-heading-lg text-fg mb-2">Almost There!</h2>
              <p className="text-body-md text-fg-muted mb-6 max-w-md mx-auto">
                Your verification is being processed. This usually takes a few moments.
              </p>
            </>
          )}

          {/* Verification Summary */}
          {status && (
            <div className="bg-surface-tertiary rounded-xl p-6 mb-6 text-left max-w-sm mx-auto">
              <h3 className="text-label-sm text-fg-muted mb-4 text-center">Verification Summary</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-body-sm text-fg">BVN Verification</span>
                  <Badge variant={status.bvnVerified ? 'success' : 'secondary'} size="sm">
                    {status.bvnVerified ? 'Verified' : 'Pending'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-body-sm text-fg">NIN Verification</span>
                  <Badge variant={status.ninVerified ? 'success' : 'secondary'} size="sm">
                    {status.ninVerified ? 'Verified' : 'Skipped'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-body-sm text-fg">Face Verification</span>
                  <Badge variant={status.faceVerified ? 'success' : 'secondary'} size="sm">
                    {status.faceVerified ? 'Verified' : 'Pending'}
                  </Badge>
                </div>
                {status.overallScore !== undefined && (
                  <>
                    <div className="h-px bg-border-light" />
                    <div className="flex items-center justify-between">
                      <span className="text-label-sm text-fg">Trust Score</span>
                      <span className="text-label-md text-fg font-semibold">{status.overallScore}%</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Verified Name */}
          {status?.verifiedName && (
            <p className="text-body-sm text-fg-muted mb-6">
              Verified as: <strong className="text-fg">{status.verifiedName}</strong>
            </p>
          )}

          <Link href="/student">
            <Button variant="primary">
              Go to Dashboard
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Loading Skeleton
// ============================================================================

function KYCLoadingSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="h-8 w-48 bg-surface-raised rounded animate-pulse" />
          <div className="h-5 w-64 bg-surface-raised rounded animate-pulse mt-2" />
        </div>
        <div className="h-8 w-24 bg-surface-raised rounded-full animate-pulse" />
      </div>

      {/* Content skeleton */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 h-96 bg-surface rounded-xl border border-border-light animate-pulse" />
        <div className="space-y-4">
          <div className="h-48 bg-surface rounded-xl border border-border-light animate-pulse" />
          <div className="h-48 bg-surface rounded-xl border border-border-light animate-pulse" />
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Error State Component
// ============================================================================

interface KYCErrorStateProps {
  error: string
  onRetry: () => void
}

function KYCErrorState({ error, onRetry }: KYCErrorStateProps) {
  return (
    <div className="py-16 text-center">
      <div className="w-16 h-16 bg-error-bg rounded-full flex items-center justify-center mx-auto mb-4">
        <ExclamationCircleIcon className="w-8 h-8 text-error" />
      </div>
      <h3 className="text-heading-md text-fg mb-2">Failed to load verification status</h3>
      <p className="text-body-md text-fg-muted mb-6 max-w-md mx-auto">{error}</p>
      <Button variant="secondary" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  )
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function CircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <circle cx="12" cy="12" r="9" />
    </svg>
  )
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function SparklesIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
    </svg>
  )
}

function CameraIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
    </svg>
  )
}

function ExclamationCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
    </svg>
  )
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

