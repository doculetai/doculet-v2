/**
 * FraudDetector
 *
 * Detects potential fraud signals in documents using pattern analysis,
 * OCR confidence analysis, and AI-based detection.
 */

import type {
  FraudSignal,
  FraudSeverity,
  OCRResultData,
  DocumentType,
} from './types'

/**
 * FraudDetector class for detecting fraud signals in documents
 */
export class FraudDetector {
  /**
   * Detect fraud signals in a document
   * Called by DocumentAnalyzer with OCR result, extracted data, and document type
   */
  detectFraudSignals(
    ocrResult: OCRResultData,
    _extractedData: unknown,
    _documentType: DocumentType
  ): FraudSignal[] {
    const signals: FraudSignal[] = []

    // Check for low OCR confidence regions
    signals.push(...this.checkOcrConfidence(ocrResult))

    // Check for date inconsistencies
    signals.push(...this.checkDatePatterns(ocrResult.text))

    // Check for suspicious number patterns
    signals.push(...this.checkNumberPatterns(ocrResult.text))

    // Check for font inconsistencies (based on word-level confidence variations)
    signals.push(...this.checkFontInconsistencies(ocrResult))

    return signals
  }

  /**
   * Check for font/text inconsistencies based on word confidence variations
   */
  private checkFontInconsistencies(ocrResult: OCRResultData): FraudSignal[] {
    const signals: FraudSignal[] = []

    if (ocrResult.words.length < 10) {
      return signals // Not enough words to analyze
    }

    // Calculate confidence variance
    const confidences = ocrResult.words.map((w) => w.confidence)
    const mean = confidences.reduce((a, b) => a + b, 0) / confidences.length
    const variance =
      confidences.reduce((sum, c) => sum + Math.pow(c - mean, 2), 0) / confidences.length
    const stdDev = Math.sqrt(variance)

    // High variance in word confidences may indicate manipulation
    if (stdDev > 25) {
      signals.push({
        type: 'font_inconsistency',
        severity: stdDev > 35 ? 'high' : 'medium',
        description: 'Significant variation in text quality detected across the document',
        evidence: {
          detected: `Confidence standard deviation: ${stdDev.toFixed(1)}`,
          expected: 'Consistent text quality (std dev < 25)',
        },
        confidence: Math.min(90, 50 + stdDev),
      })
    }

    return signals
  }

  private checkOcrConfidence(ocrResult: OCRResultData): FraudSignal[] {
    const signals: FraudSignal[] = []

    if (ocrResult.confidence < 50) {
      signals.push({
        type: 'ocr_confidence_drop',
        severity: 'medium',
        description: 'Low OCR confidence detected, possibly indicating poor quality or manipulation',
        evidence: {
          detected: `Overall confidence: ${ocrResult.confidence}%`,
          expected: 'Confidence above 70%',
        },
        confidence: 70,
      })
    }

    return signals
  }

  private checkDatePatterns(text: string): FraudSignal[] {
    const signals: FraudSignal[] = []

    // Check for future dates
    const dateRegex = /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/g
    let match: RegExpExecArray | null

    while ((match = dateRegex.exec(text)) !== null) {
      const year = parseInt(match[3] ?? '0', 10)
      const currentYear = new Date().getFullYear()

      if (year > currentYear) {
        signals.push({
          type: 'future_date',
          severity: 'high',
          description: 'Document contains future date',
          evidence: {
            detected: match[0],
            expected: `Date in ${currentYear} or earlier`,
          },
          confidence: 95,
        })
      }
    }

    return signals
  }

  private checkNumberPatterns(text: string): FraudSignal[] {
    const signals: FraudSignal[] = []

    // Check for suspicious round numbers (e.g., exactly 100,000.00)
    const roundNumberRegex = /(\d{3,})(\.00)?(?=\s|$)/g
    const numbers: string[] = []
    let match: RegExpExecArray | null

    while ((match = roundNumberRegex.exec(text)) !== null) {
      numbers.push(match[1] ?? '')
    }

    const roundNumbers = numbers.filter((n) => {
      const num = parseInt(n.replace(/,/g, ''), 10)
      return num > 1000 && num % 1000 === 0
    })

    if (roundNumbers.length > 3) {
      signals.push({
        type: 'round_number_pattern',
        severity: 'medium',
        description: 'Multiple suspiciously round numbers detected',
        evidence: {
          detected: `${roundNumbers.length} round numbers found`,
        },
        confidence: 60,
      })
    }

    return signals
  }

  /**
   * Calculate overall fraud risk score
   */
  calculateRiskScore(signals: FraudSignal[]): number {
    if (signals.length === 0) return 0

    const severityWeights: Record<FraudSeverity, number> = {
      low: 10,
      medium: 25,
      high: 50,
      critical: 100,
    }

    const totalWeight = signals.reduce((sum, signal) => {
      const weight = severityWeights[signal.severity]
      return sum + (weight * signal.confidence) / 100
    }, 0)

    // Normalize to 0-100 scale
    return Math.min(100, totalWeight)
  }
}
