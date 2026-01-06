/**
 * Audit Application Layer
 *
 * Provides CQRS commands and queries for audit log management.
 * The Audit context is immutable - logs can only be created, never modified or deleted.
 */

// DTOs
export type {
  AuditLogDTO,
  AuditLogSummaryDTO,
  ActorDTO,
  ActorSummaryDTO,
  ResourceChangeDTO,
  AuditStatsDTO,
  PaginatedAuditLogsDTO,
  ActivityTimelineItemDTO,
  ActivityTimelineDTO,
  ResourceHistoryItemDTO,
  ResourceHistoryDTO,
} from './dto'

// Commands
export {
  CreateAuditLogCommand,
  CreateAuditLogHandler,
  CreateAuditLogBatchCommand,
  CreateAuditLogBatchHandler,
  type ActorInput,
  type ChangeInput,
  type AuditLogInput,
} from './commands'

// Queries
export {
  // Mappers
  mapAuditLogToDTO,
  mapAuditLogToSummary,
  mapActorToDTO,
  mapActorToSummary,
  mapResourceChangeToDTO,
  mapAuditLogsToSummaries,
  mapAuditLogsToTimelineItems,
  mapAuditLogsToHistoryItems,
  // Get By ID
  GetAuditLogByIdQuery,
  GetAuditLogByIdHandler,
  // Search
  SearchAuditLogsQuery,
  SearchAuditLogsHandler,
  type SearchAuditLogsOptions,
  // Get By Actor
  GetAuditLogsByActorQuery,
  GetAuditLogsByActorHandler,
  // Get By Resource
  GetAuditLogsByResourceQuery,
  GetAuditLogsByResourceHandler,
  // Get Critical
  GetCriticalAuditLogsQuery,
  GetCriticalAuditLogsHandler,
  type GetCriticalOptions,
  // Get Stats
  GetAuditStatsQuery,
  GetAuditStatsHandler,
  type GetStatsOptions,
  // Get Activity Timeline
  GetActivityTimelineQuery,
  GetActivityTimelineHandler,
  type GetActivityTimelineOptions,
  // Get Resource History
  GetResourceHistoryQuery,
  GetResourceHistoryHandler,
  type GetResourceHistoryOptions,
} from './queries'
