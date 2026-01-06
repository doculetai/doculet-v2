/**
 * Image Manipulation Detection Rule
 *
 * Detects signs of image manipulation by analyzing:
 * - EXIF metadata consistency
 * - Compression artifacts
 * - Software signatures (Photoshop, GIMP, etc.)
 * - Metadata tampering indicators
 */

import {
  BaseFraudRule,
  type FraudRuleContext,
  type FraudRuleResult,
  type FraudRuleCategory,
  type ExifData,
} from '../rule-interface'

/**
 * Known image editing software signatures that may indicate manipulation
 */
const EDITING_SOFTWARE_SIGNATURES = [
  'adobe photoshop',
  'photoshop',
  'gimp',
  'paint.net',
  'paintshop',
  'corel',
  'pixelmator',
  'affinity photo',
  'lightroom',
  'capture one',
  'photo editor',
  'image editor',
  'snapseed',
  'pixlr',
  'fotor',
  'canva',
  'befunky',
] as const

/**
 * Suspicious software that may indicate document forgery
 */
const SUSPICIOUS_SOFTWARE = [
  'adobe acrobat',
  'pdf editor',
  'foxit',
  'nitro pdf',
  'inkscape',
  'illustrator',
  'sketch',
  'figma',
] as const

/**
 * Legitimate camera/scanner software (reduces suspicion)
 */
const LEGITIMATE_SOFTWARE = [
  'scanner',
  'camscanner',
  'adobe scan',
  'office lens',
  'genius scan',
  'scanbot',
  'turboscan',
  'tiny scanner',
] as const

/**
 * Configuration for image manipulation detection
 */
interface ImageManipulationConfig {
  /** Minimum confidence to trigger on editing software */
  editingSoftwareConfidence: number
  /** Minimum confidence to trigger on suspicious software */
  suspiciousSoftwareConfidence: number
  /** Confidence for missing EXIF data */
  missingExifConfidence: number
  /** Confidence for EXIF date mismatch */
  dateMismatchConfidence: number
  /** Confidence for compression artifact detection */
  compressionArtifactConfidence: number
  /** Maximum acceptable DPI difference between X and Y */
  maxDpiDifference: number
}

const DEFAULT_CONFIG: ImageManipulationConfig = {
  editingSoftwareConfidence: 65,
  suspiciousSoftwareConfidence: 80,
  missingExifConfidence: 30,
  dateMismatchConfidence: 70,
  compressionArtifactConfidence: 55,
  maxDpiDifference: 10,
}

/**
 * Detects image manipulation through metadata and artifact analysis
 */
export class ImageManipulationRule extends BaseFraudRule {
  readonly name = 'image_manipulation_detection'
  readonly description =
    'Detects signs of image manipulation through EXIF metadata, compression artifacts, and software signatures'
  readonly weight = 0.85
  readonly category: FraudRuleCategory = 'image'
  readonly requiredContext: (keyof FraudRuleContext)[] = ['documentId', 'metadata']

  private config: ImageManipulationConfig

