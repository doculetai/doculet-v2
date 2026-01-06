/**
 * Audit Queries
 */

// Mappers
export {
  mapAuditLogToDTO,
  mapAuditLogToSummary,
  mapActorToDTO,
  mapActorToSummary,
  mapResourceChangeToDTO,
  mapAuditLogToTimelineItem,
  mapAuditLogToHistoryItem,
  mapAuditLogsToSummaries,
  mapAuditLogsToTimelineItems,
  mapAuditLogsToHistoryItems,
} from './mappers'

// Get By ID
export {
  GetAuditLogByIdQuery,
  GetAuditLogByIdHandler,
} from './get-audit-log-by-id'

// Search
export {
  SearchAuditLogsQuery,
  SearchAuditLogsHandler,
  type SearchAuditLogsOptions,
} from './search-audit-logs'

// Get By Actor
export {
  GetAuditLogsByActorQuery,
  GetAuditLogsByActorHandler,
} from './get-audit-logs-by-actor'

// Get By Resource
export {
  GetAuditLogsByResourceQuery,
  GetAuditLogsByResourceHandler,
} from './get-audit-logs-by-resource'

// Get Critical
export {
  GetCriticalAuditLogsQuery,
  GetCriticalAuditLogsHandler,
  type GetCriticalOptions,
} from './get-critical-audit-logs'

// Get Stats
export {
  GetAuditStatsQuery,
  GetAuditStatsHandler,
  type GetStatsOptions,
} from './get-audit-stats'

// Get Activity Timeline
export {
  GetActivityTimelineQuery,
  GetActivityTimelineHandler,
  type GetActivityTimelineOptions,
} from './get-activity-timeline'

// Get Resource History
export {
  GetResourceHistoryQuery,
  GetResourceHistoryHandler,
  type GetResourceHistoryOptions,
} from './get-resource-history'
