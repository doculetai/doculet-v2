/**
 * NameMatchResult Value Object
 *
 * Represents the result of matching a user-provided name
 * against the name returned from BVN/NIN verification.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Match confidence levels
 */
export const NAME_MATCH_LEVELS = ['exact', 'high', 'medium', 'low', 'mismatch'] as const
export type NameMatchLevel = (typeof NAME_MATCH_LEVELS)[number]

/**
 * Thresholds for match levels (based on similarity score 0-100)
 */
const MATCH_THRESHOLDS: Record<NameMatchLevel, number> = {
  exact: 100,
  high: 85,
  medium: 70,
  low: 50,
  mismatch: 0,
}

interface NameMatchResultProps {
  providedName: string
  verifiedName: string
  similarityScore: number
  matchedComponents?: {
    firstName: boolean
    lastName: boolean
    middleName?: boolean
  }
}

export class NameMatchResult {
  private readonly _providedName: string
  private readonly _verifiedName: string
  private readonly _similarityScore: number
  private readonly _matchLevel: NameMatchLevel
  private readonly _matchedComponents?: {
    firstName: boolean
    lastName: boolean
    middleName?: boolean
  }

  private constructor(
    providedName: string,
    verifiedName: string,
    similarityScore: number,
    matchLevel: NameMatchLevel,
    matchedComponents?: { firstName: boolean; lastName: boolean; middleName?: boolean }
  ) {
    this._providedName = providedName
    this._verifiedName = verifiedName
    this._similarityScore = similarityScore
    this._matchLevel = matchLevel
    this._matchedComponents = matchedComponents
  }

  get providedName(): string {
    return this._providedName
  }

  get verifiedName(): string {
    return this._verifiedName
  }

  get similarityScore(): number {
    return this._similarityScore
  }

  get matchLevel(): NameMatchLevel {
    return this._matchLevel
  }

  get matchedComponents():
    | { firstName: boolean; lastName: boolean; middleName?: boolean }
    | undefined {
    return this._matchedComponents ? { ...this._matchedComponents } : undefined
  }

  /**
   * Check if match is acceptable for verification
   */
  get isAcceptable(): boolean {
    return ['exact', 'high', 'medium'].includes(this._matchLevel)
  }

  /**
   * Check if match requires manual review
   */
  get requiresReview(): boolean {
    return this._matchLevel === 'low'
  }

  /**
   * Create with validation
   */
  static create(props: NameMatchResultProps): Result<NameMatchResult, ValidationError> {
    if (!props.providedName || !props.providedName.trim()) {
      return Result.fail(new ValidationError('Provided name is required', 'providedName'))
    }

    if (!props.verifiedName || !props.verifiedName.trim()) {
      return Result.fail(new ValidationError('Verified name is required', 'verifiedName'))
    }

    if (props.similarityScore < 0 || props.similarityScore > 100) {
      return Result.fail(
        new ValidationError('Similarity score must be between 0 and 100', 'similarityScore')
      )
    }

    const matchLevel = NameMatchResult.calculateMatchLevel(props.similarityScore)

    return Result.ok(
      new NameMatchResult(
        props.providedName.trim(),
        props.verifiedName.trim(),
        props.similarityScore,
        matchLevel,
        props.matchedComponents
      )
    )
  }

  /**
   * Calculate match level from similarity score
   */
  private static calculateMatchLevel(score: number): NameMatchLevel {
    if (score >= MATCH_THRESHOLDS.exact) return 'exact'
    if (score >= MATCH_THRESHOLDS.high) return 'high'
    if (score >= MATCH_THRESHOLDS.medium) return 'medium'
    if (score >= MATCH_THRESHOLDS.low) return 'low'
    return 'mismatch'
  }

  /**
   * Create from computed name comparison
   * Uses Levenshtein-based similarity
   */
  static fromNameComparison(
    providedName: string,
    verifiedName: string,
    matchedComponents?: { firstName: boolean; lastName: boolean; middleName?: boolean }
  ): Result<NameMatchResult, ValidationError> {
    if (!providedName || !verifiedName) {
      return Result.fail(new ValidationError('Both names are required', 'name'))
    }

    const normalizedProvided = providedName.toLowerCase().trim()
    const normalizedVerified = verifiedName.toLowerCase().trim()

    // Calculate similarity score
    const score = NameMatchResult.calculateSimilarity(normalizedProvided, normalizedVerified)

    return NameMatchResult.create({
      providedName,
      verifiedName,
      similarityScore: score,
      matchedComponents,
    })
  }

  /**
   * Calculate string similarity using Levenshtein distance
   */
  private static calculateSimilarity(str1: string, str2: string): number {
    if (str1 === str2) return 100

    const longer = str1.length > str2.length ? str1 : str2
    const shorter = str1.length > str2.length ? str2 : str1

    if (longer.length === 0) return 100

    const editDistance = NameMatchResult.levenshteinDistance(longer, shorter)
    const similarity = ((longer.length - editDistance) / longer.length) * 100

    return Math.round(similarity)
  }

  /**
   * Levenshtein distance algorithm
   */
  private static levenshteinDistance(str1: string, str2: string): number {
    const m = str1.length
    const n = str2.length
    const dp: number[][] = Array(m + 1)
      .fill(null)
      .map(() => Array<number>(n + 1).fill(0))

    for (let i = 0; i <= m; i++) {
      const row = dp[i]
      if (row) row[0] = i
    }
    for (let j = 0; j <= n; j++) {
      const firstRow = dp[0]
      if (firstRow) firstRow[j] = j
    }

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const currentRow = dp[i]
        const prevRow = dp[i - 1]
        if (!currentRow || !prevRow) continue

        if (str1[i - 1] === str2[j - 1]) {
          currentRow[j] = prevRow[j - 1] ?? 0
        } else {
          currentRow[j] = 1 + Math.min(
            prevRow[j] ?? 0,        // deletion
            currentRow[j - 1] ?? 0, // insertion
            prevRow[j - 1] ?? 0     // substitution
          )
        }
      }
    }

    const lastRow = dp[m]
    return lastRow ? (lastRow[n] ?? 0) : 0
  }

  equals(other: NameMatchResult): boolean {
    return (
      this._providedName === other._providedName &&
      this._verifiedName === other._verifiedName &&
      this._similarityScore === other._similarityScore
    )
  }

  toJSON(): {
    providedName: string
    verifiedName: string
    similarityScore: number
    matchLevel: NameMatchLevel
    isAcceptable: boolean
    matchedComponents?: { firstName: boolean; lastName: boolean; middleName?: boolean }
  } {
    return {
      providedName: this._providedName,
      verifiedName: this._verifiedName,
      similarityScore: this._similarityScore,
      matchLevel: this._matchLevel,
      isAcceptable: this.isAcceptable,
      matchedComponents: this._matchedComponents,
    }
  }
}
