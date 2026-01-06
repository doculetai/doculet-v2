/**
 * Document Context Repositories
 */

export {
  type IDocumentRepository,
  type DocumentFilterOptions,
  type DocumentSortOptions,
  type PaginatedDocuments,
  // Re-export error classes for backward compatibility
  DocumentNotFoundError,
  DocumentPersistenceError,
} from './document-repository'
