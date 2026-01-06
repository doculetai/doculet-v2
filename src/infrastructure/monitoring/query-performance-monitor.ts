/**
 * Query Performance Monitor
 *
 * Tracks database query performance, detects N+1 patterns, and identifies optimization opportunities.
 * Logs query timing, counts, and patterns for analysis.
 */

export interface QueryMetrics {
  operation: string
  table: string
  queryType: 'select' | 'insert' | 'update' | 'delete' | 'rpc'
  duration: number // milliseconds
  timestamp: number
  location: string
  queryCount?: number
  rowCount?: number
  error?: string
}

export interface OperationMetrics {
  operationId: string
  operationName: string
  startTime: number
  endTime?: number
  duration?: number
  queryCount: number
  queries: QueryMetrics[]
  location: string
  metadata?: Record<string, unknown>
}

class QueryPerformanceMonitor {
  private activeOperations: Map<string, OperationMetrics> = new Map()
  private queryLog: QueryMetrics[] = []
  private readonly maxLogSize = 1000
  private readonly slowQueryThreshold = 1000 // 1 second

  /**
   * Start tracking an operation
   */
  startOperation(operationId: string, operationName: string, location: string, metadata?: Record<string, unknown>): void {
    this.activeOperations.set(operationId, {
      operationId,
      operationName,
      startTime: Date.now(),
      queryCount: 0,
      queries: [],
      location,
      metadata,
    })
  }

  /**
   * Record a query execution
   */
  recordQuery(metrics: QueryMetrics): void {
    const operationId = this.getCurrentOperationId()
    
    // Add to query log
    this.queryLog.push(metrics)
    if (this.queryLog.length > this.maxLogSize) {
      this.queryLog.shift()
    }

    // Add to active operation if exists
    if (operationId) {
      const operation = this.activeOperations.get(operationId)
      if (operation) {
        operation.queryCount++
        operation.queries.push(metrics)
      }
    }

    // Log slow queries
    if (metrics.duration > this.slowQueryThreshold) {
      this.logSlowQuery(metrics)
    }

    // Send to debug log endpoint
    this.sendToDebugLog(metrics)
  }

  /**
   * End tracking an operation
   */
  endOperation(operationId: string): OperationMetrics | null {
    const operation = this.activeOperations.get(operationId)
    if (!operation) {
      return null
    }

    operation.endTime = Date.now()
    operation.duration = operation.endTime - operation.startTime

    // Detect N+1 patterns
    const nPlusOnePatterns = this.detectNPlusOnePatterns(operation)
    if (nPlusOnePatterns.length > 0) {
      this.logNPlusOnePattern(operation, nPlusOnePatterns)
    }

    // Send operation summary to debug log
    this.sendOperationSummary(operation)

    this.activeOperations.delete(operationId)
    return operation
  }

  /**
   * Get current operation ID from async context (simplified - uses last active)
   */
  private getCurrentOperationId(): string | null {
    // In a real implementation, this would use AsyncLocalStorage
    // For now, return the most recent operation
    const operations = Array.from(this.activeOperations.values())
    return operations[operations.length - 1]?.operationId ?? null
  }

  /**
   * Detect N+1 query patterns
   */
  private detectNPlusOnePatterns(operation: OperationMetrics): Array<{ table: string; count: number }> {
    const tableCounts = new Map<string, number>()
    
    operation.queries.forEach((query) => {
      if (query.queryType === 'select') {
        const count = tableCounts.get(query.table) || 0
        tableCounts.set(query.table, count + 1)
      }
    })

    // N+1 pattern: same table queried many times (threshold: 5+ queries)
    const patterns: Array<{ table: string; count: number }> = []
    tableCounts.forEach((count, table) => {
      if (count >= 5) {
        patterns.push({ table, count })
      }
    })

    return patterns
  }

  /**
   * Log slow query
   */
  private logSlowQuery(metrics: QueryMetrics): void {
    console.warn('[Performance] Slow query detected:', {
      operation: metrics.operation,
      table: metrics.table,
      duration: `${metrics.duration}ms`,
      location: metrics.location,
    })
  }

