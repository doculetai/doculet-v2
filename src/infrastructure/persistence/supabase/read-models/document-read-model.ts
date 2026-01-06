/**
 * Document Read Model Implementation
 *
 * Implements IDocumentReadModel using optimized Supabase queries.
 * Following CQRS principles, this provides read-only access to document data
 * without loading full aggregates.
 */

import type {
  IDocumentReadModel,
  DocumentStatsDTO,
  DocumentSummaryDTO,
} from '@/application/shared/read-models/document-read-model.interface'
import type { SupabaseServerClient, SupabaseAdminClient } from '../client'

const DOCUMENTS_TABLE = 'documents'

export class SupabaseDocumentReadModel implements IDocumentReadModel {
  constructor(private readonly client: SupabaseServerClient | SupabaseAdminClient) {}

  async getDocumentStats(userId: string): Promise<DocumentStatsDTO> {
    // Get total count
    const { count: totalCount, error: totalError } = await this.client
      .from(DOCUMENTS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)

    if (totalError) {
      console.error('getDocumentStats total count error:', totalError)
    }

    // Get verified count
    const { count: verifiedCount, error: verifiedError } = await this.client
      .from(DOCUMENTS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'verified')

    if (verifiedError) {
      console.error('getDocumentStats verified count error:', verifiedError)
    }

    // Get pending count (includes multiple pending states)
    const { count: pendingCount, error: pendingError } = await this.client
      .from(DOCUMENTS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .in('status', ['uploaded', 'processing', 'analyzed'])

    if (pendingError) {
      console.error('getDocumentStats pending count error:', pendingError)
    }

    // Get rejected count
    const { count: rejectedCount, error: rejectedError } = await this.client
      .from(DOCUMENTS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'rejected')

    if (rejectedError) {
      console.error('getDocumentStats rejected count error:', rejectedError)
    }

    return {
      totalDocuments: totalCount ?? 0,
      verifiedCount: verifiedCount ?? 0,
      pendingCount: pendingCount ?? 0,
      rejectedCount: rejectedCount ?? 0,
    }
  }

  async getDocumentsByStatus(
    userId: string,
    status: string
  ): Promise<DocumentSummaryDTO[]> {
    const { data, error } = await (this.client as any)
      .from(DOCUMENTS_TABLE)
      .select('id, name, document_type, status, created_at')
      .eq('user_id', userId)
      .eq('status', status)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('getDocumentsByStatus error:', error)
      return []
    }

    return ((data ?? []) as Array<{
      id: string
      name: string
      document_type: string
      status: string
      created_at: string
    }>).map((row) => ({
      id: row.id,
      name: row.name,
      type: row.document_type,
      status: row.status,
      uploadedAt: new Date(row.created_at),
    }))
  }
}

export function createDocumentReadModel(
  client: SupabaseServerClient | SupabaseAdminClient
): IDocumentReadModel {
  return new SupabaseDocumentReadModel(client)
}
