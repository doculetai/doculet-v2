/**
 * FileHash Value Object
 *
 * Represents a cryptographic hash of a document file for integrity verification.
 * Uses SHA-256 by default for tamper detection.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Supported hash algorithms
 */
export const HASH_ALGORITHMS = ['sha256', 'sha384', 'sha512'] as const
export type HashAlgorithm = (typeof HASH_ALGORITHMS)[number]

/**
 * Hash length in hex characters for each algorithm
 */
const HASH_LENGTHS: Record<HashAlgorithm, number> = {
  sha256: 64,
  sha384: 96,
  sha512: 128,
}

const HEX_REGEX = /^[a-f0-9]+$/i

export class FileHash {
  private readonly _value: string
  private readonly _algorithm: HashAlgorithm

  private constructor(value: string, algorithm: HashAlgorithm) {
    this._value = value.toLowerCase()
    this._algorithm = algorithm
  }

  get value(): string {
    return this._value
  }

  get algorithm(): HashAlgorithm {
    return this._algorithm
  }

  /**
   * Get the full hash string with algorithm prefix (e.g., "sha256:abc123...")
   */
  get prefixed(): string {
    return `${this._algorithm}:${this._value}`
  }

  /**
   * Get shortened hash for display (first 8 + last 4 characters)
   */
  get shortened(): string {
    return `${this._value.slice(0, 8)}...${this._value.slice(-4)}`
  }

  /**
   * Create a FileHash from a hash string and algorithm
   */
  static create(
    value: string,
    algorithm: HashAlgorithm = 'sha256'
  ): Result<FileHash, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Hash value is required', 'hash'))
    }

    if (!HASH_ALGORITHMS.includes(algorithm)) {
      return Result.fail(
        new ValidationError(
          `Invalid algorithm: ${algorithm}. Valid: ${HASH_ALGORITHMS.join(', ')}`,
          'algorithm'
        )
      )
    }

    const trimmed = value.trim().toLowerCase()

    if (!HEX_REGEX.test(trimmed)) {
      return Result.fail(
        new ValidationError('Hash must be a valid hexadecimal string', 'hash')
      )
    }

    const expectedLength = HASH_LENGTHS[algorithm]
    if (trimmed.length !== expectedLength) {
      return Result.fail(
        new ValidationError(
          `${algorithm} hash must be ${expectedLength} characters, got ${trimmed.length}`,
          'hash'
        )
      )
    }

    return Result.ok(new FileHash(trimmed, algorithm))
  }

  /**
   * Create from hash value directly (throws on invalid)
   * Use for trusted sources where validation is not needed
   */
  static fromHash(value: string, algorithm: HashAlgorithm = 'sha256'): FileHash {
    const trimmed = value.trim().toLowerCase()
    return new FileHash(trimmed, algorithm)
  }

  /**
   * Create from a prefixed hash string (e.g., "sha256:abc123...")
   */
  static fromPrefixed(prefixed: string): Result<FileHash, ValidationError> {
    if (!prefixed || !prefixed.includes(':')) {
      return Result.fail(
        new ValidationError(
          'Prefixed hash must be in format "algorithm:hash"',
          'hash'
        )
      )
    }

    const parts = prefixed.split(':')
    const algorithm = parts[0]
    const hash = parts[1]

    if (!algorithm || !hash) {
      return Result.fail(
        new ValidationError(
          'Prefixed hash must be in format "algorithm:hash"',
          'hash'
        )
      )
    }

    return FileHash.create(hash, algorithm as HashAlgorithm)
  }

  /**
   * Compute hash from file buffer (async - uses Web Crypto API)
   */
  static async fromBuffer(
    buffer: ArrayBuffer,
    algorithm: HashAlgorithm = 'sha256'
  ): Promise<FileHash> {
    const algorithmMap: Record<HashAlgorithm, string> = {
      sha256: 'SHA-256',
      sha384: 'SHA-384',
      sha512: 'SHA-512',
    }

    const hashBuffer = await crypto.subtle.digest(algorithmMap[algorithm], buffer)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')

    return new FileHash(hashHex, algorithm)
  }

  /**
   * Verify that a buffer matches this hash
   */
  async verify(buffer: ArrayBuffer): Promise<boolean> {
    const computed = await FileHash.fromBuffer(buffer, this._algorithm)
    return this.equals(computed)
  }

  equals(other: FileHash): boolean {
    return this._value === other._value && this._algorithm === other._algorithm
  }

  toString(): string {
    return this.prefixed
  }

  toJSON(): { algorithm: HashAlgorithm; hash: string } {
    return {
      algorithm: this._algorithm,
      hash: this._value,
    }
  }
}
