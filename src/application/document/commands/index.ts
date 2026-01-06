/**
 * Document Commands
 */

// Upload
export { UploadDocumentCommand, UploadDocumentHandler } from './upload-document'

// Analysis
export { StartAnalysisCommand, StartAnalysisHandler } from './start-analysis'
export {
  RecordExtractedDataCommand,
  RecordExtractedDataHandler,
  type ExtractedAmountInput,
} from './record-extracted-data'

// Verification status
export { MarkDocumentVerifiedCommand, MarkDocumentVerifiedHandler } from './mark-verified'
export { RejectDocumentCommand, RejectDocumentHandler } from './reject-document'
export { ArchiveDocumentCommand, ArchiveDocumentHandler } from './archive-document'

// Share links
export {
  CreateShareLinkCommand,
  CreateShareLinkHandler,
  type ShareLinkSettingsInput,
} from './create-share-link'
export { RevokeShareLinkCommand, RevokeShareLinkHandler } from './revoke-share-link'
export { RecordShareLinkAccessCommand, RecordShareLinkAccessHandler } from './record-share-link-access'

// Versioning
export { AddDocumentVersionCommand, AddDocumentVersionHandler } from './add-version'

// Metadata
export { UpdateDocumentMetadataCommand, UpdateDocumentMetadataHandler } from './update-metadata'

// Saga-integrated commands
export {
  VerifyDocumentWithSagaCommand,
  VerifyDocumentWithSagaHandler,
  RetryDocumentVerificationCommand,
  RetryDocumentVerificationHandler,
  type VerifyDocumentWithSagaResult,
  type VerifyDocumentWithSagaHandlerDeps,
} from './verify-document-with-saga'
