'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Camera,
  CameraOff,
  QrCode,
  Search,
  Shield,
  AlertTriangle,
  ArrowLeft,
  Loader2,
} from 'lucide-react'

export default function VerifyPage() {
  const router = useRouter()
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [hasCamera, setHasCamera] = useState(true)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [manualCode, setManualCode] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const streamRef = useRef<MediaStream | null>(null)

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    setIsScanning(false)
  }, [])

  const handleQRData = useCallback((data: string) => {
    stopCamera()
    setIsProcessing(true)
    // Base64 encode the QR data for URL safety
    const encoded = btoa(data)
    router.push(`/verify/${encodeURIComponent(encoded)}`)
  }, [router, stopCamera])

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      stopCamera()
    }
  }, [stopCamera])

  const startCamera = async () => {
    try {
      setCameraError(null)
      setIsScanning(true)

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })

      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
        scanQRCode()
      }
    } catch (err) {
      console.error('Camera error:', err)
      setHasCamera(false)
      setCameraError('Unable to access camera. Please use manual entry.')
      setIsScanning(false)
    }
  }

  const scanQRCode = async () => {
    const video = videoRef.current
    const canvas = canvasRef.current

    if (!video || !canvas || !streamRef.current) return

    const context = canvas.getContext('2d')
    if (!context) return

    // Check if jsQR is available (dynamically import)
    try {
      const jsQR = (await import('jsqr')).default

      const scan = () => {
        if (!streamRef.current || !video.videoWidth) {
          if (streamRef.current) {
            requestAnimationFrame(scan)
          }
          return
        }

        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        context.drawImage(video, 0, 0, canvas.width, canvas.height)

        const imageData = context.getImageData(0, 0, canvas.width, canvas.height)
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        })

        if (code && code.data) {
          handleQRData(code.data)
          return
        }

        if (streamRef.current) {
          requestAnimationFrame(scan)
        }
      }

      scan()
    } catch (err) {
      console.error('QR scanning not available:', err)
      setCameraError('QR scanning library not available. Please use manual entry.')
      stopCamera()
    }
  }

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!manualCode.trim()) return

    setIsProcessing(true)
    // Try to parse as JSON (QR data) or treat as certificate ID
    const encoded = btoa(manualCode.trim())
    router.push(`/verify/${encodeURIComponent(encoded)}`)
  }

  return (
    <div className="min-h-screen bg-marketing-bg-light py-8 px-4">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <Link
            href="/"
            className="inline-flex items-center text-marketing-text-muted hover:text-marketing-text-primary transition-colors duration-fast ease-smooth mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
          <div className="w-16 h-16 bg-brand-primary rounded-[12px] flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-[clamp(28px,4vw,40px)] font-light tracking-[-0.02em] text-marketing-text-primary mb-2">
            Verify Certificate
          </h1>
          <p className="text-[16px] text-marketing-text-muted">
            Scan a Doculet certificate QR code to verify its authenticity
          </p>
        </div>

        {/* QR Scanner */}
        <div className="bg-white rounded-[12px] border border-marketing-border p-6 mb-6 shadow-sm">
          <h2 className="text-[18px] font-medium text-marketing-text-primary mb-4 flex items-center gap-2">
            <Camera className="w-5 h-5" />
            Scan QR Code
          </h2>

          {isProcessing ? (
            <div className="aspect-square bg-marketing-bg-light rounded-xl flex flex-col items-center justify-center">
              <Loader2 className="w-12 h-12 animate-spin text-brand-primary mb-4" />
              <p className="text-marketing-text-muted">Processing QR code...</p>
            </div>
          ) : isScanning ? (
            <div className="relative">
              <video
                ref={videoRef}
                className="w-full aspect-square object-cover rounded-xl bg-black"
                playsInline
                muted
              />
              <canvas ref={canvasRef} className="hidden" />

              {/* Scanning overlay */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-48 h-48 border-2 border-brand-primary rounded-[12px]">
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-brand-primary rounded-tl-xl" />
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-brand-primary rounded-tr-xl" />
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-brand-primary rounded-bl-xl" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-brand-primary rounded-br-xl" />
                </div>
              </div>

              <button
                type="button"
                onClick={stopCamera}
                className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-white rounded-full border border-marketing-border hover:bg-marketing-bg-light transition-colors duration-fast ease-smooth flex items-center gap-2 text-[14px] font-medium text-marketing-text-primary"
              >
                <CameraOff className="w-4 h-4" />
                Stop Scanning
              </button>
            </div>
          ) : (
            <div className="aspect-square bg-marketing-bg-light rounded-xl flex flex-col items-center justify-center">
              {cameraError ? (
                <>
                  <AlertTriangle className="w-12 h-12 text-status-warning mb-4" />
                  <p className="text-marketing-text-muted text-center mb-4">{cameraError}</p>
                </>
              ) : (
                <>
                  <QrCode className="w-16 h-16 text-marketing-text-muted mb-4" />
                  <p className="text-marketing-text-muted mb-4">Position the QR code within the frame</p>
                </>
              )}
              {hasCamera && (
                <button
                  onClick={startCamera}
                  className="px-6 py-3 bg-brand-primary text-white rounded-[10px] hover:bg-brand-primary/90 transition-colors duration-fast ease-smooth flex items-center gap-2 text-[14px] font-medium"
                >
                  <Camera className="w-4 h-4" />
                  Start Camera
                </button>
              )}
            </div>
          )}
        </div>

        {/* Manual Entry */}
        <div className="bg-white rounded-[12px] border border-marketing-border p-6 mb-6 shadow-sm">
          <h2 className="text-[18px] font-medium text-marketing-text-primary mb-4 flex items-center gap-2">
            <Search className="w-5 h-5" />
            Manual Entry
          </h2>
          <p className="text-marketing-text-muted text-[14px] mb-4">
            Alternatively, paste the QR code data or certificate ID below:
          </p>
          <form onSubmit={handleManualSubmit} className="space-y-4">
            <input
              type="text"
              placeholder="Paste QR code data or certificate ID..."
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              disabled={isProcessing}
              className="w-full px-4 py-3 rounded-xl border border-marketing-border bg-white text-marketing-text-primary placeholder:text-marketing-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all duration-fast ease-smooth text-[14px]"
            />
            <button
              type="submit"
              className="w-full px-6 py-3 bg-brand-primary text-white rounded-[10px] hover:bg-brand-primary/90 transition-colors duration-fast ease-smooth flex items-center justify-center gap-2 text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={!manualCode.trim() || isProcessing}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4" />
                  Verify Certificate
                </>
              )}
            </button>
          </form>
        </div>

        {/* Info */}
        <div className="bg-brand-primary/5 border border-brand-primary/20 rounded-[12px] p-4">
          <div className="flex gap-3">
            <Shield className="w-5 h-5 text-brand-primary flex-shrink-0 mt-0.5" />
            <div className="text-[14px] text-marketing-text-primary">
              <p className="font-medium mb-1">About Certificate Verification</p>
              <p className="text-marketing-text-muted">
                Doculet certificates contain embedded verification data that allows instant
                offline verification. Each certificate includes a trust score, verification
                date, and digital signature to prevent tampering.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-[13px] text-marketing-text-muted">
          <p>Powered by Doculet - Trusted Financial Document Verification</p>
        </div>
      </div>
    </div>
  )
}

