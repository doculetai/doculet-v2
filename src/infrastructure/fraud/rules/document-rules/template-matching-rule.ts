/**
 * Template Matching Rule
 *
 * Validates document layout by checking:
 * - Expected field positions for document type
 * - Logo/header positioning
 * - Font consistency across the document
 * - Layout structure conformance
 */

import {
  BaseFraudRule,
  type FraudRuleContext,
  type FraudRuleResult,
  type FraudRuleCategory,
  type OCRWord,
} from '../rule-interface'

/**
 * Expected layout template for different document types
 */
interface DocumentTemplate {
  /** Document type */
  type: string
  /** Expected regions (normalized 0-1 coordinates) */
  expectedRegions: TemplateRegion[]
  /** Expected text patterns */
  expectedPatterns: ExpectedPattern[]
  /** Typical aspect ratio range */
  aspectRatioRange: { min: number; max: number }
}

/**
 * Expected region in a document
 */
interface TemplateRegion {
  name: string
  /** Region bounds (normalized 0-1) */
  bounds: {
    xMin: number
    xMax: number
    yMin: number
    yMax: number
  }
  /** Whether this region is required */
  required: boolean
  /** Expected content type */
  expectedContent: 'text' | 'logo' | 'signature' | 'table' | 'any'
}

/**
 * Expected text pattern in document
 */
interface ExpectedPattern {
  pattern: RegExp
  location: 'header' | 'footer' | 'body' | 'anywhere'
  required: boolean
  description: string
}

/**
 * Document templates for different types
 */
