/**
 * Perceptual Hash Rule
 *
 * Detects visually similar documents using perceptual hashing:
 * - Compares perceptual hashes against database
 * - Flags visually similar documents (even with minor changes)
 * - Uses Hamming distance for similarity comparison
 */

import {
  BaseFraudRule,
  type FraudRuleContext,
  type FraudRuleResult,
  type FraudRuleCategory,
} from '../rule-interface'

/**
 * Configuration for perceptual hash comparison
 */
interface PerceptualHashConfig {
  /** Similarity threshold (0-1) for flagging (0.9 = 90% similar) */
  similarityThreshold: number
  /** Maximum Hamming distance to consider similar */
  maxHammingDistance: number
  /** Confidence for exact perceptual match */
  exactMatchConfidence: number
  /** Confidence for similar match */
  similarMatchConfidence: number
  /** Check same user's previous documents */
  checkSameUser: boolean
  /** Check across all users */
  checkCrossUser: boolean
  /** Maximum hashes to compare against */
  maxHashComparisons: number
}

const DEFAULT_CONFIG: PerceptualHashConfig = {
  similarityThreshold: 0.9,
  maxHammingDistance: 10,
  exactMatchConfidence: 90,
  similarMatchConfidence: 70,
  checkSameUser: true,
  checkCrossUser: true,
  maxHashComparisons: 500,
}

/**
 * Result of a perceptual hash comparison
 */
interface PerceptualMatchResult {
  matched: boolean
  matchType: 'exact' | 'similar' | 'none'
  similarity: number
  hammingDistance: number
  matchedHash?: string
  isOwnDocument?: boolean
}

/**
 * Detects visually similar documents using perceptual hashing
 */
export class PerceptualHashRule extends BaseFraudRule {
  readonly name = 'perceptual_hash_similarity'
  readonly description =
    'Detects visually similar documents using perceptual hashing and Hamming distance comparison'
  readonly weight = 0.55
  readonly category: FraudRuleCategory = 'cross-document'
  readonly requiredContext: (keyof FraudRuleContext)[] = ['documentId', 'metadata']

  private config: PerceptualHashConfig

