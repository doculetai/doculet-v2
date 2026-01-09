/**
 * File Storage Service
 *
 * Provides an abstraction layer for file storage operations.
 * Currently implements Supabase Storage backend but can be extended
 * to support other providers (S3, GCS, etc.).
 *
 * Features:
 * - Upload files with automatic path generation
 * - Generate signed URLs for temporary access
 * - Delete files
 * - List files in a bucket/folder
 * - Move/copy files
 */

import { Result, DomainError } from '@/domain/shared/types'
import { createAdminClient, type SupabaseAdminClient } from '../persistence/supabase/client'

// ============================================================================
// Types
// ============================================================================

export type StorageBucket = 'documents' | 'avatars' | 'certificates' | 'reports' | 'public'

export interface UploadOptions {
  /** The bucket to upload to */
  bucket: StorageBucket
  /** The path within the bucket (e.g., 'user-123/documents/') */
  path: string
  /** The file name (will be sanitized) */
  fileName: string
  /** The file content */
  content: Buffer | Uint8Array | Blob | File
  /** Content type (e.g., 'application/pdf') */
  contentType: string
  /** Make file publicly accessible (default: false) */
  public?: boolean
  /** Cache control header */
  cacheControl?: string
  /** Upsert mode - overwrite if exists (default: false) */
  upsert?: boolean
}

export interface UploadResult {
  path: string
  fullPath: string
  bucket: StorageBucket
  size: number
  contentType: string
}

export interface SignedUrlOptions {
  /** The bucket containing the file */
  bucket: StorageBucket
  /** The path to the file */
  path: string
  /** Expiration time in seconds (default: 3600 = 1 hour) */
  expiresIn?: number
  /** Download options */
  download?: boolean | string
}

export interface SignedUrlResult {
  signedUrl: string
  expiresAt: Date
  path: string
}

export interface ListOptions {
  /** The bucket to list from */
  bucket: StorageBucket
  /** The folder path to list (optional) */
  path?: string
  /** Maximum number of files to return */
  limit?: number
  /** Offset for pagination */
  offset?: number
  /** Search query */
  search?: string
  /** Sort by column */
  sortBy?: {
    column: 'name' | 'created_at' | 'updated_at' | 'size'
    order: 'asc' | 'desc'
  }
}

export interface StoredFile {
  id: string
  name: string
  bucket: StorageBucket
  path: string
  size: number
  contentType: string
  createdAt: Date
  updatedAt: Date
  metadata: Record<string, unknown>
}

export class StorageError extends DomainError {
  readonly code: string
  readonly statusCode: number

  constructor(code: string, message: string, statusCode: number = 500) {
    super(message)
    this.code = code
    this.statusCode = statusCode
  }
}

// ============================================================================
// Interface
// ============================================================================

export interface IFileStorageService {
  /**
   * Upload a file to storage
   */
  upload(options: UploadOptions): Promise<Result<UploadResult, StorageError>>

  /**
   * Generate a signed URL for temporary file access
   */
  getSignedUrl(options: SignedUrlOptions): Promise<Result<SignedUrlResult, StorageError>>

  /**
   * Get a public URL for a file (only works for public buckets/files)
   */
  getPublicUrl(bucket: StorageBucket, path: string): string

  /**
   * Delete a file
   */
  delete(bucket: StorageBucket, path: string): Promise<Result<void, StorageError>>

  /**
   * Delete multiple files
   */
  deleteMany(bucket: StorageBucket, paths: string[]): Promise<Result<void, StorageError>>

  /**
   * List files in a bucket/folder
   */
  list(options: ListOptions): Promise<Result<StoredFile[], StorageError>>

  /**
   * Check if a file exists
   */
  exists(bucket: StorageBucket, path: string): Promise<boolean>

  /**
   * Move a file to a new location
   */
  move(
    sourceBucket: StorageBucket,
    sourcePath: string,
    destBucket: StorageBucket,
    destPath: string
  ): Promise<Result<void, StorageError>>