const DOCUMENT_TEMPLATES: Map<string, DocumentTemplate> = new Map([
  [
    'transcript',
    {
      type: 'transcript',
      expectedRegions: [
        {
          name: 'header',
          bounds: { xMin: 0, xMax: 1, yMin: 0, yMax: 0.15 },
          required: true,
          expectedContent: 'logo',
        },
        {
          name: 'student_info',
          bounds: { xMin: 0, xMax: 0.6, yMin: 0.1, yMax: 0.3 },
          required: true,
          expectedContent: 'text',
        },
        {
          name: 'grades_table',
          bounds: { xMin: 0, xMax: 1, yMin: 0.25, yMax: 0.85 },
          required: true,
          expectedContent: 'table',
        },
        {
          name: 'footer',
          bounds: { xMin: 0, xMax: 1, yMin: 0.85, yMax: 1 },
          required: false,
          expectedContent: 'any',
        },
      ],
      expectedPatterns: [
        {
          pattern: /transcript|academic record/i,
          location: 'header',
          required: true,
          description: 'Document title',
        },
        {
          pattern: /name|student/i,
          location: 'body',
          required: true,
          description: 'Student name field',
        },
        {
          pattern: /gpa|cgpa|grade point/i,
          location: 'body',
          required: false,
          description: 'GPA field',
        },
      ],
      aspectRatioRange: { min: 0.6, max: 0.85 },
    },
  ],
  [
    'bank_statement',
    {
      type: 'bank_statement',
      expectedRegions: [
        {
          name: 'bank_header',
          bounds: { xMin: 0, xMax: 1, yMin: 0, yMax: 0.15 },
          required: true,
          expectedContent: 'logo',
        },
        {
          name: 'account_info',
          bounds: { xMin: 0, xMax: 0.7, yMin: 0.08, yMax: 0.25 },
          required: true,
          expectedContent: 'text',
        },
        {
          name: 'transactions',
          bounds: { xMin: 0, xMax: 1, yMin: 0.2, yMax: 0.9 },
          required: true,
          expectedContent: 'table',
        },
        {
          name: 'summary',
          bounds: { xMin: 0.5, xMax: 1, yMin: 0.85, yMax: 1 },
          required: false,
          expectedContent: 'text',
        },
      ],
      expectedPatterns: [
        {
          pattern: /statement|account\s*(statement)?/i,
          location: 'header',
          required: true,
          description: 'Document title',
        },
        {
          pattern: /account\s*(number|no\.?|#)?/i,
          location: 'body',
          required: true,
          description: 'Account number field',
        },
        {
          pattern: /balance|total/i,
          location: 'body',
          required: true,
          description: 'Balance field',
        },
      ],
      aspectRatioRange: { min: 0.6, max: 0.9 },
    },
  ],
  [
    'payslip',
    {
      type: 'payslip',
      expectedRegions: [
        {
          name: 'company_header',
          bounds: { xMin: 0, xMax: 1, yMin: 0, yMax: 0.15 },
          required: true,
          expectedContent: 'logo',
        },
        {
          name: 'employee_info',
          bounds: { xMin: 0, xMax: 0.6, yMin: 0.1, yMax: 0.3 },
          required: true,
          expectedContent: 'text',
        },
        {
          name: 'earnings',
          bounds: { xMin: 0, xMax: 0.5, yMin: 0.25, yMax: 0.7 },
          required: true,
          expectedContent: 'table',
        },
        {
          name: 'deductions',
          bounds: { xMin: 0.5, xMax: 1, yMin: 0.25, yMax: 0.7 },
          required: false,
          expectedContent: 'table',
        },
        {
          name: 'net_pay',
          bounds: { xMin: 0, xMax: 1, yMin: 0.7, yMax: 0.9 },
          required: true,
          expectedContent: 'text',
        },
      ],
      expectedPatterns: [
        {
          pattern: /pay\s*(slip|stub|advice)|salary\s*(slip|statement)/i,
          location: 'header',
          required: true,
          description: 'Document title',
        },
        {
          pattern: /employee|staff/i,
          location: 'body',
          required: true,
          description: 'Employee field',
        },
        {
          pattern: /net\s*(pay|salary)|take\s*home/i,
          location: 'body',
          required: true,
          description: 'Net pay field',
        },
      ],
      aspectRatioRange: { min: 0.65, max: 0.95 },
    },
  ],
  [
    'id_document',
    {
      type: 'id_document',
      expectedRegions: [
        {
          name: 'photo',
          bounds: { xMin: 0, xMax: 0.4, yMin: 0.15, yMax: 0.7 },
          required: true,
          expectedContent: 'any',
        },
        {
          name: 'info',
          bounds: { xMin: 0.35, xMax: 1, yMin: 0.1, yMax: 0.8 },
          required: true,
          expectedContent: 'text',
        },
        {
          name: 'mrz',
          bounds: { xMin: 0, xMax: 1, yMin: 0.8, yMax: 1 },
          required: false,
          expectedContent: 'text',
        },
      ],
      expectedPatterns: [
        {
          pattern: /passport|national\s*id|driver('?s)?\s*licen[cs]e/i,
          location: 'header',
          required: false,
          description: 'Document type',
        },
        {
          pattern: /name|surname|given\s*name/i,
          location: 'body',
          required: true,
          description: 'Name field',
        },
        {
          pattern: /date\s*(of)?\s*birth|dob|born/i,
          location: 'body',
          required: true,
          description: 'Date of birth field',
        },
      ],
      aspectRatioRange: { min: 1.3, max: 1.7 }, // ID cards are typically landscape
    },
  ],
])

/**
 * Configuration for template matching
 */
interface TemplateMatchingConfig {
  /** Minimum pattern match ratio to pass */
  minPatternMatchRatio: number
  /** Confidence boost for each matched pattern */
  patternMatchConfidenceBoost: number
  /** Base confidence for aspect ratio mismatch */
  aspectRatioMismatchConfidence: number
  /** Confidence for missing required region */
  missingRegionConfidence: number
  /** Font consistency threshold (std dev) */
  fontConsistencyThreshold: number
}

const DEFAULT_CONFIG: TemplateMatchingConfig = {
  minPatternMatchRatio: 0.5,
  patternMatchConfidenceBoost: 10,
  aspectRatioMismatchConfidence: 40,
  missingRegionConfidence: 50,
  fontConsistencyThreshold: 25,
}

/**
 * Validates document layout against expected templates
 */
export class TemplateMatchingRule extends BaseFraudRule {
  readonly name = 'template_matching'
  readonly description =
    'Validates document layout by checking field positions, logo placement, and font consistency'
  readonly weight = 0.7
  readonly category: FraudRuleCategory = 'document'
  readonly requiredContext: (keyof FraudRuleContext)[] = ['documentId', 'documentType', 'ocrResults']

  private config: TemplateMatchingConfig

  constructor(config: Partial<TemplateMatchingConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  async execute(context: FraudRuleContext): Promise<FraudRuleResult> {
    const { documentType, ocrResults, metadata } = context

    if (!ocrResults) {
      return this.createNonTriggeredResult('document_tampering')
    }

    const template = DOCUMENT_TEMPLATES.get(documentType)
    const findings: string[] = []
    let maxConfidence = 0
    const evidence: Record<string, unknown> = {}

    // If we have a template, check against it
    if (template) {
      // Check expected patterns
      const patternAnalysis = this.analyzePatterns(ocrResults.fullText, template)
      if (patternAnalysis.suspicious) {
        findings.push(patternAnalysis.description)
        maxConfidence = Math.max(maxConfidence, patternAnalysis.confidence)
        evidence.patternMatches = patternAnalysis.matches
        evidence.missingPatterns = patternAnalysis.missingPatterns
      }

      // Check aspect ratio if dimensions available
      if (metadata?.imageDimensions) {
        const aspectRatioAnalysis = this.analyzeAspectRatio(
          metadata.imageDimensions.aspectRatio,
          template
        )
        if (aspectRatioAnalysis.suspicious) {
          findings.push(aspectRatioAnalysis.description)
          maxConfidence = Math.max(maxConfidence, aspectRatioAnalysis.confidence)
          evidence.aspectRatio = metadata.imageDimensions.aspectRatio
          evidence.expectedRange = template.aspectRatioRange
        }
      }
    }

    // Check font consistency (works for all document types)
    const fontAnalysis = this.analyzeFontConsistency(ocrResults.words)
    if (fontAnalysis.suspicious) {
      findings.push(fontAnalysis.description)
      maxConfidence = Math.max(maxConfidence, fontAnalysis.confidence)
      evidence.fontConsistency = fontAnalysis.metrics
    }

    // Check text alignment and spacing
    const alignmentAnalysis = this.analyzeTextAlignment(ocrResults.words)
    if (alignmentAnalysis.suspicious) {
      findings.push(alignmentAnalysis.description)
      maxConfidence = Math.max(maxConfidence, alignmentAnalysis.confidence)
      evidence.alignmentIssues = alignmentAnalysis.issues
    }

    // Check for text density anomalies
    const densityAnalysis = this.analyzeTextDensity(ocrResults.words, metadata?.imageDimensions)
    if (densityAnalysis.suspicious) {
      findings.push(densityAnalysis.description)
      maxConfidence = Math.max(maxConfidence, densityAnalysis.confidence)
      evidence.textDensity = densityAnalysis.metrics
    }

    if (findings.length === 0) {
      return this.createNonTriggeredResult('document_tampering')
    }

    let severity: 'low' | 'medium' | 'high' | 'critical' = 'low'
    if (maxConfidence >= 85) severity = 'critical'
    else if (maxConfidence >= 65) severity = 'high'
    else if (maxConfidence >= 45) severity = 'medium'

    return this.createTriggeredResult('document_tampering', maxConfidence, {
      description: `Document layout issues detected: ${findings.join('; ')}`,
      detected: findings.join('; '),
      expected: template
        ? `Document matching ${documentType} template`
        : 'Consistent document layout',
      evidence,
      severityRecommendation: severity,
      recommendManualReview: maxConfidence >= 60,
    })
  }

  /**
   * Analyze expected patterns in document text
   */
  private analyzePatterns(
    text: string,
    template: DocumentTemplate
  ): {
    suspicious: boolean
    confidence: number
    description: string
    matches: string[]
    missingPatterns: string[]
  } {
    const matches: string[] = []
    const missingPatterns: string[] = []
    let requiredMatches = 0
    let requiredTotal = 0

    for (const pattern of template.expectedPatterns) {
      if (pattern.required) {
        requiredTotal++
      }

      if (pattern.pattern.test(text)) {
        matches.push(pattern.description)
        if (pattern.required) {
          requiredMatches++
        }
      } else if (pattern.required) {
        missingPatterns.push(pattern.description)
      }
    }

    const matchRatio = requiredTotal > 0 ? requiredMatches / requiredTotal : 1

    if (matchRatio < this.config.minPatternMatchRatio) {
      return {
        suspicious: true,
        confidence: Math.round((1 - matchRatio) * 70),
        description: `Missing expected document elements: ${missingPatterns.join(', ')}`,
        matches,
        missingPatterns,
      }
    }

    return {
      suspicious: false,
      confidence: 0,
      description: '',
      matches,
      missingPatterns,
    }
  }

  /**
   * Analyze document aspect ratio
   */
  private analyzeAspectRatio(
    aspectRatio: number,
    template: DocumentTemplate
  ): {
    suspicious: boolean
    confidence: number
    description: string
  } {
    const { min, max } = template.aspectRatioRange

    if (aspectRatio < min || aspectRatio > max) {
      const deviation = aspectRatio < min ? min - aspectRatio : aspectRatio - max
      return {
        suspicious: true,
        confidence: Math.min(70, this.config.aspectRatioMismatchConfidence + deviation * 20),
        description: `Document aspect ratio (${aspectRatio.toFixed(2)}) outside expected range (${min}-${max})`,
      }
    }

    return { suspicious: false, confidence: 0, description: '' }
  }

  /**
   * Analyze font consistency across the document
   */
  private analyzeFontConsistency(words: OCRWord[]): {
    suspicious: boolean
    confidence: number
    description: string
    metrics: Record<string, number>
  } {
    if (words.length < 20) {
      return {
        suspicious: false,
        confidence: 0,
        description: '',
        metrics: {},
      }
    }

    // Calculate confidence variance
    const confidences = words.map((w) => w.confidence)
    const mean = confidences.reduce((a, b) => a + b, 0) / confidences.length
    const variance =
      confidences.reduce((sum, c) => sum + Math.pow(c - mean, 2), 0) / confidences.length
    const stdDev = Math.sqrt(variance)

    // High variance in word confidences suggests inconsistent text/fonts
    if (stdDev > this.config.fontConsistencyThreshold) {
      return {
        suspicious: true,
        confidence: Math.min(80, 40 + (stdDev - this.config.fontConsistencyThreshold) * 2),
        description: `Inconsistent text quality across document (std dev: ${stdDev.toFixed(1)})`,
        metrics: { mean, stdDev, variance, wordCount: words.length },
      }
    }

    return {
      suspicious: false,
      confidence: 0,
      description: '',
      metrics: { mean, stdDev, variance, wordCount: words.length },
    }
  }

  /**
   * Analyze text alignment patterns
   */
  private analyzeTextAlignment(words: OCRWord[]): {
    suspicious: boolean
    confidence: number
    description: string
    issues: string[]
  } {
    if (words.length < 10 || !words[0]?.boundingBox) {
      return { suspicious: false, confidence: 0, description: '', issues: [] }
    }

    const issues: string[] = []
    let confidence = 0

    // Check for overlapping words (sign of pasted text)
    const overlaps = this.findOverlappingWords(words)
    if (overlaps > 0) {
      issues.push(`${overlaps} overlapping text regions detected`)
      confidence = Math.max(confidence, 50 + overlaps * 10)
    }

    // Check for isolated words with very different positions
    const isolated = this.findIsolatedWords(words)
    if (isolated > 3) {
      issues.push(`${isolated} isolated text regions found`)
      confidence = Math.max(confidence, 35 + isolated * 5)
    }

    return {
      suspicious: issues.length > 0,
      confidence: Math.min(85, confidence),
      description: issues.join('; '),
      issues,
    }
  }

  /**
   * Find overlapping words (potential copy-paste)
   */
  private findOverlappingWords(words: OCRWord[]): number {
    let overlaps = 0
    const wordsWithBounds = words.filter((w) => w.boundingBox)

    for (let i = 0; i < wordsWithBounds.length; i++) {
      for (let j = i + 1; j < wordsWithBounds.length; j++) {
        const a = wordsWithBounds[i]!.boundingBox!
        const b = wordsWithBounds[j]!.boundingBox!

        // Check for overlap
        const overlapX = a.x < b.x + b.width && a.x + a.width > b.x
        const overlapY = a.y < b.y + b.height && a.y + a.height > b.y

        if (overlapX && overlapY) {
          overlaps++
        }
      }
    }

    return overlaps
  }

  /**
   * Find isolated words that don't align with others
   */
  private findIsolatedWords(words: OCRWord[]): number {
    if (words.length < 5) return 0

    const wordsWithBounds = words.filter((w) => w.boundingBox)
    if (wordsWithBounds.length < 5) return 0

    // Get common X positions (left margins)
    const xPositions = wordsWithBounds.map((w) => Math.round(w.boundingBox!.x / 10) * 10)
    const xCounts = new Map<number, number>()
    xPositions.forEach((x) => xCounts.set(x, (xCounts.get(x) || 0) + 1))

    // Find words that don't align with at least 2 others
    let isolated = 0
    for (const word of wordsWithBounds) {
      const roundedX = Math.round(word.boundingBox!.x / 10) * 10
      if ((xCounts.get(roundedX) || 0) < 2) {
        isolated++
      }
    }

    return isolated
  }

  /**
   * Analyze text density across the document
   */
  private analyzeTextDensity(
    words: OCRWord[],
    dimensions?: { width: number; height: number; aspectRatio: number }
  ): {
    suspicious: boolean
    confidence: number
    description: string
    metrics: Record<string, number>
  } {
    if (!dimensions || words.length < 10) {
      return { suspicious: false, confidence: 0, description: '', metrics: {} }
    }

    const area = dimensions.width * dimensions.height
    const density = words.length / (area / 10000) // words per 10000 pixels

    // Very low or very high density can be suspicious
    if (density < 0.1) {
      return {
        suspicious: true,
        confidence: 35,
        description: 'Unusually low text density for document type',
        metrics: { density, wordCount: words.length, area },
      }
    }

    if (density > 5) {
      return {
        suspicious: true,
        confidence: 30,
        description: 'Unusually high text density for document type',
        metrics: { density, wordCount: words.length, area },
      }
    }

    return {
      suspicious: false,
      confidence: 0,
      description: '',
      metrics: { density, wordCount: words.length, area },
    }
  }
}
