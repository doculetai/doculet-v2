/**
 * Document Repository (Supabase Implementation)
 *
 * Implements IDocumentRepository using Supabase as the data store.
 * Handles the complexity of loading nested entities (versions, share links).
 */

import { Result } from '@/domain/shared/types'
import { Document } from '@/domain/document/aggregates/document'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { type DocumentStatusType } from '@/domain/document/value-objects/document-status'
import { type DocumentTypeValue } from '@/domain/document/value-objects/document-type'
import {
  type IDocumentRepository,
  type DocumentFilterOptions,
  type DocumentSortOptions,
  type PaginatedDocuments,
  DocumentNotFoundError,
  DocumentPersistenceError,
} from '@/domain/document/repositories'
import {
  DocumentMapper,
  type DocumentPersistenceData,
  type DocumentVersionPersistenceData,
  type ShareLinkPersistenceData,
} from '../mappers/document-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const DOCUMENTS_TABLE = 'documents'
const VERSIONS_TABLE = 'document_versions'
const SHARE_LINKS_TABLE = 'share_links'

/**
 * Supabase implementation of Document Repository
 */
export class DocumentSupabaseRepository
  extends BaseSupabaseRepository<Document>
  implements IDocumentRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: DocumentId): Promise<Result<Document, DocumentNotFoundError>> {
    // Load document
    const { data, error } = await this.client
      .from(DOCUMENTS_TABLE)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return Result.fail(new DocumentNotFoundError(id.value))
      }
      this.handleError(error, 'findById')
    }

    if (!data) {
      return Result.fail(new DocumentNotFoundError(id.value))
    }

    // Load versions and share links
    const [versions, shareLinks] = await Promise.all([
      this.loadVersions(id.value),
      this.loadShareLinks(id.value, (data as unknown as DocumentPersistenceData).verification_id ?? undefined),
    ])

    const document = DocumentMapper.toDomain(
      data as unknown as DocumentPersistenceData,
      versions,
      shareLinks
    )

    if (!document) {
      return Result.fail(new DocumentNotFoundError(id.value))
    }

    return Result.ok(document)
  }

  async findByShareToken(token: string): Promise<Result<Document, DocumentNotFoundError>> {
    // Find share link by token
    const { data: linkData, error: linkError } = await this.client
      .from(SHARE_LINKS_TABLE)
      .select('*, verifications(document_id)')
      .eq('token', token)
      .eq('is_active', true)
      .single()

    if (linkError || !linkData) {
      return Result.fail(new DocumentNotFoundError(`Share token: ${token}`))
    }

    // Get document ID from verification or direct reference
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const verifications = (linkData as any).verifications
    const documentId = verifications?.document_id

    if (!documentId) {
      return Result.fail(new DocumentNotFoundError(`Share token: ${token}`))
    }

    // Load the document
    return this.findById(DocumentId.fromTrusted(documentId))
  }

  async findByUserId(
    userId: string,
    options?: {
      filters?: DocumentFilterOptions
      sort?: DocumentSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedDocuments> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client.from(DOCUMENTS_TABLE).select('*', { count: 'exact' }).eq('user_id', userId)

    // Apply filters
    if (options?.filters) {
      builder = this.applyFilters(builder, options.filters)
    }

    // Apply sorting
    if (options?.sort) {
      const column = this.mapSortField(options.sort.field)
      builder = builder.order(column, { ascending: options.sort.direction === 'asc' })
    } else {
      builder = builder.order('created_at', { ascending: false })
    }

    // Apply pagination
    builder = builder.range(offset, offset + limit - 1)

    // #region agent log - Performance monitoring
    const queryStart = Date.now()
    // #endregion
    const { data, count, error } = await builder

    if (error) {
      console.error('findByUserId error:', error)
      return { documents: [], total: 0, page, limit, hasMore: false }
    }

    // #region agent log - Performance monitoring
    const queryDuration = Date.now() - queryStart
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'document-repository.ts:143',message:'Query executed',data:{operation:'findByUserId',table:'documents',queryType:'select',duration:queryDuration,rowCount:data?.length||0,userId},timestamp:Date.now(),sessionId:'debug-session',runId:'perf-monitoring',hypothesisId:'PERF'})}).catch(()=>{});
    // #endregion

    // Load documents with their nested entities
    const loadStart = Date.now()
    const documents = await this.loadDocumentsWithRelations(data as unknown as DocumentPersistenceData[] ?? [])
    // #region agent log - Performance monitoring
    const loadDuration = Date.now() - loadStart
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'document-repository.ts:151',message:'Relations loaded',data:{operation:'loadDocumentsWithRelations',duration:loadDuration,documentCount:documents.length},timestamp:Date.now(),sessionId:'debug-session',runId:'perf-monitoring',hypothesisId:'PERF'})}).catch(()=>{});
    // #endregion

    const total = count ?? 0

    return {
      documents,
      total,
      page,
      limit,
      hasMore: offset + documents.length < total,
    }
  }

  /**
   * Batch fetch documents for multiple user IDs (optimized for N+1 prevention)
   */
  async findByUserIds(
    userIds: string[],
    options?: {
      filters?: DocumentFilterOptions
      sort?: DocumentSortOptions
      limit?: number
    }
  ): Promise<Map<string, Document[]>> {
    if (userIds.length === 0) {
      return new Map()
    }

    const limit = options?.limit ?? 100
    // #region agent log - Performance monitoring
    const batchQueryStart = Date.now()
    // #endregion

    let builder = this.client
      .from(DOCUMENTS_TABLE)
      .select('*')
      .in('user_id', userIds)

    // Apply filters
    if (options?.filters) {
      builder = this.applyFilters(builder, options.filters)
    }

    // Apply sorting
    if (options?.sort) {
      const column = this.mapSortField(options.sort.field)
      builder = builder.order(column, { ascending: options.sort.direction === 'asc' })
    } else {
      builder = builder.order('created_at', { ascending: false })
    }

    // Apply limit
    builder = builder.limit(limit * userIds.length) // Allow enough for all users

    const { data, error } = await builder

    // #region agent log - Performance monitoring
    const batchQueryDuration = Date.now() - batchQueryStart
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'document-repository.ts:195',message:'Batch query executed',data:{operation:'findByUserIds',table:'documents',queryType:'select',duration:batchQueryDuration,rowCount:data?.length||0,userIdsCount:userIds.length},timestamp:Date.now(),sessionId:'debug-session',runId:'perf-monitoring',hypothesisId:'PERF'})}).catch(()=>{});
    // #endregion

    if (error) {
      console.error('findByUserIds error:', error)
      // Return empty map for each user ID
      return new Map(userIds.map((id) => [id, []]))
    }

    // Load documents with their nested entities
    const loadStart = Date.now()
    const documents = await this.loadDocumentsWithRelations(data as unknown as DocumentPersistenceData[] ?? [])
    // #region agent log - Performance monitoring
    const loadDuration = Date.now() - loadStart
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'document-repository.ts:210',message:'Batch relations loaded',data:{operation:'loadDocumentsWithRelations',duration:loadDuration,documentCount:documents.length},timestamp:Date.now(),sessionId:'debug-session',runId:'perf-monitoring',hypothesisId:'PERF'})}).catch(()=>{});
    // #endregion

    // Group documents by user ID
    const documentsByUserId = new Map<string, Document[]>()
    for (const userId of userIds) {
      documentsByUserId.set(userId, [])
    }

    for (const document of documents) {
      const userId = document.userId.value
      const userDocs = documentsByUserId.get(userId) ?? []
      userDocs.push(document)
      documentsByUserId.set(userId, userDocs)
    }

    return documentsByUserId
  }

  async findPendingVerification(limit: number = 10): Promise<Document[]> {
    const { data, error } = await this.client
      .from(DOCUMENTS_TABLE)
      .select('*')
      .in('status', ['uploaded', 'analyzed'])
      .order('created_at', { ascending: true })
      .limit(limit)

    if (error) {
      console.error('findPendingVerification error:', error)
      return []
    }

    return this.loadDocumentsWithRelations(data as unknown as DocumentPersistenceData[] ?? [])
  }

  async exists(id: DocumentId): Promise<boolean> {
    const { count, error } = await this.client
      .from(DOCUMENTS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('id', id.value)

    if (error) {
      console.error('exists error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async isOwner(id: DocumentId, userId: string): Promise<boolean> {
    const { count, error } = await this.client
      .from(DOCUMENTS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('id', id.value)
      .eq('user_id', userId)

    if (error) {
      console.error('isOwner error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async save(document: Document): Promise<Result<void, DocumentPersistenceError>> {
    try {
      const insertData = DocumentMapper.toInsert(document)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (this.client.from(DOCUMENTS_TABLE) as any).insert(insertData)

      if (error) {
        return Result.fail(new DocumentPersistenceError(`Failed to save document: ${error.message}`))
      }

      // Save initial version
      const versionData = DocumentMapper.versionToInsert(document.currentVersion)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: versionError } = await (this.client.from(VERSIONS_TABLE) as any).insert(versionData)

      if (versionError) {
        console.warn('Failed to save document version:', versionError.message)
        // Don't fail the whole operation - version is supplementary
      }

      // Dispatch domain events
      await this.dispatchEvents(document)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new DocumentPersistenceError(
          `Failed to save document: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async update(document: Document): Promise<Result<void, DocumentPersistenceError>> {
    try {
      const updateData = DocumentMapper.toUpdate(document)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error, data: updateResult } = await (this.client.from(DOCUMENTS_TABLE) as any)
        .update(updateData)
        .eq('id', document.id.value)
        .eq('version', document.version - 1) // Optimistic locking - prevent lost updates
        .select()

      if (error) {
        return Result.fail(new DocumentPersistenceError(`Failed to update document: ${error.message}`))
      }

      // Check if update affected any rows (optimistic locking failure)
      if (!updateResult || updateResult.length === 0) {
        return Result.fail(
          new DocumentPersistenceError(
            'Document was modified by another operation. Please refresh and try again.'
          )
        )
      }
      // Update or insert versions
      for (const version of document.versions) {
        const versionData = DocumentMapper.versionToInsert(version)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (this.client.from(VERSIONS_TABLE) as any).upsert(versionData, {
          onConflict: 'id',
        })
      }

      // Dispatch domain events
      await this.dispatchEvents(document)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new DocumentPersistenceError(
          `Failed to update document: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async delete(id: DocumentId): Promise<Result<void, DocumentPersistenceError>> {
    try {
      // Soft delete - set status to 'archived'
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (this.client.from(DOCUMENTS_TABLE) as any)
        .update({
          status: 'archived',
          updated_at: new Date().toISOString(),
        })
        .eq('id', id.value)

      if (error) {
        return Result.fail(new DocumentPersistenceError(`Failed to delete document: ${error.message}`))
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new DocumentPersistenceError(
          `Failed to delete document: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async hardDelete(id: DocumentId): Promise<Result<void, DocumentPersistenceError>> {
    try {
      // Delete versions first (cascade should handle this, but be explicit)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (this.client.from(VERSIONS_TABLE) as any).delete().eq('document_id', id.value)

      // Delete document
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (this.client.from(DOCUMENTS_TABLE) as any).delete().eq('id', id.value)

      if (error) {
        return Result.fail(new DocumentPersistenceError(`Failed to hard delete document: ${error.message}`))
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new DocumentPersistenceError(
          `Failed to hard delete document: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async countByUser(userId: string, filters?: DocumentFilterOptions): Promise<number> {
    let builder = this.client
      .from(DOCUMENTS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)

    if (filters) {
      builder = this.applyFilters(builder, filters)
    }

    const { count, error } = await builder

    if (error) {
      console.error('countByUser error:', error)
      return 0
    }

    return count ?? 0
  }

  async getStatsByUser(userId: string): Promise<{
    total: number
    byStatus: Record<DocumentStatusType, number>
    byType: Record<DocumentTypeValue, number>
    verified: number
    pending: number
  }> {
    // Get total count
    const { count: total } = await this.client
      .from(DOCUMENTS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)

    // Get counts by status
    const statuses: DocumentStatusType[] = [
      'draft',
      'uploading',
      'uploaded',
      'processing',
      'analyzed',
      'verified',
      'rejected',
      'expired',
      'archived',
    ]
    const byStatus: Record<string, number> = {}
    for (const status of statuses) {
      const { count } = await this.client
        .from(DOCUMENTS_TABLE)
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', status)
      byStatus[status] = count ?? 0
    }

    // Get counts by type
    const types: DocumentTypeValue[] = [
      'bank_statement',
      'proof_of_funds',
      'sponsorship_letter',
      'identity_document',
      'tax_return',
      'employment_letter',
      'scholarship_letter',
      'loan_approval',
      'property_valuation',
      'investment_portfolio',
      'other',
    ]
    const byType: Record<string, number> = {}
    for (const type of types) {
      const { count } = await this.client
        .from(DOCUMENTS_TABLE)
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('type', type)
      byType[type] = count ?? 0
    }

    return {
      total: total ?? 0,
      byStatus: byStatus as Record<DocumentStatusType, number>,
      byType: byType as Record<DocumentTypeValue, number>,
      verified: byStatus['verified'] ?? 0,
      pending: (byStatus['uploaded'] ?? 0) + (byStatus['processing'] ?? 0) + (byStatus['analyzed'] ?? 0),
    }
  }

  // ============ Private Helpers ============

  /**
   * Load document versions
   */
  private async loadVersions(documentId: string): Promise<DocumentVersionPersistenceData[]> {
    const { data, error } = await this.client
      .from(VERSIONS_TABLE)
      .select('*')
      .eq('document_id', documentId)
      .order('version_number', { ascending: true })

    if (error) {
      console.warn('loadVersions error:', error)
      return []
    }

    return (data ?? []) as unknown as DocumentVersionPersistenceData[]
  }

  /**
   * Load share links for a document
   * NOTE: Current schema ties share_links to verifications, not documents directly
   */
  private async loadShareLinks(
    documentId: string,
    verificationId?: string
  ): Promise<ShareLinkPersistenceData[]> {
    if (!verificationId) {
      return []
    }

    const { data, error } = await this.client
      .from(SHARE_LINKS_TABLE)
      .select('*')
      .eq('verification_id', verificationId)

    if (error) {
      console.warn('loadShareLinks error:', error)
      return []
    }

    // Add document_id to each row for mapping
    return ((data ?? []) as unknown as ShareLinkPersistenceData[]).map((row) => ({
      ...row,
      document_id: documentId,
    }))
  }

  /**
   * Load multiple documents with their relations
   */
  private async loadDocumentsWithRelations(rows: DocumentPersistenceData[]): Promise<Document[]> {
    const documents: Document[] = []

    for (const row of rows) {
      const [versions, shareLinks] = await Promise.all([
        this.loadVersions(row.id),
        this.loadShareLinks(row.id, row.verification_id ?? undefined),
      ])

      const document = DocumentMapper.toDomain(row, versions, shareLinks)
      if (document) {
        documents.push(document)
      }
    }

    return documents
  }

  /**
   * Apply filter options to query builder
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: DocumentFilterOptions): any {
    if (filters.userId) {
      query = query.eq('user_id', filters.userId)
    }

    if (filters.status) {
      if (Array.isArray(filters.status)) {
        query = query.in('status', filters.status)
      } else {
        query = query.eq('status', filters.status)
      }
    }

    if (filters.documentType) {
      if (Array.isArray(filters.documentType)) {
        query = query.in('type', filters.documentType)
      } else {
        query = query.eq('type', filters.documentType)
      }
    }

    if (filters.hasVerification !== undefined) {
      if (filters.hasVerification) {
        query = query.not('verification_id', 'is', null)
      } else {
        query = query.is('verification_id', null)
      }
    }

    if (filters.hasCertificate !== undefined) {
      if (filters.hasCertificate) {
        query = query.not('certificate_id', 'is', null)
      } else {
        query = query.is('certificate_id', null)
      }
    }

    if (filters.createdAfter) {
      query = query.gte('created_at', filters.createdAfter.toISOString())
    }

    if (filters.createdBefore) {
      query = query.lte('created_at', filters.createdBefore.toISOString())
    }

    return query
  }

  /**
   * Map sort field to database column
   */
  private mapSortField(field: 'createdAt' | 'updatedAt' | 'name' | 'status'): string {
    const fieldMap: Record<string, string> = {
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      name: 'name',
      status: 'status',
    }
    return fieldMap[field] || 'created_at'
  }
}
