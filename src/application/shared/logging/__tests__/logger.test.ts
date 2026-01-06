/**
 * Logger Tests
 *
 * Tests for the ConsoleLogger implementation of ILogger interface.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ConsoleLogger } from '@/infrastructure/logging/console-logger'
import type { ILogger, LogContext } from '@/application/shared/logging'

describe('ConsoleLogger', () => {
  let consoleSpy: {
    debug: ReturnType<typeof vi.spyOn>
    info: ReturnType<typeof vi.spyOn>
    warn: ReturnType<typeof vi.spyOn>
    error: ReturnType<typeof vi.spyOn>
  }

  const originalNodeEnv = process.env.NODE_ENV

  beforeEach(() => {
    // Spy on console methods
    consoleSpy = {
      debug: vi.spyOn(console, 'debug').mockImplementation(() => {}),
      info: vi.spyOn(console, 'info').mockImplementation(() => {}),
      warn: vi.spyOn(console, 'warn').mockImplementation(() => {}),
      error: vi.spyOn(console, 'error').mockImplementation(() => {}),
    }
  })

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv
  })

  describe('constructor', () => {
    it('should create logger with default options', () => {
      const logger = new ConsoleLogger()
      expect(logger).toBeDefined()
      expect(logger.getContext()).toBeUndefined()
    })

    it('should create logger with initial context', () => {
      const logger = new ConsoleLogger({ userId: 'user-1' })
      expect(logger.getContext()).toEqual({ userId: 'user-1' })
    })
  })

  describe('log methods', () => {
    it('should log debug messages in development mode', () => {
      process.env.NODE_ENV = 'development'
      const logger = new ConsoleLogger()
      logger.debug('Debug message')
      expect(consoleSpy.debug).toHaveBeenCalled()
    })

    it('should not log debug messages in production mode', () => {
      process.env.NODE_ENV = 'production'
      const logger = new ConsoleLogger()
      logger.debug('Debug message')
      expect(consoleSpy.debug).not.toHaveBeenCalled()
    })

    it('should log info messages', () => {
      const logger = new ConsoleLogger()
      logger.info('Info message')
      expect(consoleSpy.info).toHaveBeenCalled()
    })

    it('should log warn messages', () => {
      const logger = new ConsoleLogger()
      logger.warn('Warning message')
      expect(consoleSpy.warn).toHaveBeenCalled()
    })

    it('should log error messages', () => {
      const logger = new ConsoleLogger()
      logger.error('Error message')
      expect(consoleSpy.error).toHaveBeenCalled()
    })

    it('should log error with Error object', () => {
      const logger = new ConsoleLogger()
      const error = new Error('Test error')
      logger.error('Error occurred', error)
      expect(consoleSpy.error).toHaveBeenCalled()
    })

    it('should log with structured data', () => {
      const logger = new ConsoleLogger()
      logger.info('User action', { action: 'login', userId: 'user-123' })
      expect(consoleSpy.info).toHaveBeenCalled()
    })

    it('should include context in log output', () => {
      const logger = new ConsoleLogger({ correlationId: 'corr-123' })
      logger.info('Test message')
      expect(consoleSpy.info).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ correlationId: 'corr-123' })
      )
    })

    it('should merge context with data in log output', () => {
      const logger = new ConsoleLogger({ userId: 'user-1' })
      logger.info('Test message', { action: 'test' })
      expect(consoleSpy.info).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ userId: 'user-1', action: 'test' })
      )
    })
  })

  describe('child', () => {
    it('should create child logger with merged context', () => {
      const logger = new ConsoleLogger({ userId: 'user-1' })
      const child = logger.child({ operation: 'test' })

      expect(child.getContext()).toEqual({
        userId: 'user-1',
        operation: 'test',
      })
    })

    it('should not modify parent context when creating child', () => {
      const logger = new ConsoleLogger({ userId: 'user-1' })
      logger.child({ operation: 'test' })

      expect(logger.getContext()).toEqual({ userId: 'user-1' })
    })

    it('should create nested children with accumulated context', () => {
      const logger = new ConsoleLogger({ correlationId: 'corr-1' })
      const child1 = logger.child({ userId: 'user-1' })
      const child2 = child1.child({ operation: 'payment' })

      expect(child2.getContext()).toEqual({
        correlationId: 'corr-1',
        userId: 'user-1',
        operation: 'payment',
      })
    })

    it('should allow child to override parent context values', () => {
      const logger = new ConsoleLogger({ userId: 'user-1' })
      const child = logger.child({ userId: 'user-2' })

      expect(child.getContext()).toEqual({ userId: 'user-2' })
    })

    it('should create independent child logger', () => {
      const logger = new ConsoleLogger()
      const child = logger.child({ operation: 'test' })

      // Child should be a separate instance
      expect(child).not.toBe(logger)
      expect(child).toBeInstanceOf(ConsoleLogger)
    })
  })

  describe('setContext', () => {
    it('should set initial context', () => {
      const logger = new ConsoleLogger()
      logger.setContext({ userId: 'user-1' })

      expect(logger.getContext()).toEqual({ userId: 'user-1' })
    })

    it('should merge with existing context', () => {
      const logger = new ConsoleLogger({ correlationId: 'corr-1' })
      logger.setContext({ userId: 'user-1' })

      expect(logger.getContext()).toEqual({
        correlationId: 'corr-1',
        userId: 'user-1',
      })
    })

    it('should override existing context values', () => {
      const logger = new ConsoleLogger({ userId: 'user-1' })
      logger.setContext({ userId: 'user-2' })

      expect(logger.getContext()).toEqual({ userId: 'user-2' })
    })
  })

  describe('getContext', () => {
    it('should return undefined when no context is set', () => {
      const logger = new ConsoleLogger()
      expect(logger.getContext()).toBeUndefined()
    })

    it('should return context when set', () => {
      const context: LogContext = { userId: 'user-1' }
      const logger = new ConsoleLogger(context)

      const retrievedContext = logger.getContext()
      expect(retrievedContext).toEqual(context)
    })

    it('should return a reference (not a copy) of the context', () => {
      // The implementation returns the direct reference
      const logger = new ConsoleLogger({ userId: 'user-1' })
      const context1 = logger.getContext()
      const context2 = logger.getContext()
      expect(context1).toBe(context2)
    })
  })

  describe('message formatting', () => {
    it('should format messages with timestamp and level', () => {
      const logger = new ConsoleLogger()
      logger.info('Test message')

      const callArg = consoleSpy.info.mock.calls[0][0]
      // Format: [ISO8601] [LEVEL] message
      expect(callArg).toMatch(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z\] \[INFO\] Test message/)
    })

    it('should use correct level prefix for each log level', () => {
      process.env.NODE_ENV = 'development'
      const logger = new ConsoleLogger()

      logger.debug('debug')
      logger.info('info')
      logger.warn('warn')
      logger.error('error')

      expect(consoleSpy.debug.mock.calls[0][0]).toContain('[DEBUG]')
      expect(consoleSpy.info.mock.calls[0][0]).toContain('[INFO]')
      expect(consoleSpy.warn.mock.calls[0][0]).toContain('[WARN]')
      expect(consoleSpy.error.mock.calls[0][0]).toContain('[ERROR]')
    })
  })

  describe('ILogger interface compliance', () => {
    it('should implement all ILogger methods', () => {
      const logger: ILogger = new ConsoleLogger()

      // Verify all methods exist and are callable
      expect(typeof logger.debug).toBe('function')
      expect(typeof logger.info).toBe('function')
      expect(typeof logger.warn).toBe('function')
      expect(typeof logger.error).toBe('function')
      expect(typeof logger.child).toBe('function')
      expect(typeof logger.setContext).toBe('function')
      expect(typeof logger.getContext).toBe('function')
    })

    it('should return ILogger from child method', () => {
      const logger = new ConsoleLogger()
      const child = logger.child({ operation: 'test' })

      // Verify child is also a valid ILogger
      expect(typeof child.debug).toBe('function')
      expect(typeof child.info).toBe('function')
      expect(typeof child.warn).toBe('function')
      expect(typeof child.error).toBe('function')
      expect(typeof child.child).toBe('function')
      expect(typeof child.setContext).toBe('function')
      expect(typeof child.getContext).toBe('function')
    })
  })

  describe('error logging', () => {
    it('should pass error object as second argument', () => {
      const logger = new ConsoleLogger()
      const error = new Error('Test error')
      logger.error('Error occurred', error)

      expect(consoleSpy.error).toHaveBeenCalledWith(
        expect.any(String),
        error,
        expect.any(Object)
      )
    })

    it('should handle undefined error', () => {
      const logger = new ConsoleLogger()
      logger.error('Error occurred')

      expect(consoleSpy.error).toHaveBeenCalledWith(
        expect.any(String),
        undefined,
        expect.any(Object)
      )
    })

    it('should include both error and data', () => {
      const logger = new ConsoleLogger()
      const error = new Error('Test error')
      logger.error('Error occurred', error, { userId: 'user-1' })

      expect(consoleSpy.error).toHaveBeenCalledWith(
        expect.any(String),
        error,
        expect.objectContaining({ userId: 'user-1' })
      )
    })
  })
})
