/**
 * OCR Confidence Rule
 *
 * Enhanced OCR analysis that:
 * - Flags low confidence text regions
 * - Checks for unusual character patterns
 * - Validates field format consistency
 * - Detects potential text tampering
 */

import {
  BaseFraudRule,
  type FraudRuleContext,
  type FraudRuleResult,
  type FraudRuleCategory,
  type OCRWord,
  type OCRLine,
} from '../rule-interface'

/**
 * Configuration for OCR confidence analysis
 */
interface OCRConfidenceConfig {
  /** Overall minimum confidence threshold */
  minOverallConfidence: number
  /** Minimum confidence for individual words */
  minWordConfidence: number
  /** Maximum percentage of low-confidence words allowed */
  maxLowConfidenceWordRatio: number
  /** Confidence threshold for critical fields */
  criticalFieldMinConfidence: number
  /** Number of repeated characters that's suspicious */
  suspiciousRepeatCount: number
}

const DEFAULT_CONFIG: OCRConfidenceConfig = {
  minOverallConfidence: 60,
  minWordConfidence: 40,
  maxLowConfidenceWordRatio: 0.3,
  criticalFieldMinConfidence: 70,
  suspiciousRepeatCount: 5,
}

/**
 * Patterns for different field types with expected formats
 */
const FIELD_PATTERNS = {
  // Date patterns
  date: [
    /\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}/,
    /\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2}/,
    /(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d{1,2},?\s*\d{4}/i,
  ],
  // Currency amounts
  currency: [
    /[$\u20A6\u00A3\u20AC]\s*[\d,]+\.?\d*/,
    /[\d,]+\.?\d*\s*(?:NGN|USD|GBP|EUR)/i,
    /(?:NGN|USD|GBP|EUR)\s*[\d,]+\.?\d*/i,
  ],
  // Account numbers
  accountNumber: [/\d{10,}/, /\d{4}[\s\-]\d{4}[\s\-]\d{4}/],
  // Email
  email: [/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/],
  // Phone
  phone: [
    /\+?\d{1,3}[\s\-]?\d{3}[\s\-]?\d{3}[\s\-]?\d{4}/,
    /\(\d{3}\)\s*\d{3}[\s\-]?\d{4}/,
  ],
  // Names (basic pattern)
  name: [/[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+/],
}

/**
 * Critical fields that require higher confidence
 */
const CRITICAL_FIELD_KEYWORDS = [
  'name',
  'account',
  'balance',
  'total',
  'amount',
  'date',
  'gpa',
  'cgpa',
  'grade',
  'salary',
  'net',
  'gross',
]

/**
 * Suspicious character patterns
 */
const SUSPICIOUS_PATTERNS = [
  // Mixed scripts that shouldn't appear together
  { pattern: /[\u0400-\u04FF].*[a-zA-Z]|[a-zA-Z].*[\u0400-\u04FF]/, description: 'Mixed Cyrillic and Latin' },
  // Unusual Unicode characters
  { pattern: /[\u200B-\u200F\u2028-\u202F\uFEFF]/, description: 'Hidden Unicode characters' },
  // Homograph attacks (characters that look like Latin but aren't)
  { pattern: /[\u0430\u0435\u043E\u0440\u0441\u0443\u0445]/, description: 'Cyrillic lookalike characters' },
  // Zero-width characters
  { pattern: /[\u200C\u200D]/, description: 'Zero-width characters' },
]

/**
 * Enhanced OCR confidence analysis rule
 */
export class OCRConfidenceRule extends BaseFraudRule {
  readonly name = 'ocr_confidence_analysis'
  readonly description =
    'Analyzes OCR confidence levels, character patterns, and field format consistency'
  readonly weight = 0.65
  readonly category: FraudRuleCategory = 'document'
  readonly requiredContext: (keyof FraudRuleContext)[] = ['documentId', 'ocrResults']

  private config: OCRConfidenceConfig

