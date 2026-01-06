/**
 * Document Application Layer
 *
 * Commands, Queries, DTOs, and Mappers for document operations.
 */

// DTOs
export type {
  DocumentDTO,
  DocumentSummaryDTO,
  DocumentVersionDTO,
  ExtractedDataSummaryDTO,
  DocumentStatusDTO,
  DocumentStatisticsDTO,
  ShareLinkDTO,
  ShareLinkSummaryDTO,
  ShareLinkAccessDTO,
  ShareLinkViewDTO,
} from './dto'

// Commands
export {
  // Upload
  UploadDocumentCommand,
  UploadDocumentHandler,
  // Analysis
  StartAnalysisCommand,
  StartAnalysisHandler,
  RecordExtractedDataCommand,
  RecordExtractedDataHandler,
  type ExtractedAmountInput,
  // Verification status
  MarkDocumentVerifiedCommand,
  MarkDocumentVerifiedHandler,
  RejectDocumentCommand,
  RejectDocumentHandler,
  ArchiveDocumentCommand,
  ArchiveDocumentHandler,
  // Share links
  CreateShareLinkCommand,
  CreateShareLinkHandler,
  type ShareLinkSettingsInput,
  RevokeShareLinkCommand,
  RevokeShareLinkHandler,
  RecordShareLinkAccessCommand,
  RecordShareLinkAccessHandler,
  // Versioning
  AddDocumentVersionCommand,
  AddDocumentVersionHandler,
  // Metadata
  UpdateDocumentMetadataCommand,
  UpdateDocumentMetadataHandler,
} from './commands'

// Queries
export {
  GetDocumentByIdQuery,
  GetDocumentByIdHandler,
  GetUserDocumentsQuery,
  GetUserDocumentsHandler,
  GetSponsorDocumentsQuery,
  GetSponsorDocumentsHandler,
  GetDocumentStatusQuery,
  GetDocumentStatusHandler,
  GetDocumentVersionsQuery,
  GetDocumentVersionsHandler,
  GetShareLinkQuery,
  GetShareLinkHandler,
  GetDocumentStatisticsQuery,
  GetDocumentStatisticsHandler,
  FindDuplicateDocumentsQuery,
  FindDuplicateDocumentsHandler,
  // Legacy mappers (functions) - kept for backward compatibility
  mapDocumentToDTO,
  mapDocumentToSummary,
  mapDocumentToStatusDTO,
  mapVersionToDTO,
  mapExtractedDataToSummary,
  mapShareLinkToDTO,
  mapShareLinkToSummary,
} from './queries'

// Mappers (class-based)
export {
  DocumentMapper,
  documentMapper,
  DocumentSummaryMapper,
  documentSummaryMapper,
  ShareLinkMapper,
  shareLinkMapper,
  ShareLinkSummaryMapper,
  shareLinkSummaryMapper,
} from './mappers'