  /**
   * Copy a file to a new location
   */
  copy(
    sourceBucket: StorageBucket,
    sourcePath: string,
    destBucket: StorageBucket,
    destPath: string
  ): Promise<Result<void, StorageError>>

  /**
   * Download a file's contents
   */
  download(bucket: StorageBucket, path: string): Promise<Result<Blob, StorageError>>
}

// ============================================================================
// Supabase Storage Implementation
// ============================================================================

export class SupabaseFileStorageService implements IFileStorageService {
  private client: SupabaseAdminClient

  constructor(client?: SupabaseAdminClient) {
    this.client = client ?? createAdminClient()
  }

  async upload(options: UploadOptions): Promise<Result<UploadResult, StorageError>> {
    const { bucket, path, fileName, content, contentType, cacheControl, upsert } = options

    // Sanitize file name
    const sanitizedFileName = this.sanitizeFileName(fileName)
    const fullPath = this.buildPath(path, sanitizedFileName)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.storage as any)
      .from(bucket)
      .upload(fullPath, content, {
        contentType,
        cacheControl: cacheControl ?? '3600',
        upsert: upsert ?? false,
      })

    if (error) {
      return Result.fail(new StorageError('UPLOAD_FAILED', error.message, 500))
    }

    // Get file size
    const size = content instanceof Blob ? content.size : (content as Buffer).length

    return Result.ok({
      path: fullPath,
      fullPath: data.path,
      bucket,
      size,
      contentType,
    })
  }

  async getSignedUrl(options: SignedUrlOptions): Promise<Result<SignedUrlResult, StorageError>> {
    const { bucket, path, expiresIn = 3600, download } = options

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.storage as any)
      .from(bucket)
      .createSignedUrl(path, expiresIn, {
        download: download ?? false,
      })

    if (error) {
      return Result.fail(new StorageError('SIGNED_URL_FAILED', error.message, 500))
    }

    const expiresAt = new Date(Date.now() + expiresIn * 1000)

    return Result.ok({
      signedUrl: data.signedUrl,
      expiresAt,
      path,
    })
  }

  getPublicUrl(bucket: StorageBucket, path: string): string {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = (this.client.storage as any).from(bucket).getPublicUrl(path)
    return data.publicUrl
  }

  async delete(bucket: StorageBucket, path: string): Promise<Result<void, StorageError>> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.storage as any).from(bucket).remove([path])

    if (error) {
      return Result.fail(new StorageError('DELETE_FAILED', error.message, 500))
    }

    return Result.ok(undefined)
  }

  async deleteMany(bucket: StorageBucket, paths: string[]): Promise<Result<void, StorageError>> {
    if (paths.length === 0) {
      return Result.ok(undefined)
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.storage as any).from(bucket).remove(paths)

    if (error) {
      return Result.fail(new StorageError('DELETE_MANY_FAILED', error.message, 500))
    }

    return Result.ok(undefined)
  }

  async list(options: ListOptions): Promise<Result<StoredFile[], StorageError>> {
    const { bucket, path, limit = 100, offset = 0, search, sortBy } = options

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.storage as any).from(bucket).list(path ?? '', {
      limit,
      offset,
      search,
      sortBy: sortBy ?? { column: 'created_at', order: 'desc' },
    })

    if (error) {
      return Result.fail(new StorageError('LIST_FAILED', error.message, 500))
    }

    const files: StoredFile[] = data.map((file: {
      id: string
      name: string
      created_at: string
      updated_at: string
      metadata: { size: number; mimetype: string; [key: string]: unknown }
    }) => ({
      id: file.id,
      name: file.name,
      bucket,
      path: path ? `${path}/${file.name}` : file.name,
      size: file.metadata?.size ?? 0,
      contentType: file.metadata?.mimetype ?? 'application/octet-stream',
      createdAt: new Date(file.created_at),
      updatedAt: new Date(file.updated_at),
      metadata: file.metadata ?? {},
    }))

    return Result.ok(files)
  }

  async exists(bucket: StorageBucket, path: string): Promise<boolean> {
    const folder = path.split('/').slice(0, -1).join('/')
    const fileName = path.split('/').pop() ?? ''

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.storage as any).from(bucket).list(folder, {
      limit: 1,
      search: fileName,
    })

    if (error || !data || data.length === 0) {
      return false
    }

    return data.some((file: { name: string }) => file.name === fileName)
  }

  async move(
    sourceBucket: StorageBucket,
    sourcePath: string,
    _destBucket: StorageBucket, // Supabase move is within same bucket
    destPath: string
  ): Promise<Result<void, StorageError>> {
    // Note: Supabase move operation works within the same bucket only
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.storage as any)
      .from(sourceBucket)
      .move(sourcePath, destPath)

    if (error) {
      return Result.fail(new StorageError('MOVE_FAILED', error.message, 500))
    }

    return Result.ok(undefined)
  }

  async copy(
    sourceBucket: StorageBucket,
    sourcePath: string,
    _destBucket: StorageBucket, // Supabase copy is within same bucket
    destPath: string
  ): Promise<Result<void, StorageError>> {
    // Note: Supabase copy operation works within the same bucket only
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.storage as any)
      .from(sourceBucket)
      .copy(sourcePath, destPath)

    if (error) {
      return Result.fail(new StorageError('COPY_FAILED', error.message, 500))
    }

    return Result.ok(undefined)
  }

  async download(bucket: StorageBucket, path: string): Promise<Result<Blob, StorageError>> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.storage as any).from(bucket).download(path)

    if (error) {
      return Result.fail(new StorageError('DOWNLOAD_FAILED', error.message, 500))
    }

    return Result.ok(data)
  }

  // ============================================================================
  // Private Helpers
  // ============================================================================

  private sanitizeFileName(fileName: string): string {
    return fileName
      .replace(/[^a-zA-Z0-9.-]/g, '_')
      .replace(/__+/g, '_')
      .toLowerCase()
  }

  private buildPath(folder: string, fileName: string): string {
    const normalizedFolder = folder.replace(/^\/+|\/+$/g, '')
    if (!normalizedFolder) {
      return fileName
    }
    return `${normalizedFolder}/${fileName}`
  }
}

