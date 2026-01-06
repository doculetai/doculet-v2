/**
 * Document Read Model Interface
 *
 * Following CQRS principles, this read model separates query concerns from the
 * repository pattern (which should only return aggregates). Read models provide
 * optimized projections for query operations.
 *
 * The read model is responsible for:
 * - Providing document statistics for dashboards
 * - Fetching document summaries without loading full aggregates
 * - Filtering documents by status for list views
 */

// ============================================================================
// DTOs
// ============================================================================

/**
 * Document statistics data transfer object
 *
 * Provides aggregated document metrics for dashboard displays
 * and reporting purposes.
 */
export interface DocumentStatsDTO {
  /**
   * Total number of documents for the user
   */
  totalDocuments: number

  /**
   * Number of documents that have been verified
   */
  verifiedCount: number

  /**
   * Number of documents pending verification
   */
  pendingCount: number

  /**
   * Number of documents that were rejected
   */
  rejectedCount: number
}

/**
 * Document summary data transfer object
 *
 * Lightweight representation of a document for list displays.
 * Contains only essential fields without full document content.
 */
export interface DocumentSummaryDTO {
  /**
   * Unique identifier for the document
   */
  id: string

  /**
   * Display name of the document
   */
  name: string

  /**
   * Document type (e.g., 'passport', 'transcript', 'certificate')
   */
  type: string

  /**
   * Current verification status
   */
  status: string

  /**
   * When the document was uploaded
   */
  uploadedAt: Date
}

// ============================================================================
// Read Model Interface
// ============================================================================

/**
 * Document Read Model Interface
 *
 * Provides query operations for document data without requiring
 * full aggregate hydration. Implementations may use optimized
 * database views or cached projections.
 *
 * @example
 * ```typescript
 * const readModel = container.get<IDocumentReadModel>(TYPES.IDocumentReadModel)
 * const stats = await readModel.getDocumentStats(userId)
 * const pending = await readModel.getDocumentsByStatus(userId, 'pending')
 * ```
 */
export interface IDocumentReadModel {
  /**
   * Get document statistics for a user
   *
   * @param userId - The user's unique identifier
   * @returns Document statistics including counts by status
   */
  getDocumentStats(userId: string): Promise<DocumentStatsDTO>

  /**
   * Get documents filtered by status
   *
   * @param userId - The user's unique identifier
   * @param status - The status to filter by (e.g., 'pending', 'verified', 'rejected')
   * @returns Array of document summaries matching the status
   */
  getDocumentsByStatus(
    userId: string,
    status: string
  ): Promise<DocumentSummaryDTO[]>
}
