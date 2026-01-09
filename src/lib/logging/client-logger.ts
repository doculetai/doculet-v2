/* eslint-disable no-console */
/**
 * Client-Side Logger
 *
 * Structured logging for client-side components with context tracking.
 * Logs to browser console with structured format for easy debugging.
 */

export interface LogContext {
  userId?: string
  stepId?: string
  userRole?: string
  operation?: string
  [key: string]: unknown
}

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

class ClientLogger {
  private context: LogContext = {}

  constructor(context?: LogContext) {
    this.context = context || {}
  }

  /**
   * Create a child logger with additional context
   */
  child(context: LogContext): ClientLogger {
    return new ClientLogger({ ...this.context, ...context })
  }

  /**
   * Set context
   */
  setContext(context: LogContext): void {
    this.context = { ...this.context, ...context }
  }

  /**
   * Get current context
   */
  getContext(): LogContext {
    return { ...this.context }
  }

  /**
   * Format log entry with timestamp and context
   */
  private formatLog(level: LogLevel, message: string, data?: Record<string, unknown>): void {
    const timestamp = new Date().toISOString()
    const logEntry = {
      timestamp,
      level: level.toUpperCase(),
      message,
      context: this.context,
      ...(data && { data }),
    }

    // Use appropriate console method based on level
    switch (level) {
      case 'debug':
        if (process.env.NODE_ENV === 'development') {
          console.debug(`[${timestamp}] [DEBUG] ${message}`, logEntry)
        }
        break
      case 'info':
        console.info(`[${timestamp}] [INFO] ${message}`, logEntry)
        break
      case 'warn':
        console.warn(`[${timestamp}] [WARN] ${message}`, logEntry)
        break
      case 'error':
        console.error(`[${timestamp}] [ERROR] ${message}`, logEntry)
        break
    }
  }

  debug(message: string, data?: Record<string, unknown>): void {
    this.formatLog('debug', message, data)
  }

  info(message: string, data?: Record<string, unknown>): void {
    this.formatLog('info', message, data)
  }

  warn(message: string, data?: Record<string, unknown>): void {
    this.formatLog('warn', message, data)
  }

  error(message: string, error?: Error | unknown, data?: Record<string, unknown>): void {
    const errorData = {
      ...data,
      ...(error instanceof Error
        ? {
            errorName: error.name,
            errorMessage: error.message,
            errorStack: error.stack,
          }
        : { error }),
    }
    this.formatLog('error', message, errorData)
  }
}

// Create default logger instance
export const logger = new ClientLogger()

// Create logger factory
export function createLogger(context?: LogContext): ClientLogger {
  return new ClientLogger(context)
}

