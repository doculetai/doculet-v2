/**
 * Perceptual Hash Service
 *
 * Provides image hashing capabilities for detecting visually similar documents:
 * - Average hash (aHash)
 * - Difference hash (dHash)
 * - Perceptual hash (pHash)
 * - Hamming distance comparison
 */

/**
 * Configuration for perceptual hash service
 */
interface PerceptualHashConfig {
  /** Hash size for average hash (width/height) */
  averageHashSize: number
  /** Hash size for difference hash (width/height) */
  differenceHashSize: number
  /** Default similarity threshold (0-1) */
  defaultSimilarityThreshold: number
  /** Maximum Hamming distance to consider similar */
  maxHammingDistanceForSimilar: number
}

const DEFAULT_CONFIG: PerceptualHashConfig = {
  averageHashSize: 8,
  differenceHashSize: 9, // 9x8 for 64-bit hash
  defaultSimilarityThreshold: 0.9,
  maxHammingDistanceForSimilar: 10,
}

/**
 * Hash comparison result
 */
export interface HashComparisonResult {
  /** Hamming distance between hashes */
  hammingDistance: number
  /** Similarity score (0-1) */
  similarity: number
  /** Whether the images are considered similar */
  isSimilar: boolean
  /** Hash type used for comparison */
  hashType: 'average' | 'difference' | 'perceptual'
}

/**
 * Multi-hash result for an image
 */
export interface ImageHashResult {
  /** Average hash (hex string) */
  averageHash: string
  /** Difference hash (hex string) */
  differenceHash: string
  /** Combined perceptual hash */
  perceptualHash: string
  /** Hash generation timestamp */
  generatedAt: Date
  /** Image dimensions used */
  sourceDimensions?: {
    width: number
    height: number
  }
}

/**
 * Perceptual Hash Service
 *
 * Note: This is a pure TypeScript implementation that works with
 * pre-processed pixel data. In production, you would integrate
 * with an image processing library like Sharp or Jimp to extract
 * pixel data from actual images.
 */
export class PerceptualHashService {
  private config: PerceptualHashConfig

  constructor(config: Partial<PerceptualHashConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  /**
   * Calculate average hash from grayscale pixel data
   *
   * @param pixels - Grayscale pixel values (0-255) in row-major order
   * @param width - Image width
   * @param height - Image height
   * @returns Hex string hash
   */
  calculateAverageHash(pixels: number[], width: number, height: number): string {
    // Resize to hash size
    const resized = this.resizePixels(pixels, width, height, this.config.averageHashSize, this.config.averageHashSize)

    // Calculate average
    const avg = resized.reduce((sum, p) => sum + p, 0) / resized.length

    // Generate hash based on whether each pixel is above or below average
    let hash = ''
    for (const pixel of resized) {
      hash += pixel >= avg ? '1' : '0'
    }

    return this.binaryToHex(hash)
  }

  /**
   * Calculate difference hash from grayscale pixel data
   *
   * @param pixels - Grayscale pixel values (0-255) in row-major order
   * @param width - Image width
   * @param height - Image height
   * @returns Hex string hash
   */
  calculateDifferenceHash(pixels: number[], width: number, height: number): string {
    const hashWidth = this.config.differenceHashSize
    const hashHeight = hashWidth - 1

    // Resize to (hashWidth) x (hashHeight)
    const resized = this.resizePixels(pixels, width, height, hashWidth, hashHeight)

    // Generate hash based on whether left pixel is brighter than right
    let hash = ''
    for (let y = 0; y < hashHeight; y++) {
      for (let x = 0; x < hashWidth - 1; x++) {
        const leftIdx = y * hashWidth + x
        const rightIdx = y * hashWidth + x + 1
        hash += (resized[leftIdx] ?? 0) > (resized[rightIdx] ?? 0) ? '1' : '0'
      }
    }

    return this.binaryToHex(hash)
  }

  /**
   * Calculate combined perceptual hash
   *
   * Combines average hash and difference hash for better accuracy
   */
  calculatePerceptualHash(pixels: number[], width: number, height: number): string {
    const aHash = this.calculateAverageHash(pixels, width, height)
    const dHash = this.calculateDifferenceHash(pixels, width, height)

    // Combine hashes (could also use more sophisticated combination)
    return `${aHash}${dHash}`
  }

  /**
   * Generate all hash types for an image
   */
  generateAllHashes(pixels: number[], width: number, height: number): ImageHashResult {
    return {
      averageHash: this.calculateAverageHash(pixels, width, height),
      differenceHash: this.calculateDifferenceHash(pixels, width, height),
      perceptualHash: this.calculatePerceptualHash(pixels, width, height),
      generatedAt: new Date(),
      sourceDimensions: { width, height },
    }
  }

  /**
   * Calculate Hamming distance between two hash strings
   */
  calculateHammingDistance(hash1: string, hash2: string): number {
    // Convert to same length binary
    const binary1 = this.hexToBinary(hash1)
    const binary2 = this.hexToBinary(hash2)

    // Pad to same length
    const maxLen = Math.max(binary1.length, binary2.length)
    const padded1 = binary1.padStart(maxLen, '0')
    const padded2 = binary2.padStart(maxLen, '0')

    let distance = 0
    for (let i = 0; i < maxLen; i++) {
      if (padded1[i] !== padded2[i]) {
        distance++
      }
    }

    return distance
  }

  /**
   * Calculate similarity between two hashes (0-1)
   */
  calculateSimilarity(hash1: string, hash2: string): number {
    const binary1 = this.hexToBinary(hash1)
    const binary2 = this.hexToBinary(hash2)
    const maxLen = Math.max(binary1.length, binary2.length)

    const distance = this.calculateHammingDistance(hash1, hash2)
    return 1 - distance / maxLen
  }

  /**
   * Compare two hashes and determine if similar
   */
  compareHashes(
    hash1: string,
    hash2: string,
    hashType: 'average' | 'difference' | 'perceptual' = 'perceptual',
    threshold?: number
  ): HashComparisonResult {
    const hammingDistance = this.calculateHammingDistance(hash1, hash2)
    const similarity = this.calculateSimilarity(hash1, hash2)
    const actualThreshold = threshold ?? this.config.defaultSimilarityThreshold

    const isSimilar =
      similarity >= actualThreshold ||
      hammingDistance <= this.config.maxHammingDistanceForSimilar

    return {
      hammingDistance,
      similarity,
      isSimilar,
      hashType,
    }
  }

  /**
   * Compare two full hash results
   */
  compareHashResults(
    result1: ImageHashResult,
    result2: ImageHashResult,
    threshold?: number
  ): {
    averageComparison: HashComparisonResult
    differenceComparison: HashComparisonResult
    perceptualComparison: HashComparisonResult
    overallSimilar: boolean
    overallSimilarity: number
  } {
    const averageComparison = this.compareHashes(
      result1.averageHash,
      result2.averageHash,
      'average',
      threshold
    )
    const differenceComparison = this.compareHashes(
      result1.differenceHash,
      result2.differenceHash,
      'difference',
      threshold
    )
    const perceptualComparison = this.compareHashes(
      result1.perceptualHash,
      result2.perceptualHash,
      'perceptual',
      threshold
    )

    // Overall similarity is weighted average (perceptual has highest weight)
    const overallSimilarity =
      averageComparison.similarity * 0.2 +
      differenceComparison.similarity * 0.3 +
      perceptualComparison.similarity * 0.5

    const actualThreshold = threshold ?? this.config.defaultSimilarityThreshold

    return {
      averageComparison,
      differenceComparison,
      perceptualComparison,
      overallSimilar: overallSimilarity >= actualThreshold,
      overallSimilarity,
    }
  }

  /**
   * Find similar images in a collection
   */
  findSimilarHashes(
    targetHash: string,
    candidates: string[],
    threshold?: number
  ): Array<{ hash: string; index: number; similarity: number }> {
    const actualThreshold = threshold ?? this.config.defaultSimilarityThreshold
    const results: Array<{ hash: string; index: number; similarity: number }> = []

    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i]!
      const similarity = this.calculateSimilarity(targetHash, candidate)

      if (similarity >= actualThreshold) {
        results.push({
          hash: candidate,
          index: i,
          similarity,
        })
      }
    }

