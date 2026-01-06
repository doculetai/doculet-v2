/**
 * Logger Interface
 *
 * Defines the contract for application logging following Clean Architecture.
 * This interface belongs in the application layer and is implemented by
 * infrastructure (console, file, external services like DataDog, etc.).
 *
 * Design principles:
 * - Structured logging with context for correlation and filtering
 * - Hierarchical loggers via child() for request/operation scoping
 * - Log levels aligned with standard severity levels
 */

// ============================================================================
// Types
// ============================================================================

/**
 * Log context provides structured metadata for log entries
 *
 * Context flows through the application and helps with:
 * - Request tracing via correlationId
 * - User activity tracking via userId
 * - Domain event correlation via aggregateId
 * - Custom metadata for specific operations
 */
export interface LogContext {
  /**
   * Unique identifier for tracing a request across services
   * Typically set at the API boundary and propagated through all operations
   */
  correlationId?: string

  /**
   * The authenticated user's ID
   */
  userId?: string

  /**
   * The ID of the aggregate being operated on
   */
  aggregateId?: string

  /**
   * The type of aggregate (e.g., 'User', 'Wallet', 'Transaction')
   */
  aggregateType?: string

  /**
   * The operation or use case being executed
   */
  operation?: string

  /**
   * Request ID from the HTTP layer
   */
  requestId?: string

  /**
   * Session ID for multi-request user sessions
   */
  sessionId?: string

  /**
   * Additional custom metadata
   */
  [key: string]: unknown
}

/**
 * Log levels in order of severity
 */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

/**
 * Structured log entry
 */
export interface LogEntry {
  level: LogLevel
  message: string
  timestamp: Date
  context?: LogContext
  error?: Error
  data?: Record<string, unknown>
}

// ============================================================================
// Logger Interface
// ============================================================================

/**
 * Logger Interface
 *
 * Provides structured logging with context propagation and child loggers.
 */
export interface ILogger {
  /**
   * Log debug-level message
   *
   * Use for detailed diagnostic information useful during development.
   * These logs are typically disabled in production.
   *
   * @param message - Human-readable log message
   * @param data - Optional structured data to include
   *
   * @example
   * ```typescript
   * logger.debug('Processing user registration', { email: user.email })
   * ```
   */
  debug(message: string, data?: Record<string, unknown>): void

  /**
   * Log info-level message
   *
   * Use for general operational messages that highlight progress.
   * These are the standard production logs.
   *
   * @param message - Human-readable log message
   * @param data - Optional structured data to include
   *
   * @example
   * ```typescript
   * logger.info('User registered successfully', { userId: user.id })
   * ```
   */
  info(message: string, data?: Record<string, unknown>): void

  /**
   * Log warn-level message
   *
   * Use for potentially harmful situations that don't prevent operation
   * but should be investigated.
   *
   * @param message - Human-readable log message
   * @param data - Optional structured data to include
   *
   * @example
   * ```typescript
   * logger.warn('Rate limit approaching', { current: 95, limit: 100 })
   * ```
   */
  warn(message: string, data?: Record<string, unknown>): void

  /**
   * Log error-level message
   *
   * Use for error events that might still allow the application to continue.
   * Always include the error object when available.
   *
   * @param message - Human-readable log message
   * @param error - Optional error object
   * @param data - Optional structured data to include
   *
   * @example
   * ```typescript
   * logger.error('Failed to process payment', error, { orderId: order.id })
   * ```
   */
  error(message: string, error?: Error, data?: Record<string, unknown>): void

  /**
   * Create a child logger with additional context
   *
   * Child loggers inherit parent context and add their own.
   * Useful for scoping logs to a specific operation or request.
   *
   * @param context - Additional context to merge with parent context
   * @returns A new logger instance with merged context
   *
   * @example
   * ```typescript
   * // At API boundary
   * const requestLogger = logger.child({
   *   correlationId: req.headers['x-correlation-id'],
   *   userId: req.user?.id,
   * })
   *
   * // In use case
   * const operationLogger = requestLogger.child({
   *   operation: 'CreateWallet',
   *   aggregateId: walletId,
   * })
   *
   * operationLogger.info('Wallet created') // Has all context
   * ```
   */
  child(context: LogContext): ILogger

  /**
   * Set or update the logger's context
   *
   * @param context - Context to merge with existing context
   */
  setContext(context: LogContext): void

  /**
   * Get the current logger context
   *
   * @returns Current context or undefined if no context set
   */
  getContext(): LogContext | undefined
}
