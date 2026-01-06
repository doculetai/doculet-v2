import { SimpleMediator } from '../shared/cqrs/mediator'
import { createCachedQueryHandler, userCacheKey, userCacheTags } from '../shared/decorators/cached-query'
import { CacheTTL } from '@/infrastructure/cache/cache-keys'

import type { IDocumentRepository } from '@/domain/document/repositories'

// Document Handlers
import {
  UploadDocumentHandler,
  StartAnalysisHandler,
  RecordExtractedDataHandler,
  MarkDocumentVerifiedHandler,
  RejectDocumentHandler,
  ArchiveDocumentHandler,
  CreateShareLinkHandler,
  RevokeShareLinkHandler,
  RecordShareLinkAccessHandler,
  AddDocumentVersionHandler,
  UpdateDocumentMetadataHandler,
} from './commands'

import {
  GetDocumentByIdHandler,
  GetUserDocumentsHandler,
  GetUserDocumentsQuery,
  GetSponsorDocumentsHandler,
  GetDocumentStatusHandler,
  GetDocumentVersionsHandler,
  GetShareLinkHandler,
  GetDocumentStatisticsHandler,
  FindDuplicateDocumentsHandler,
  SearchDocumentsHandler,
  GetAllDocumentsHandler,
} from './queries'

// System Statistics Handlers
import { GetSystemDocumentStatisticsHandler } from './queries/get-system-document-statistics'
import type { SupabaseClient } from '@supabase/supabase-js'

export interface DocumentHandlerDependencies {
  documentRepository: IDocumentRepository
  supabaseClient?: SupabaseClient // For specific handlers that need direct Supabase access
}

export function registerDocumentHandlers(mediator: SimpleMediator, deps: DocumentHandlerDependencies): void {
  // =========================================================================
  // Document Command Handlers
  // =========================================================================

  mediator.registerCommandHandler('document.upload', () => new UploadDocumentHandler(deps.documentRepository))
  mediator.registerCommandHandler('document.startAnalysis', () => new StartAnalysisHandler(deps.documentRepository))
  mediator.registerCommandHandler('document.recordExtractedData', () => new RecordExtractedDataHandler(deps.documentRepository))
  mediator.registerCommandHandler('document.markVerified', () => new MarkDocumentVerifiedHandler(deps.documentRepository))
  mediator.registerCommandHandler('document.reject', () => new RejectDocumentHandler(deps.documentRepository))
  mediator.registerCommandHandler('document.archive', () => new ArchiveDocumentHandler(deps.documentRepository))
  mediator.registerCommandHandler('document.createShareLink', () => new CreateShareLinkHandler(deps.documentRepository))
  mediator.registerCommandHandler('document.revokeShareLink', () => new RevokeShareLinkHandler(deps.documentRepository))
  mediator.registerCommandHandler('document.recordShareLinkAccess', () => new RecordShareLinkAccessHandler(deps.documentRepository))
  mediator.registerCommandHandler('document.addVersion', () => new AddDocumentVersionHandler(deps.documentRepository))
  mediator.registerCommandHandler('document.updateMetadata', () => new UpdateDocumentMetadataHandler(deps.documentRepository))

  // =========================================================================
  // Document Query Handlers
  // =========================================================================

  mediator.registerQueryHandler('document.getById', () => new GetDocumentByIdHandler(deps.documentRepository))
  // Apply caching to GetUserDocumentsHandler (30s TTL, user-scoped)
  mediator.registerQueryHandler('document.getUserDocuments', () => {
    const handler = new GetUserDocumentsHandler(deps.documentRepository)
    return createCachedQueryHandler(handler, {
      key: (query) => {
        const q = query as GetUserDocumentsQuery
        const optionsKey = q.options
          ? JSON.stringify({
              status: q.options.status,
              documentType: q.options.documentType,
              page: q.options.page,
              limit: q.options.limit,
            })
          : 'default'
        return userCacheKey('docs', q.userId, optionsKey)
      },
      ttlSeconds: CacheTTL.shortTerm, // 30 seconds
      tags: (query) => {
        const q = query as GetUserDocumentsQuery
        return userCacheTags(q.userId, 'documents')
      },
    })
  })
  mediator.registerQueryHandler('document.getSponsorDocuments', () => new GetSponsorDocumentsHandler())
  mediator.registerQueryHandler('document.getStatus', () => new GetDocumentStatusHandler(deps.documentRepository))
  mediator.registerQueryHandler('document.getVersions', () => new GetDocumentVersionsHandler(deps.documentRepository))
  mediator.registerQueryHandler('document.getShareLink', () => new GetShareLinkHandler(deps.documentRepository))
  mediator.registerQueryHandler('document.getStatistics', () => new GetDocumentStatisticsHandler(deps.documentRepository))
  mediator.registerQueryHandler('document.findDuplicates', () => new FindDuplicateDocumentsHandler(deps.documentRepository))
  mediator.registerQueryHandler('document.searchDocuments', () => new SearchDocumentsHandler(deps.documentRepository))

  // =========================================================================
  // Admin Document Query Handlers
  // =========================================================================

  if (deps.supabaseClient) {
    const supabaseClient = deps.supabaseClient;
    mediator.registerCommandHandler('document.getAllDocuments', () => new GetAllDocumentsHandler(supabaseClient));
    mediator.registerCommandHandler('document.getSystemDocumentStatistics', () => new GetSystemDocumentStatisticsHandler(supabaseClient));
  }
}