    // Sort by similarity (highest first)
    results.sort((a, b) => b.similarity - a.similarity)

    return results
  }

  /**
   * Resize pixel array using simple averaging (bilinear-like)
   */
  private resizePixels(
    pixels: number[],
    srcWidth: number,
    srcHeight: number,
    dstWidth: number,
    dstHeight: number
  ): number[] {
    const result: number[] = []
    const xRatio = srcWidth / dstWidth
    const yRatio = srcHeight / dstHeight

    for (let y = 0; y < dstHeight; y++) {
      for (let x = 0; x < dstWidth; x++) {
        // Sample from source using nearest neighbor with averaging
        const srcX = Math.floor(x * xRatio)
        const srcY = Math.floor(y * yRatio)

        // Get a small window of pixels and average them
        let sum = 0
        let count = 0
        const windowSize = Math.max(1, Math.floor(Math.min(xRatio, yRatio)))

        for (let dy = 0; dy < windowSize && srcY + dy < srcHeight; dy++) {
          for (let dx = 0; dx < windowSize && srcX + dx < srcWidth; dx++) {
            const idx = (srcY + dy) * srcWidth + (srcX + dx)
            sum += pixels[idx] ?? 0
            count++
          }
        }

        result.push(count > 0 ? Math.round(sum / count) : 0)
      }
    }

    return result
  }

  /**
   * Convert binary string to hex
   */
  private binaryToHex(binary: string): string {
    // Pad to multiple of 4
    const padded = binary.padStart(Math.ceil(binary.length / 4) * 4, '0')
    let hex = ''

    for (let i = 0; i < padded.length; i += 4) {
      const nibble = padded.substring(i, i + 4)
      hex += parseInt(nibble, 2).toString(16)
    }

    return hex
  }

  /**
   * Convert hex string to binary
   */
  private hexToBinary(hex: string): string {
    let binary = ''
    for (const char of hex) {
      binary += parseInt(char, 16).toString(2).padStart(4, '0')
    }
    return binary
  }

  /**
   * Generate a random hash for testing purposes
   */
  generateRandomHash(length: number = 16): string {
    let hash = ''
    for (let i = 0; i < length; i++) {
      hash += Math.floor(Math.random() * 16).toString(16)
    }
    return hash
  }

  /**
   * Validate hash format
   */
  isValidHash(hash: string): boolean {
    return /^[0-9a-fA-F]+$/.test(hash)
  }

  /**
   * Get hash bit length
   */
  getHashBitLength(hash: string): number {
    return hash.length * 4 // Each hex char represents 4 bits
  }
}

/**
 * Singleton instance
 */
let instance: PerceptualHashService | null = null

/**
 * Get the default perceptual hash service instance
 */
export function getPerceptualHashService(): PerceptualHashService {
  if (!instance) {
    instance = new PerceptualHashService()
  }
  return instance
}

/**
 * Reset the singleton (mainly for testing)
 */
export function resetPerceptualHashService(): void {
  instance = null
}
