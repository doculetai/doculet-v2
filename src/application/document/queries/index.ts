/**
 * Document Queries
 */

export { GetDocumentByIdQuery, GetDocumentByIdHandler } from './get-document-by-id'
export { GetUserDocumentsQuery, GetUserDocumentsHandler } from './get-user-documents'
export { GetSponsorDocumentsQuery, GetSponsorDocumentsHandler, type SponsorSharedDocumentDTO } from './get-sponsor-documents'
export { GetDocumentStatusQuery, GetDocumentStatusHandler } from './get-document-status'
export { GetDocumentVersionsQuery, GetDocumentVersionsHandler } from './get-document-versions'
export { GetShareLinkQuery, GetShareLinkHandler } from './get-share-link'
export { GetDocumentStatisticsQuery, GetDocumentStatisticsHandler } from './get-document-statistics'
export { FindDuplicateDocumentsQuery, FindDuplicateDocumentsHandler } from './find-duplicate-documents'
export {
  SearchDocumentsQuery,
  SearchDocumentsHandler,
  type DocumentSearchCriteria,
  type DocumentSearchSort,
} from './search-documents'

// System Statistics (Admin)
export {
  GetSystemDocumentStatisticsQuery,
  GetSystemDocumentStatisticsHandler,
  type SystemDocumentStatisticsDTO,
} from './get-system-document-statistics'

// Get All Documents (Admin)
export {
  GetAllDocumentsQuery,
  GetAllDocumentsHandler,
  type GetAllDocumentsFilters,
  type GetAllDocumentsSortOptions,
} from './get-all-documents'

// Mappers
export {
  mapDocumentToDTO,
  mapDocumentToSummary,
  mapDocumentToStatusDTO,
  mapVersionToDTO,
  mapExtractedDataToSummary,
  mapShareLinkToDTO,
  mapShareLinkToSummary,
} from './mappers'