  constructor(config: Partial<OCRConfidenceConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  async execute(context: FraudRuleContext): Promise<FraudRuleResult> {
    const { ocrResults } = context

    if (!ocrResults) {
      return this.createNonTriggeredResult('data_inconsistency')
    }

    const findings: string[] = []
    let maxConfidence = 0
    const evidence: Record<string, unknown> = {}

    // Check overall confidence
    const overallAnalysis = this.analyzeOverallConfidence(ocrResults.confidence)
    if (overallAnalysis.suspicious) {
      findings.push(overallAnalysis.description)
      maxConfidence = Math.max(maxConfidence, overallAnalysis.confidence)
      evidence.overallConfidence = ocrResults.confidence
    }

    // Check word-level confidence distribution
    const wordAnalysis = this.analyzeWordConfidence(ocrResults.words)
    if (wordAnalysis.suspicious) {
      findings.push(wordAnalysis.description)
      maxConfidence = Math.max(maxConfidence, wordAnalysis.confidence)
      evidence.wordConfidenceStats = wordAnalysis.stats
      evidence.lowConfidenceWords = wordAnalysis.lowConfidenceWords
    }

    // Check for low-confidence regions
    const regionAnalysis = this.analyzeLowConfidenceRegions(ocrResults.words)
    if (regionAnalysis.suspicious) {
      findings.push(regionAnalysis.description)
      maxConfidence = Math.max(maxConfidence, regionAnalysis.confidence)
      evidence.lowConfidenceRegions = regionAnalysis.regions
    }

    // Check for suspicious character patterns
    const charAnalysis = this.analyzeCharacterPatterns(ocrResults.fullText)
    if (charAnalysis.suspicious) {
      findings.push(charAnalysis.description)
      maxConfidence = Math.max(maxConfidence, charAnalysis.confidence)
      evidence.suspiciousPatterns = charAnalysis.patterns
    }

    // Check field format consistency
    const formatAnalysis = this.analyzeFieldFormats(ocrResults.fullText, ocrResults.lines)
    if (formatAnalysis.suspicious) {
      findings.push(formatAnalysis.description)
      maxConfidence = Math.max(maxConfidence, formatAnalysis.confidence)
      evidence.formatIssues = formatAnalysis.issues
    }

    // Check for repeated characters/strings
    const repeatAnalysis = this.analyzeRepeatedPatterns(ocrResults.fullText)
    if (repeatAnalysis.suspicious) {
      findings.push(repeatAnalysis.description)
      maxConfidence = Math.max(maxConfidence, repeatAnalysis.confidence)
      evidence.repeatedPatterns = repeatAnalysis.patterns
    }

    // Check critical field confidence
    const criticalAnalysis = this.analyzeCriticalFields(ocrResults.lines)
    if (criticalAnalysis.suspicious) {
      findings.push(criticalAnalysis.description)
      maxConfidence = Math.max(maxConfidence, criticalAnalysis.confidence)
      evidence.criticalFieldIssues = criticalAnalysis.issues
    }

    if (findings.length === 0) {
      return this.createNonTriggeredResult('data_inconsistency')
    }

    let severity: 'low' | 'medium' | 'high' | 'critical' = 'low'
    if (maxConfidence >= 85) severity = 'critical'
    else if (maxConfidence >= 65) severity = 'high'
    else if (maxConfidence >= 45) severity = 'medium'

    return this.createTriggeredResult('data_inconsistency', maxConfidence, {
      description: `OCR analysis issues: ${findings.join('; ')}`,
      detected: findings.join('; '),
      expected: 'Consistent OCR results with high confidence',
      evidence,
      severityRecommendation: severity,
      recommendManualReview: maxConfidence >= 55,
    })
  }

  /**
   * Analyze overall OCR confidence
   */
  private analyzeOverallConfidence(confidence: number): {
    suspicious: boolean
    confidence: number
    description: string
  } {
    if (confidence < this.config.minOverallConfidence) {
      const severityFactor = (this.config.minOverallConfidence - confidence) / 20
      return {
        suspicious: true,
        confidence: Math.min(80, 40 + severityFactor * 20),
        description: `Low overall OCR confidence (${confidence.toFixed(1)}%)`,
      }
    }

    return { suspicious: false, confidence: 0, description: '' }
  }

  /**
   * Analyze word-level confidence distribution
   */
  private analyzeWordConfidence(words: OCRWord[]): {
    suspicious: boolean
    confidence: number
    description: string
    stats: Record<string, number>
    lowConfidenceWords: string[]
  } {
    if (words.length === 0) {
      return {
        suspicious: false,
        confidence: 0,
        description: '',
        stats: {},
        lowConfidenceWords: [],
      }
    }

    const confidences = words.map((w) => w.confidence)
    const mean = confidences.reduce((a, b) => a + b, 0) / confidences.length
    const min = Math.min(...confidences)
    const max = Math.max(...confidences)
    const variance =
      confidences.reduce((sum, c) => sum + Math.pow(c - mean, 2), 0) / confidences.length
    const stdDev = Math.sqrt(variance)

    // Find low confidence words
    const lowConfidenceWords = words
      .filter((w) => w.confidence < this.config.minWordConfidence)
      .map((w) => w.text)

    const lowConfidenceRatio = lowConfidenceWords.length / words.length
    const stats = { mean, min, max, stdDev, lowConfidenceRatio, totalWords: words.length }

    // Check if too many low-confidence words
    if (lowConfidenceRatio > this.config.maxLowConfidenceWordRatio) {
      return {
        suspicious: true,
        confidence: Math.min(75, 45 + lowConfidenceRatio * 40),
        description: `${(lowConfidenceRatio * 100).toFixed(1)}% of words have low confidence`,
        stats,
        lowConfidenceWords: lowConfidenceWords.slice(0, 10), // Limit to first 10
      }
    }

    // High variance in confidence can indicate manipulation
    if (stdDev > 30) {
      return {
        suspicious: true,
        confidence: Math.min(70, 40 + (stdDev - 30)),
        description: `High variance in word confidence (std dev: ${stdDev.toFixed(1)})`,
        stats,
        lowConfidenceWords: lowConfidenceWords.slice(0, 10),
      }
    }

    return {
      suspicious: false,
      confidence: 0,
      description: '',
      stats,
      lowConfidenceWords: [],
    }
  }

  /**
   * Find regions with concentrated low confidence
   */
  private analyzeLowConfidenceRegions(words: OCRWord[]): {
    suspicious: boolean
    confidence: number
    description: string
    regions: Array<{ words: string[]; avgConfidence: number }>
  } {
    const wordsWithBounds = words.filter((w) => w.boundingBox)
    if (wordsWithBounds.length < 10) {
      return { suspicious: false, confidence: 0, description: '', regions: [] }
    }

    // Sort by Y position to find vertical regions
    const sorted = [...wordsWithBounds].sort(
      (a, b) => (a.boundingBox?.y || 0) - (b.boundingBox?.y || 0)
    )

    // Check for clusters of low-confidence words
    const regions: Array<{ words: string[]; avgConfidence: number }> = []
    let currentRegion: OCRWord[] = []

    for (const word of sorted) {
      if (word.confidence < this.config.minWordConfidence) {
        currentRegion.push(word)
      } else {
        if (currentRegion.length >= 3) {
          const avgConf =
            currentRegion.reduce((sum, w) => sum + w.confidence, 0) / currentRegion.length
          regions.push({
            words: currentRegion.map((w) => w.text),
            avgConfidence: avgConf,
          })
        }
        currentRegion = []
      }
    }

    // Check last region
    if (currentRegion.length >= 3) {
      const avgConf =
        currentRegion.reduce((sum, w) => sum + w.confidence, 0) / currentRegion.length
      regions.push({
        words: currentRegion.map((w) => w.text),
        avgConfidence: avgConf,
      })
    }

    if (regions.length > 0) {
      return {
        suspicious: true,
        confidence: Math.min(70, 45 + regions.length * 10),
        description: `${regions.length} region(s) with concentrated low-confidence text`,
        regions,
      }
    }

    return { suspicious: false, confidence: 0, description: '', regions: [] }
  }

  /**
   * Analyze text for suspicious character patterns
   */
  private analyzeCharacterPatterns(text: string): {
    suspicious: boolean
    confidence: number
    description: string
    patterns: string[]
  } {
    const foundPatterns: string[] = []
    let confidence = 0

    for (const { pattern, description } of SUSPICIOUS_PATTERNS) {
      if (pattern.test(text)) {
        foundPatterns.push(description)
        confidence = Math.max(confidence, 70)
      }
    }

    // Check for unusual character repetition (e.g., "aaaaaaa")
    const repetitionMatch = text.match(/(.)\1{4,}/g)
    if (repetitionMatch && repetitionMatch.length > 0) {
      const nonSpaceRepetitions = repetitionMatch.filter((m) => m.trim().length > 0)
      if (nonSpaceRepetitions.length > 0) {
        foundPatterns.push(`Unusual character repetition: ${nonSpaceRepetitions.join(', ')}`)
        confidence = Math.max(confidence, 50)
      }
    }

    // Check for control characters
    if (/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(text)) {
      foundPatterns.push('Control characters detected')
      confidence = Math.max(confidence, 60)
    }

    if (foundPatterns.length > 0) {
      return {
        suspicious: true,
        confidence,
        description: `Suspicious character patterns: ${foundPatterns.join(', ')}`,
        patterns: foundPatterns,
      }
    }

    return { suspicious: false, confidence: 0, description: '', patterns: [] }
  }

  /**
   * Analyze field format consistency
   */
  private analyzeFieldFormats(
    text: string,
    _lines: OCRLine[]
  ): {
    suspicious: boolean
    confidence: number
    description: string
    issues: string[]
  } {
    const issues: string[] = []
    let confidence = 0

    // Check for multiple different date formats (inconsistency)
    const dateFormats: string[] = []
    for (const pattern of FIELD_PATTERNS.date) {
      const matches = text.match(pattern)
      if (matches) {
        dateFormats.push(matches[0])
      }
    }

    if (dateFormats.length > 2) {
      // Check if formats are inconsistent
      const hasSlash = dateFormats.some((d) => d.includes('/'))
      const hasDash = dateFormats.some((d) => d.includes('-'))
      const hasDot = dateFormats.some((d) => d.includes('.'))
      const mixedCount = [hasSlash, hasDash, hasDot].filter(Boolean).length

      if (mixedCount > 1) {
        issues.push('Inconsistent date formats in document')
        confidence = Math.max(confidence, 45)
      }
    }

    // Check for currency format inconsistency
    const currencies = text.match(/[$\u20A6\u00A3\u20AC]|NGN|USD|GBP|EUR/gi)
    if (currencies) {
      const uniqueCurrencies = Array.from(new Set(currencies.map((c) => c.toUpperCase())))
      if (uniqueCurrencies.length > 1) {
        issues.push(`Multiple currencies found: ${uniqueCurrencies.join(', ')}`)
        confidence = Math.max(confidence, 40)
      }
    }

    // Check for number format inconsistency (commas vs. periods)
    const hasCommaDecimal = /\d{1,3}\.\d{3},\d{2}/.test(text) // European style
    const hasPeriodDecimal = /\d{1,3},\d{3}\.\d{2}/.test(text) // US style
    if (hasCommaDecimal && hasPeriodDecimal) {
      issues.push('Mixed number formats (European and US style)')
      confidence = Math.max(confidence, 50)
    }

    if (issues.length > 0) {
      return {
        suspicious: true,
        confidence,
        description: `Format inconsistencies: ${issues.join('; ')}`,
        issues,
      }
    }

    return { suspicious: false, confidence: 0, description: '', issues: [] }
  }

  /**
   * Analyze for suspicious repeated patterns
   */
  private analyzeRepeatedPatterns(text: string): {
    suspicious: boolean
    confidence: number
    description: string
    patterns: string[]
  } {
    const patterns: string[] = []
    let confidence = 0

    // Check for repeated lines or phrases
    const lines = text.split('\n').filter((l) => l.trim().length > 10)
    const lineCounts = new Map<string, number>()

    for (const line of lines) {
      const normalized = line.trim().toLowerCase()
      lineCounts.set(normalized, (lineCounts.get(normalized) || 0) + 1)
    }

    const duplicates = Array.from(lineCounts.entries()).filter(([, count]) => count >= 3)
    if (duplicates.length > 0) {
      patterns.push(`${duplicates.length} repeated line(s)`)
      confidence = Math.max(confidence, 40)
    }

    // Check for repeated numbers (potential copy-paste)
    const numbers = text.match(/\d{4,}/g)
    if (numbers) {
      const numCounts = new Map<string, number>()
      for (const num of numbers) {
        numCounts.set(num, (numCounts.get(num) || 0) + 1)
      }

      const repeatedNums = Array.from(numCounts.entries()).filter(
        ([num, count]) => count >= 3 && num.length >= 6
      )
      if (repeatedNums.length > 0) {
        patterns.push(`${repeatedNums.length} repeated long number(s)`)
        confidence = Math.max(confidence, 45)
      }
    }

    if (patterns.length > 0) {
      return {
        suspicious: true,
        confidence,
        description: `Suspicious repetition: ${patterns.join('; ')}`,
        patterns,
      }
    }

    return { suspicious: false, confidence: 0, description: '', patterns: [] }
  }

  /**
   * Analyze confidence of critical fields
   */
  private analyzeCriticalFields(lines: OCRLine[]): {
    suspicious: boolean
    confidence: number
    description: string
    issues: string[]
  } {
    const issues: string[] = []
    let confidence = 0

    for (const line of lines) {
      const lowerText = line.text.toLowerCase()

      // Check if this line contains a critical field
      const isCritical = CRITICAL_FIELD_KEYWORDS.some((keyword) => lowerText.includes(keyword))

      if (isCritical && line.confidence < this.config.criticalFieldMinConfidence) {
        issues.push(
          `Critical field "${line.text.substring(0, 30)}..." has low confidence (${line.confidence.toFixed(1)}%)`
        )
        confidence = Math.max(confidence, 55)
      }

      // Also check individual words in critical lines
      if (isCritical) {
        const lowConfWords = line.words.filter(
          (w) => w.confidence < this.config.minWordConfidence
        )
        if (lowConfWords.length > line.words.length * 0.5) {
          issues.push(`Critical line has majority low-confidence words`)
          confidence = Math.max(confidence, 60)
        }
      }
    }

    if (issues.length > 0) {
      return {
        suspicious: true,
        confidence: Math.min(75, confidence),
        description: `Critical field issues: ${issues.slice(0, 3).join('; ')}`,
        issues: issues.slice(0, 5),
      }
    }

    return { suspicious: false, confidence: 0, description: '', issues: [] }
  }
}