// ============================================================================
// Factory Functions
// ============================================================================

let storageInstance: IFileStorageService | null = null

/**
 * Get the file storage service instance
 */
export function getFileStorageService(): IFileStorageService {
  if (!storageInstance) {
    storageInstance = new SupabaseFileStorageService()
  }
  return storageInstance
}

/**
 * Set a custom file storage service (for testing)
 */
export function setFileStorageService(service: IFileStorageService): void {
  storageInstance = service
}

/**
 * Reset the file storage service instance
 */
export function resetFileStorageService(): void {
  storageInstance = null
}

/**
 * Create a new file storage service
 */
export function createFileStorageService(): IFileStorageService {
  return new SupabaseFileStorageService()
}

// ============================================================================
// Convenience Export
// ============================================================================

/**
 * Default file storage accessor
 */
export const fileStorage = {
  upload: (options: UploadOptions) => getFileStorageService().upload(options),
  getSignedUrl: (options: SignedUrlOptions) => getFileStorageService().getSignedUrl(options),
  getPublicUrl: (bucket: StorageBucket, path: string) => getFileStorageService().getPublicUrl(bucket, path),
  delete: (bucket: StorageBucket, path: string) => getFileStorageService().delete(bucket, path),
  deleteMany: (bucket: StorageBucket, paths: string[]) => getFileStorageService().deleteMany(bucket, paths),
  list: (options: ListOptions) => getFileStorageService().list(options),
  exists: (bucket: StorageBucket, path: string) => getFileStorageService().exists(bucket, path),
  move: (sb: StorageBucket, sp: string, db: StorageBucket, dp: string) => getFileStorageService().move(sb, sp, db, dp),
  copy: (sb: StorageBucket, sp: string, db: StorageBucket, dp: string) => getFileStorageService().copy(sb, sp, db, dp),
  download: (bucket: StorageBucket, path: string) => getFileStorageService().download(bucket, path),
}