  /**
   * Log N+1 pattern
   */
  private logNPlusOnePattern(operation: OperationMetrics, patterns: Array<{ table: string; count: number }>): void {
    console.warn('[Performance] N+1 query pattern detected:', {
      operation: operation.operationName,
      location: operation.location,
      patterns: patterns.map((p) => `${p.table}: ${p.count} queries`),
      totalQueries: operation.queryCount,
      duration: `${operation.duration}ms`,
    })
  }

  /**
   * Send query metrics to debug log
   */
  private sendToDebugLog(metrics: QueryMetrics): void {
    try {
      fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: metrics.location,
          message: 'Query executed',
          data: {
            operation: metrics.operation,
            table: metrics.table,
            queryType: metrics.queryType,
            duration: metrics.duration,
            queryCount: metrics.queryCount,
            rowCount: metrics.rowCount,
            error: metrics.error,
          },
          timestamp: metrics.timestamp,
          sessionId: 'debug-session',
          runId: 'perf-monitoring',
          hypothesisId: 'PERF',
        }),
      }).catch(() => {})
    } catch {
      // Ignore errors
    }
  }

  /**
   * Send operation summary to debug log
   */
  private sendOperationSummary(operation: OperationMetrics): void {
    try {
      fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: operation.location,
          message: 'Operation completed',
          data: {
            operationName: operation.operationName,
            duration: operation.duration,
            queryCount: operation.queryCount,
            queriesByTable: this.groupQueriesByTable(operation.queries),
            metadata: operation.metadata,
          },
          timestamp: Date.now(),
          sessionId: 'debug-session',
          runId: 'perf-monitoring',
          hypothesisId: 'PERF',
        }),
      }).catch(() => {})
    } catch {
      // Ignore errors
    }
  }

  /**
   * Group queries by table for analysis
   */
  private groupQueriesByTable(queries: QueryMetrics[]): Record<string, { count: number; totalDuration: number }> {
    const grouped: Record<string, { count: number; totalDuration: number }> = {}
    
    queries.forEach((query) => {
      if (!grouped[query.table]) {
        grouped[query.table] = { count: 0, totalDuration: 0 }
      }
      grouped[query.table].count++
      grouped[query.table].totalDuration += query.duration
    })

    return grouped
  }

  /**
   * Get performance statistics
   */
  getStats(): {
    activeOperations: number
    totalQueries: number
    slowQueries: number
    averageQueryDuration: number
  } {
    const slowQueries = this.queryLog.filter((q) => q.duration > this.slowQueryThreshold).length
    const totalDuration = this.queryLog.reduce((sum, q) => sum + q.duration, 0)
    const averageDuration = this.queryLog.length > 0 ? totalDuration / this.queryLog.length : 0

    return {
      activeOperations: this.activeOperations.size,
      totalQueries: this.queryLog.length,
      slowQueries,
      averageQueryDuration: Math.round(averageDuration),
    }
  }

  /**
   * Clear logs
   */
  clearLogs(): void {
    this.queryLog = []
    this.activeOperations.clear()
  }
}

export const queryPerformanceMonitor = new QueryPerformanceMonitor()

/**
 * Decorator/wrapper to track query performance
 */
export async function trackQuery<T>(
  operation: string,
  table: string,
  queryType: QueryMetrics['queryType'],
  location: string,
  queryFn: () => Promise<T>
): Promise<T> {
  const startTime = Date.now()
  const timestamp = Date.now()

  try {
    const result = await queryFn()
    const duration = Date.now() - startTime

    queryPerformanceMonitor.recordQuery({
      operation,
      table,
      queryType,
      duration,
      timestamp,
      location,
      rowCount: Array.isArray(result) ? result.length : result ? 1 : 0,
    })

    return result
  } catch (error) {
    const duration = Date.now() - startTime

    queryPerformanceMonitor.recordQuery({
      operation,
      table,
      queryType,
      duration,
      timestamp,
      location,
      error: error instanceof Error ? error.message : 'Unknown error',
    })

    throw error
  }
}

