/* eslint-disable no-console */
import { ILogger, LogContext } from '@/application/shared/logging'

export class ConsoleLogger implements ILogger {
  private context?: LogContext

  constructor(context?: LogContext) {
    this.context = context
  }

  debug(message: string, data?: Record<string, unknown>): void {
    if (process.env.NODE_ENV === 'development') {
      const formatted = this.formatMessage('DEBUG', message)
      console.debug(formatted, { ...this.context, ...data })
      // Also use console.log for better visibility in some terminals
      console.log(formatted, { ...this.context, ...data })
    }
  }

  info(message: string, data?: Record<string, unknown>): void {
    const formatted = this.formatMessage('INFO', message)
    console.info(formatted, { ...this.context, ...data })
    // Also use console.log for better visibility in some terminals
    console.log(formatted, { ...this.context, ...data })
  }

  warn(message: string, data?: Record<string, unknown>): void {
    const formatted = this.formatMessage('WARN', message)
    console.warn(formatted, { ...this.context, ...data })
    // Also use console.log for better visibility in some terminals
    console.log(formatted, { ...this.context, ...data })
  }

  error(message: string, error?: Error, data?: Record<string, unknown>): void {
    const formatted = this.formatMessage('ERROR', message)
    console.error(formatted, error, { ...this.context, ...data })
    // Also use console.log for better visibility in some terminals
    console.log(formatted, error, { ...this.context, ...data })
  }

  child(context: LogContext): ILogger {
    return new ConsoleLogger({ ...this.context, ...context })
  }

  setContext(context: LogContext): void {
    this.context = { ...this.context, ...context }
  }

  getContext(): LogContext | undefined {
    return this.context
  }

  private formatMessage(level: string, message: string): string {
    const timestamp = new Date().toISOString()
    return `[${timestamp}] [${level}] ${message}`
  }
}

export function createConsoleLogger(context?: LogContext): ILogger {
  return new ConsoleLogger(context)
}