  constructor(config: Partial<PerceptualHashConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  async execute(context: FraudRuleContext): Promise<FraudRuleResult> {
    const { metadata, userHistory, documentId } = context

    if (!metadata?.perceptualHash) {
      return this.createNonTriggeredResult('duplicate_submission')
    }

    const findings: string[] = []
    let maxConfidence = 0
    const evidence: Record<string, unknown> = {
      currentHash: metadata.perceptualHash,
      documentId,
    }

    // Check against user's own previous documents
    if (this.config.checkSameUser && userHistory?.previousPerceptualHashes) {
      const sameUserMatches = this.findSimilarHashes(
        metadata.perceptualHash,
        userHistory.previousPerceptualHashes
      )

      if (sameUserMatches.length > 0) {
        const bestMatch = sameUserMatches[0]!

        if (bestMatch.matchType === 'exact') {
          findings.push('Exact visual match with a previously submitted document')
          maxConfidence = Math.max(maxConfidence, this.config.exactMatchConfidence)
          evidence.sameUserExactMatch = true
        } else if (bestMatch.matchType === 'similar') {
          findings.push(
            `Visually similar to previous submission (${(bestMatch.similarity * 100).toFixed(1)}% similar)`
          )
          maxConfidence = Math.max(maxConfidence, this.config.similarMatchConfidence)
          evidence.sameUserSimilarMatch = true
        }

        evidence.sameUserBestMatch = {
          similarity: bestMatch.similarity,
          hammingDistance: bestMatch.hammingDistance,
          matchType: bestMatch.matchType,
        }
        evidence.sameUserMatchCount = sameUserMatches.length
      }
    }

    // Additional analysis could check against a global hash database
    // This would require integration with a persistence layer
    // For now, we focus on same-user comparisons

    // Analyze the quality of the perceptual hash
    const hashAnalysis = this.analyzeHashQuality(metadata.perceptualHash)
    if (hashAnalysis.suspicious) {
      findings.push(hashAnalysis.description)
      maxConfidence = Math.max(maxConfidence, hashAnalysis.confidence)
      evidence.hashQualityIssue = hashAnalysis.issue
    }

    if (findings.length === 0) {
      return this.createNonTriggeredResult('duplicate_submission')
    }

    let severity: 'low' | 'medium' | 'high' | 'critical' = 'low'
    if (maxConfidence >= 85) severity = 'critical'
    else if (maxConfidence >= 70) severity = 'high'
    else if (maxConfidence >= 50) severity = 'medium'

    return this.createTriggeredResult('duplicate_submission', maxConfidence, {
      description: `Perceptual similarity detected: ${findings.join('; ')}`,
      detected: findings.join('; '),
      expected: 'Unique document with no visual duplicates',
      evidence,
      severityRecommendation: severity,
      recommendManualReview: maxConfidence >= 65,
    })
  }

  /**
   * Find similar hashes from a list
   */
  private findSimilarHashes(
    currentHash: string,
    previousHashes: string[]
  ): PerceptualMatchResult[] {
    const results: PerceptualMatchResult[] = []
    const hashesToCheck = previousHashes.slice(0, this.config.maxHashComparisons)

    for (const hash of hashesToCheck) {
      const comparison = this.compareHashes(currentHash, hash)

      if (comparison.matched) {
        results.push(comparison)
      }
    }

    // Sort by similarity (highest first)
    results.sort((a, b) => b.similarity - a.similarity)

    return results
  }

  /**
   * Compare two perceptual hashes
   */
  private compareHashes(hash1: string, hash2: string): PerceptualMatchResult {
    // Handle different hash lengths
    if (hash1.length !== hash2.length) {
      // Try to normalize - if one is significantly shorter, pad with zeros
      const maxLen = Math.max(hash1.length, hash2.length)
      hash1 = hash1.padEnd(maxLen, '0')
      hash2 = hash2.padEnd(maxLen, '0')
    }

    // Calculate Hamming distance
    const hammingDistance = this.calculateHammingDistance(hash1, hash2)
    const maxDistance = hash1.length
    const similarity = 1 - hammingDistance / maxDistance

    // Determine match type
    if (hammingDistance === 0) {
      return {
        matched: true,
        matchType: 'exact',
        similarity: 1,
        hammingDistance: 0,
        matchedHash: hash2,
      }
    }

    if (
      similarity >= this.config.similarityThreshold ||
      hammingDistance <= this.config.maxHammingDistance
    ) {
      return {
        matched: true,
        matchType: 'similar',
        similarity,
        hammingDistance,
        matchedHash: hash2,
      }
    }

    return {
      matched: false,
      matchType: 'none',
      similarity,
      hammingDistance,
    }
  }

  /**
   * Calculate Hamming distance between two strings
   * (number of positions where characters differ)
   */
  private calculateHammingDistance(str1: string, str2: string): number {
    if (str1.length !== str2.length) {
      throw new Error('Strings must be of equal length for Hamming distance')
    }

    let distance = 0
    for (let i = 0; i < str1.length; i++) {
      if (str1[i] !== str2[i]) {
        distance++
      }
    }

    return distance
  }

  /**
   * Analyze the quality of a perceptual hash
   */
  private analyzeHashQuality(hash: string): {
    suspicious: boolean
    confidence: number
    description: string
    issue?: string
  } {
    // Check for all zeros or all ones (blank or solid image)
    if (/^0+$/.test(hash)) {
      return {
        suspicious: true,
        confidence: 60,
        description: 'Perceptual hash suggests blank or white image',
        issue: 'blank_image',
      }
    }

    if (/^f+$/.test(hash) || /^1+$/.test(hash)) {
      return {
        suspicious: true,
        confidence: 60,
        description: 'Perceptual hash suggests solid black image',
        issue: 'solid_image',
      }
    }

    // Check for very low entropy (repetitive pattern)
    const uniqueChars = new Set(hash).size
    const entropyRatio = uniqueChars / hash.length

    if (entropyRatio < 0.1 && hash.length > 16) {
      return {
        suspicious: true,
        confidence: 45,
        description: 'Perceptual hash has unusually low entropy',
        issue: 'low_entropy',
      }
    }

    // Check for suspiciously short hash
    if (hash.length < 8) {
      return {
        suspicious: true,
        confidence: 40,
        description: 'Perceptual hash is unusually short',
        issue: 'short_hash',
      }
    }

    return { suspicious: false, confidence: 0, description: '' }
  }

  /**
   * Calculate similarity percentage between two hashes
   * Useful for external callers
   */
  public calculateSimilarity(hash1: string, hash2: string): number {
    const result = this.compareHashes(hash1, hash2)
    return result.similarity
  }

  /**
   * Check if two hashes are considered similar
   * Useful for external callers
   */
  public areSimilar(hash1: string, hash2: string): boolean {
    const result = this.compareHashes(hash1, hash2)
    return result.matched
  }
}