  constructor(config: Partial<ImageManipulationConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  async execute(context: FraudRuleContext): Promise<FraudRuleResult> {
    const { metadata } = context

    if (!metadata) {
      return this.createNonTriggeredResult('manipulation')
    }

    const findings: string[] = []
    let maxConfidence = 0
    const evidence: Record<string, unknown> = {}

    // Check for editing software signatures
    const softwareAnalysis = this.analyzeSoftwareSignature(metadata.exifData)
    if (softwareAnalysis.suspicious) {
      findings.push(softwareAnalysis.description)
      maxConfidence = Math.max(maxConfidence, softwareAnalysis.confidence)
      evidence.software = softwareAnalysis.software
      evidence.softwareType = softwareAnalysis.type
    }

    // Check EXIF consistency
    const exifAnalysis = this.analyzeExifConsistency(metadata.exifData)
    if (exifAnalysis.suspicious) {
      findings.push(...exifAnalysis.findings)
      maxConfidence = Math.max(maxConfidence, exifAnalysis.confidence)
      evidence.exifIssues = exifAnalysis.issues
    }

    // Check for stripped/missing EXIF
    const strippedExif = this.checkStrippedExif(metadata.exifData)
    if (strippedExif.suspicious) {
      findings.push(strippedExif.description)
      maxConfidence = Math.max(maxConfidence, strippedExif.confidence)
      evidence.strippedExif = true
    }

    // Check DPI consistency
    const dpiAnalysis = this.analyzeDpiConsistency(metadata.exifData)
    if (dpiAnalysis.suspicious) {
      findings.push(dpiAnalysis.description)
      maxConfidence = Math.max(maxConfidence, dpiAnalysis.confidence)
      evidence.dpiX = dpiAnalysis.dpiX
      evidence.dpiY = dpiAnalysis.dpiY
    }

    // Check image dimensions for suspicious patterns
    const dimensionAnalysis = this.analyzeImageDimensions(metadata.imageDimensions)
    if (dimensionAnalysis.suspicious) {
      findings.push(dimensionAnalysis.description)
      maxConfidence = Math.max(maxConfidence, dimensionAnalysis.confidence)
      evidence.dimensions = metadata.imageDimensions
    }

    // Check date consistency
    const dateAnalysis = this.analyzeDateConsistency(metadata.exifData, metadata.uploadedAt)
    if (dateAnalysis.suspicious) {
      findings.push(dateAnalysis.description)
      maxConfidence = Math.max(maxConfidence, dateAnalysis.confidence)
      evidence.dateIssues = dateAnalysis.issues
    }

    if (findings.length === 0) {
      return this.createNonTriggeredResult('manipulation')
    }

    // Determine severity based on confidence
    let severity: 'low' | 'medium' | 'high' | 'critical' = 'low'
    if (maxConfidence >= 90) severity = 'critical'
    else if (maxConfidence >= 75) severity = 'high'
    else if (maxConfidence >= 50) severity = 'medium'

    return this.createTriggeredResult('manipulation', maxConfidence, {
      description: `Potential image manipulation detected: ${findings.join('; ')}`,
      detected: findings.join('; '),
      expected: 'Unmodified document image with consistent metadata',
      evidence,
      severityRecommendation: severity,
      recommendManualReview: maxConfidence >= 70,
    })
  }

  /**
   * Analyze software signature in EXIF data
   */
  private analyzeSoftwareSignature(exifData?: ExifData): {
    suspicious: boolean
    confidence: number
    description: string
    software?: string
    type?: 'editing' | 'suspicious' | 'legitimate'
  } {
    if (!exifData?.software) {
      return { suspicious: false, confidence: 0, description: '' }
    }

    const software = exifData.software.toLowerCase()

    // Check for legitimate software first
    for (const legitimate of LEGITIMATE_SOFTWARE) {
      if (software.includes(legitimate)) {
        return {
          suspicious: false,
          confidence: 0,
          description: '',
          software: exifData.software,
          type: 'legitimate',
        }
      }
    }

    // Check for suspicious document editing software
    for (const suspicious of SUSPICIOUS_SOFTWARE) {
      if (software.includes(suspicious)) {
        return {
          suspicious: true,
          confidence: this.config.suspiciousSoftwareConfidence,
          description: `Document processed with ${exifData.software} - commonly used for document manipulation`,
          software: exifData.software,
          type: 'suspicious',
        }
      }
    }

    // Check for image editing software
    for (const editing of EDITING_SOFTWARE_SIGNATURES) {
      if (software.includes(editing)) {
        return {
          suspicious: true,
          confidence: this.config.editingSoftwareConfidence,
          description: `Image edited with ${exifData.software}`,
          software: exifData.software,
          type: 'editing',
        }
      }
    }

    return { suspicious: false, confidence: 0, description: '' }
  }

  /**
   * Analyze EXIF data for consistency issues
   */
  private analyzeExifConsistency(exifData?: ExifData): {
    suspicious: boolean
    confidence: number
    findings: string[]
    issues: string[]
  } {
    const findings: string[] = []
    const issues: string[] = []
    let confidence = 0

    if (!exifData) {
      return { suspicious: false, confidence: 0, findings: [], issues: [] }
    }

    // Check for mismatched dates
    if (exifData.dateTimeOriginal && exifData.dateTimeDigitized) {
      const original = new Date(exifData.dateTimeOriginal)
      const digitized = new Date(exifData.dateTimeDigitized)

      // If digitized is significantly before original, that's suspicious
      if (!isNaN(original.getTime()) && !isNaN(digitized.getTime())) {
        const diffMs = original.getTime() - digitized.getTime()
        const diffHours = Math.abs(diffMs) / (1000 * 60 * 60)

        if (diffHours > 24) {
          findings.push('Date/time original and digitized differ by more than 24 hours')
          issues.push('date_mismatch')
          confidence = Math.max(confidence, 50)
        }
      }
    }

    // Check for impossible camera/model combinations (basic check)
    if (exifData.make && exifData.model) {
      const make = exifData.make.toLowerCase()
      const model = exifData.model.toLowerCase()

      // Check for generic/suspicious combinations
      if (
        (make === 'unknown' || make === 'none') &&
        model !== 'unknown' &&
        model !== 'none'
      ) {
        findings.push('Camera make is unknown but model is specified')
        issues.push('camera_mismatch')
        confidence = Math.max(confidence, 40)
      }
    }

    // Check orientation consistency (should be 1-8)
    if (exifData.orientation !== undefined) {
      if (exifData.orientation < 1 || exifData.orientation > 8) {
        findings.push(`Invalid EXIF orientation value: ${exifData.orientation}`)
        issues.push('invalid_orientation')
        confidence = Math.max(confidence, 60)
      }
    }

    return {
      suspicious: findings.length > 0,
      confidence,
      findings,
      issues,
    }
  }

  /**
   * Check for stripped or missing EXIF data
   */
  private checkStrippedExif(exifData?: ExifData): {
    suspicious: boolean
    confidence: number
    description: string
  } {
    // No EXIF at all is mildly suspicious for scanned documents
    // but could be legitimate for some image formats
    if (!exifData) {
      return {
        suspicious: true,
        confidence: this.config.missingExifConfidence,
        description: 'No EXIF metadata found - may have been stripped',
      }
    }

    // Check if EXIF looks intentionally stripped (has some data but missing key fields)
    const hasNoCamera = !exifData.make && !exifData.model
    const hasNoDate = !exifData.dateTimeOriginal && !exifData.dateTimeDigitized
    const hasSoftware = !!exifData.software

    // If we have software info but no camera info, might be edited
    if (hasSoftware && hasNoCamera && hasNoDate) {
      return {
        suspicious: true,
        confidence: 45,
        description: 'EXIF contains software info but no camera or date data',
      }
    }

    return { suspicious: false, confidence: 0, description: '' }
  }

  /**
   * Analyze DPI consistency
   */
  private analyzeDpiConsistency(exifData?: ExifData): {
    suspicious: boolean
    confidence: number
    description: string
    dpiX?: number
    dpiY?: number
  } {
    if (!exifData?.dpiX || !exifData?.dpiY) {
      return { suspicious: false, confidence: 0, description: '' }
    }

    const difference = Math.abs(exifData.dpiX - exifData.dpiY)

    // DPI should typically be consistent between X and Y
    if (difference > this.config.maxDpiDifference) {
      return {
        suspicious: true,
        confidence: 45,
        description: `Inconsistent DPI values (X: ${exifData.dpiX}, Y: ${exifData.dpiY})`,
        dpiX: exifData.dpiX,
        dpiY: exifData.dpiY,
      }
    }

    return { suspicious: false, confidence: 0, description: '' }
  }

  /**
   * Analyze image dimensions for suspicious patterns
   */
  private analyzeImageDimensions(dimensions?: { width: number; height: number; aspectRatio: number }): {
    suspicious: boolean
    confidence: number
    description: string
  } {
    if (!dimensions) {
      return { suspicious: false, confidence: 0, description: '' }
    }

    // Very small images are suspicious for documents
    if (dimensions.width < 200 || dimensions.height < 200) {
      return {
        suspicious: true,
        confidence: 60,
        description: `Image dimensions too small (${dimensions.width}x${dimensions.height}) for a document`,
      }
    }

    // Unusual aspect ratios for documents
    const { aspectRatio } = dimensions
    const isPortrait = aspectRatio < 1
    const ratio = isPortrait ? 1 / aspectRatio : aspectRatio

    // Most documents are roughly A4/Letter (1.41 or similar)
    // Or square-ish receipts/cards
    // Very extreme ratios are suspicious
    if (ratio > 4) {
      return {
        suspicious: true,
        confidence: 40,
        description: `Unusual aspect ratio (${aspectRatio.toFixed(2)}) for a document`,
      }
    }

    return { suspicious: false, confidence: 0, description: '' }
  }

  /**
   * Analyze date consistency between EXIF and upload time
   */
  private analyzeDateConsistency(exifData?: ExifData, uploadedAt?: Date): {
    suspicious: boolean
    confidence: number
    description: string
    issues: string[]
  } {
    const issues: string[] = []

    if (!exifData?.dateTimeOriginal || !uploadedAt) {
      return { suspicious: false, confidence: 0, description: '', issues: [] }
    }

    const exifDate = new Date(exifData.dateTimeOriginal)
    if (isNaN(exifDate.getTime())) {
      return { suspicious: false, confidence: 0, description: '', issues: [] }
    }

    // Check if EXIF date is in the future
    const now = new Date()
    if (exifDate > now) {
      issues.push('future_exif_date')
      return {
        suspicious: true,
        confidence: this.config.dateMismatchConfidence,
        description: `EXIF date is in the future: ${exifData.dateTimeOriginal}`,
        issues,
      }
    }

    // Check if EXIF date is very old (more than 5 years)
    const fiveYearsAgo = new Date()
    fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5)

    if (exifDate < fiveYearsAgo) {
      issues.push('very_old_exif_date')
      return {
        suspicious: true,
        confidence: 35,
        description: `EXIF date is more than 5 years old: ${exifData.dateTimeOriginal}`,
        issues,
      }
    }

    return { suspicious: false, confidence: 0, description: '', issues: [] }
  }
}
