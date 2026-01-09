/**
 * Storage Infrastructure Module
 *
 * Provides file storage abstraction for the application.
 * Currently backed by Supabase Storage but designed to support
 * multiple storage backends.
 *
 * Usage:
 * ```typescript
 * import { fileStorage, type StorageBucket } from '@/infrastructure/storage'
 *
 * // Upload a file
 * const result = await fileStorage.upload({
 *   bucket: 'documents',
 *   path: 'user-123/invoices',
 *   fileName: 'invoice-2024.pdf',
 *   content: pdfBuffer,
 *   contentType: 'application/pdf',
 * })
 *
 * // Get a signed URL
 * const urlResult = await fileStorage.getSignedUrl({
 *   bucket: 'documents',
 *   path: result.value.path,
 *   expiresIn: 3600, // 1 hour
 * })
 * ```
 */

export {
  // Service
  fileStorage,
  getFileStorageService,
  setFileStorageService,
  resetFileStorageService,
  createFileStorageService,
  // Implementation
  SupabaseFileStorageService,
  // Types
  type IFileStorageService,
  type StorageBucket,
  type UploadOptions,
  type UploadResult,
  type SignedUrlOptions,
  type SignedUrlResult,
  type ListOptions,
  type StoredFile,
  type StorageError,
} from './file-storage-service'
