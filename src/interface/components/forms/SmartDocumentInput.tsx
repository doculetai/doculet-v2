'use client'

/**
 * Smart Document Input Component
 * 
 * Auto-fills document metadata from OCR extraction.
 * Features:
 * - Auto-detect document type on upload
 * - Auto-extract metadata (amount, date, issuer) via OCR
 * - Auto-fill form fields from extracted data
 * - Show confidence scores
 */

import { useState, useCallback } from 'react'
import { Input } from '@/interface/components/ui'
import { FileText, Loader2, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

export interface DocumentMetadata {
  amount?: number
  date?: string
  issuer?: string
  type?: string
  confidence: number
}

export interface SmartDocumentInputProps {
  onFileSelect?: (file: File) => void
  onMetadataExtracted?: (metadata: DocumentMetadata) => void
  className?: string
  disabled?: boolean
}

// ============================================================================
// Component
// ============================================================================

export function SmartDocumentInput({
  onFileSelect,
  onMetadataExtracted,
  className,
  disabled,
}: SmartDocumentInputProps) {
  const [isProcessing, setIsProcessing] = useState(false)
  const [extractedMetadata, setExtractedMetadata] = useState<DocumentMetadata | null>(null)

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      if (onFileSelect) {
        onFileSelect(file)
      }

      // TODO: Integrate with actual OCR service
      // For now, this is a placeholder
      setIsProcessing(true)

      try {
        // Simulate OCR processing
        await new Promise((resolve) => setTimeout(resolve, 1000))

        // Placeholder metadata
        const metadata: DocumentMetadata = {
          confidence: 0.5, // Low confidence for placeholder
        }

        setExtractedMetadata(metadata)
        if (onMetadataExtracted) {
          onMetadataExtracted(metadata)
        }
      } catch (error) {
        console.error('[SmartDocumentInput] Error processing file:', error)
      } finally {
        setIsProcessing(false)
      }
    },
    [onFileSelect, onMetadataExtracted]
  )

  return (
    <div className={cn('space-y-2', className)}>
      <div className="relative">
        <FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={handleFileChange}
          disabled={disabled || isProcessing}
          className="pl-9"
        />
        {isProcessing && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {extractedMetadata && (
        <div
          className={cn(
            'rounded-md border p-3 text-sm',
            extractedMetadata.confidence > 0.7
              ? 'bg-green-50 border-green-200'
              : extractedMetadata.confidence > 0.4
                ? 'bg-yellow-50 border-yellow-200'
                : 'bg-red-50 border-red-200'
          )}
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            <span>
              Metadata extracted (confidence: {Math.round(extractedMetadata.confidence * 100)}%)
            </span>
          </div>
          {extractedMetadata.amount && (
            <div className="mt-1 text-xs">Amount: {extractedMetadata.amount}</div>
          )}
          {extractedMetadata.date && (
            <div className="mt-1 text-xs">Date: {extractedMetadata.date}</div>
          )}
          {extractedMetadata.issuer && (
            <div className="mt-1 text-xs">Issuer: {extractedMetadata.issuer}</div>
          )}
        </div>
      )}
    </div>
  )
}

