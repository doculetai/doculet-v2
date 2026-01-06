/**
 * Data Export Cooldown Function
 *
 * Scheduled function that manages data export cooldown periods.
 * Runs hourly to:
 * - Check for expired export requests
 * - Clean up old export files from Supabase storage
 * - Update export request status to 'expired'
 *
 * Export files are stored in the 'exports' bucket with a configurable
 * expiration period (default: 7 days after creation).
 */

import { inngest } from '../../client'
import { createClient } from '@/lib/supabase/server'

/**
 * Export request record structure
 * Note: This requires a `data_export_requests` table in the database
 */
interface DataExportRequest {
  requestId: string
  userId: string
  requestedAt: Date
  expiresAt: Date
  status: 'pending' | 'processing' | 'completed' | 'expired' | 'failed'
  filePath: string | null
  format: 'json' | 'csv' | 'pdf'
}

/**
 * Default export file expiration in days
 */
const DEFAULT_EXPORT_EXPIRATION_DAYS = 7

/**
 * Storage bucket name for exports
 */
const EXPORTS_BUCKET = 'exports'

/**
 * Find export requests that have expired but haven't been cleaned up yet
 */
async function findExpiredExports(): Promise<DataExportRequest[]> {
  const supabase = await createClient()
  const now = new Date()

  // Query data_export_requests table for completed exports that have expired
  // Status must be 'completed' (not yet marked as expired) and expiresAt < now
  const { data, error } = await (supabase as any)
    .from('data_export_requests')
    .select('id, user_id, requested_at, expires_at, status, file_path, format')
    .eq('status', 'completed')
    .lt('expires_at', now.toISOString())

  if (error) {
    // If the table doesn't exist yet, log and return empty
    if (error.code === '42P01') {
      console.warn('[Inngest] data_export_requests table does not exist yet')
      return []
    }
    console.error('[Inngest] Error querying expired exports:', error)
    return []
  }

  if (!data || data.length === 0) {
    return []
  }

  return (data as any[]).map((row) => ({
    requestId: row.id,
    userId: row.user_id,
    requestedAt: new Date(row.requested_at),
    expiresAt: new Date(row.expires_at),
    status: row.status as DataExportRequest['status'],
    filePath: row.file_path,
    format: row.format as DataExportRequest['format'],
  }))
}

/**
 * Mark an export request as expired in the database
 */
async function markExportExpired(requestId: string): Promise<void> {
  const supabase = await createClient()

  const { error } = await (supabase as any)
    .from('data_export_requests')
    .update({
      status: 'expired',
      updated_at: new Date().toISOString(),
    })
    .eq('id', requestId)

  if (error) {
    console.error(`[Inngest] Failed to mark export ${requestId} as expired:`, error)
    throw new Error(`Failed to update export status: ${error.message}`)
  }

  console.warn(`[Inngest] Export ${requestId} marked as expired`)
}

/**
 * Delete the export file from Supabase storage
 */
async function cleanupExportFile(
  requestId: string,
  filePath: string | null
): Promise<void> {
  if (!filePath) {
    console.warn(`[Inngest] No file path for export ${requestId}, skipping cleanup`)
    return
  }

  const supabase = await createClient()

  // Delete the file from storage
  const { error } = await supabase.storage
    .from(EXPORTS_BUCKET)
    .remove([filePath])

  if (error) {
    // Log but don't throw - file might already be deleted
    console.error(`[Inngest] Failed to delete export file for ${requestId}:`, error)
    return
  }

  console.warn(`[Inngest] Export file cleaned up for ${requestId}`, { filePath })
}

/**
 * Also clean up any orphaned files that are older than the expiration period
 * This handles edge cases where records were deleted but files weren't
 */
async function cleanupOrphanedFiles(): Promise<number> {
  const supabase = await createClient()

  // List files in the exports bucket
  const { data: files, error: listError } = await supabase.storage
    .from(EXPORTS_BUCKET)
    .list('', {
      limit: 100,
      sortBy: { column: 'created_at', order: 'asc' },
    })

  if (listError) {
    console.error('[Inngest] Failed to list export files:', listError)
    return 0
  }

  if (!files || files.length === 0) {
    return 0
  }

  const now = new Date()
  const cutoffDate = new Date(now)
  cutoffDate.setDate(cutoffDate.getDate() - DEFAULT_EXPORT_EXPIRATION_DAYS)

  // Find files older than the cutoff date
  const oldFiles = files.filter((file) => {
    if (!file.created_at) return false
    const createdAt = new Date(file.created_at)
    return createdAt < cutoffDate
  })

  if (oldFiles.length === 0) {
    return 0
  }

  // Delete old files
  const filePaths = oldFiles.map((file) => file.name)
  const { error: deleteError } = await supabase.storage
    .from(EXPORTS_BUCKET)
    .remove(filePaths)

  if (deleteError) {
    console.error('[Inngest] Failed to delete orphaned files:', deleteError)
    return 0
  }

  console.warn(`[Inngest] Cleaned up ${oldFiles.length} orphaned export files`)
  return oldFiles.length
}

export const dataExportCooldown = inngest.createFunction(
  {
    id: 'data-export-cooldown',
    name: 'Data Export Cooldown Management',
    retries: 3,
  },
  { cron: '0 * * * *' }, // Every hour
  async ({ step }) => {
    // Step 1: Find expired exports
    const expiredExports = await step.run('find-expired-exports', async () => {
      return await findExpiredExports()
    })

    // Step 2: Clean up orphaned files (files without corresponding records)
    const orphanedCount = await step.run('cleanup-orphaned-files', async () => {
      return await cleanupOrphanedFiles()
    })

    if (expiredExports.length === 0) {
      return {
        processed: 0,
        expired: 0,
        cleaned: 0,
        orphanedCleaned: orphanedCount,
        timestamp: new Date().toISOString(),
      }
    }

    let expiredCount = 0
    let cleanedCount = 0
    const errors: Array<{ requestId: string; error: string }> = []

    for (const exportRequest of expiredExports) {
      // Step 3a: Clean up the export file from storage
      await step.run(`cleanup-export-${exportRequest.requestId}`, async () => {
        try {
          await cleanupExportFile(exportRequest.requestId, exportRequest.filePath)
          cleanedCount++
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          console.error(`[Inngest] Failed to cleanup file for ${exportRequest.requestId}:`, errorMessage)
          // Don't fail the whole job - continue with marking expired
        }
      })

      // Step 3b: Mark the export request as expired
      await step.run(`expire-export-${exportRequest.requestId}`, async () => {
        try {
          await markExportExpired(exportRequest.requestId)
          expiredCount++
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          console.error(`[Inngest] Failed to mark export ${exportRequest.requestId} expired:`, errorMessage)
          errors.push({ requestId: exportRequest.requestId, error: errorMessage })
        }
      })
    }

    return {
      processed: expiredExports.length,
      expired: expiredCount,
      cleaned: cleanedCount,
      orphanedCleaned: orphanedCount,
      errors: errors.length > 0 ? errors : undefined,
      timestamp: new Date().toISOString(),
    }
  }
)
