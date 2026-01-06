/**
 * DI Mock Utilities
 *
 * Provides mock implementations for dependency injection interfaces.
 * Use these mocks in unit tests to isolate components from infrastructure.
 */

import { vi, type Mock } from 'vitest'
import type { ILogger, LogContext } from '@/application/shared/logging'
import type { IEventBus, EventHandler, SubscriptionOptions } from '@/application/shared/events'
import type { DomainEvent } from '@/domain/shared/entities'
import { Result } from '@/domain/shared/types'

// ============================================================================
// Logger Mock
// ============================================================================

/**
 * Mock ILogger implementation
 * All methods are vi.fn() mocks that can be spied on and asserted
 */
export interface MockLogger extends ILogger {
  debug: Mock
  info: Mock
  warn: Mock
  error: Mock
  child: Mock<(context: LogContext) => ILogger>
  setContext: Mock
  getContext: Mock<() => LogContext | undefined>
  _reset: () => void
}

export function createMockLogger(): MockLogger {
  const mockLogger: MockLogger = {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    child: vi.fn().mockImplementation(() => createMockLogger()),
    setContext: vi.fn(),
    getContext: vi.fn().mockReturnValue(undefined),
    _reset: () => {
      mockLogger.debug.mockClear()
      mockLogger.info.mockClear()
      mockLogger.warn.mockClear()
      mockLogger.error.mockClear()
      mockLogger.child.mockClear()
      mockLogger.setContext.mockClear()
      mockLogger.getContext.mockClear()
    },
  }

  // Make child return the same mock for easier testing
  mockLogger.child.mockReturnValue(mockLogger)

  return mockLogger
}

/**
 * Pre-configured mock logger for convenience
 */
export const mockLogger: MockLogger = createMockLogger()

// ============================================================================
// Event Bus Mock
// ============================================================================

/**
 * Mock IEventBus implementation
 * Captures published events and manages subscriptions
 */
export interface MockEventBus extends IEventBus {
  subscribe: Mock<(
    eventType: string,
    handler: EventHandler,
    options?: SubscriptionOptions
  ) => () => void>
  publish: Mock<(event: DomainEvent) => Promise<void>>
  publishAll: Mock<(events: DomainEvent[]) => Promise<void>>
  clear: Mock<() => void>
  getHandlerCount: Mock<(eventType?: string) => number>
  _publishedEvents: DomainEvent[]
  _handlers: Map<string, EventHandler[]>
  _reset: () => void
  _triggerHandler: (eventType: string, event: DomainEvent) => Promise<void>
}

export function createMockEventBus(): MockEventBus {
  const publishedEvents: DomainEvent[] = []
  const handlers = new Map<string, EventHandler[]>()

  const mockEventBus: MockEventBus = {
    _publishedEvents: publishedEvents,
    _handlers: handlers,

    subscribe: vi.fn((eventType: string, handler: EventHandler) => {
      const existing = handlers.get(eventType) ?? []
      handlers.set(eventType, [...existing, handler])
      return () => {
        const current = handlers.get(eventType) ?? []
        handlers.set(
          eventType,
          current.filter((h) => h !== handler)
        )
      }
    }),

    publish: vi.fn(async (event: DomainEvent) => {
      publishedEvents.push(event)
    }),

    publishAll: vi.fn(async (events: DomainEvent[]) => {
      publishedEvents.push(...events)
    }),

    clear: vi.fn(() => {
      handlers.clear()
    }),

    getHandlerCount: vi.fn((eventType?: string) => {
      if (eventType) {
        return handlers.get(eventType)?.length ?? 0
      }
      let total = 0
      for (const h of handlers.values()) {
        total += h.length
      }
      return total
    }),

    _reset: () => {
      publishedEvents.length = 0
      handlers.clear()
      mockEventBus.subscribe.mockClear()
      mockEventBus.publish.mockClear()
      mockEventBus.publishAll.mockClear()
      mockEventBus.clear.mockClear()
      mockEventBus.getHandlerCount.mockClear()
    },

    _triggerHandler: async (eventType: string, event: DomainEvent) => {
      const eventHandlers = handlers.get(eventType) ?? []
      const wildcardHandlers = handlers.get('*') ?? []
      const allHandlers = [...eventHandlers, ...wildcardHandlers]
      for (const handler of allHandlers) {
        await handler(event)
      }
    },
  }

  return mockEventBus
}

/**
 * Pre-configured mock event bus for convenience
 */
export const mockEventBus: MockEventBus = createMockEventBus()

// ============================================================================
// Repository Mocks
// ============================================================================

/**
 * Create a mock repository with common methods
 */
export function createMockRepository<T>() {
  return {
    findById: vi.fn().mockResolvedValue(Result.ok({} as T)),
    findByUserId: vi.fn().mockResolvedValue(Result.ok({} as T)),
    findAll: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 10 }),
    exists: vi.fn().mockResolvedValue(false),
    existsByUserId: vi.fn().mockResolvedValue(false),
    save: vi.fn().mockResolvedValue(Result.ok(undefined)),
    update: vi.fn().mockResolvedValue(Result.ok(undefined)),
    delete: vi.fn().mockResolvedValue(Result.ok(undefined)),
    _reset: function () {
      Object.values(this).forEach((fn) => {
        if (typeof fn === 'function' && 'mockClear' in fn) {
          (fn as Mock).mockClear()
        }
      })
    },
  }
}

/**
 * Create a mock payment repository
 */
export function createMockPaymentRepository() {
  return {
    findByReference: vi.fn().mockResolvedValue(Result.ok({})),
    findByProviderReference: vi.fn().mockResolvedValue(Result.ok({})),
    findByUserId: vi.fn().mockResolvedValue({ payments: [], total: 0, page: 1, limit: 10, hasMore: false }),
    findAll: vi.fn().mockResolvedValue({ payments: [], total: 0, page: 1, limit: 10, hasMore: false }),
    findExpired: vi.fn().mockResolvedValue([]),
    exists: vi.fn().mockResolvedValue(false),
    existsByProviderReference: vi.fn().mockResolvedValue(false),
    save: vi.fn().mockResolvedValue(Result.ok(undefined)),
    update: vi.fn().mockResolvedValue(Result.ok(undefined)),
  }
}

/**
 * Create a mock wallet repository
 */
export function createMockWalletRepository() {
  return {
    findById: vi.fn().mockResolvedValue(Result.ok({})),
    findByUserId: vi.fn().mockResolvedValue(Result.ok({})),
    findAll: vi.fn().mockResolvedValue({ wallets: [], total: 0, page: 1, limit: 10, hasMore: false }),
    findLowBalance: vi.fn().mockResolvedValue([]),
    findFrozen: vi.fn().mockResolvedValue([]),
    findWithExpiredReservations: vi.fn().mockResolvedValue([]),
    exists: vi.fn().mockResolvedValue(false),
    existsByUserId: vi.fn().mockResolvedValue(true),
    save: vi.fn().mockResolvedValue(Result.ok(undefined)),
    update: vi.fn().mockResolvedValue(Result.ok(undefined)),
    getStats: vi.fn().mockResolvedValue({ totalWallets: 0, activeWallets: 0, frozenWallets: 0, totalBalanceKobo: 0, totalReservedKobo: 0, averageBalanceKobo: 0 }),
    getBalanceByUserId: vi.fn().mockResolvedValue(Result.ok({ available: 0, reserved: 0, total: 0 })),
  }
}

/**
 * Create a mock credit repository
 */
export function createMockCreditRepository() {
  return {
    findById: vi.fn().mockResolvedValue(Result.ok({})),
    findByUserId: vi.fn().mockResolvedValue(Result.ok([])),
    findActiveByUserId: vi.fn().mockResolvedValue(Result.ok([])),
    findExpiring: vi.fn().mockResolvedValue([]),
    findExpired: vi.fn().mockResolvedValue([]),
    save: vi.fn().mockResolvedValue(Result.ok(undefined)),
    update: vi.fn().mockResolvedValue(Result.ok(undefined)),
    getTotalActiveCredits: vi.fn().mockResolvedValue(0),
  }
}

/**
 * Create a mock subscription repository
 */
export function createMockSubscriptionRepository() {
  return {
    findById: vi.fn().mockResolvedValue(Result.ok({})),
    findByUserId: vi.fn().mockResolvedValue(Result.ok(null)),
    findActive: vi.fn().mockResolvedValue([]),
    findExpiring: vi.fn().mockResolvedValue([]),
    hasActiveSubscription: vi.fn().mockResolvedValue(false),
    getCurrentPlanType: vi.fn().mockResolvedValue(null),
    save: vi.fn().mockResolvedValue(Result.ok(undefined)),
    update: vi.fn().mockResolvedValue(Result.ok(undefined)),
    cancel: vi.fn().mockResolvedValue(Result.ok(undefined)),
  }
}

/**
 * Create a mock user repository
 */
export function createMockUserRepository() {
  return {
    findById: vi.fn().mockResolvedValue(Result.ok({})),
    findByEmail: vi.fn().mockResolvedValue(Result.ok({})),
    findByAuthId: vi.fn().mockResolvedValue(Result.ok({})),
    findMany: vi.fn().mockResolvedValue({ users: [], total: 0, page: 1, limit: 10, hasMore: false }),
    findByRole: vi.fn().mockResolvedValue({ users: [], total: 0, page: 1, limit: 10, hasMore: false }),
    existsByEmail: vi.fn().mockResolvedValue(false),
    exists: vi.fn().mockResolvedValue(true),
    save: vi.fn().mockResolvedValue(Result.ok(undefined)),
    update: vi.fn().mockResolvedValue(Result.ok(undefined)),
    delete: vi.fn().mockResolvedValue(Result.ok(undefined)),
    hardDelete: vi.fn().mockResolvedValue(Result.ok(undefined)),
    countByRole: vi.fn().mockResolvedValue(0),
    countByStatus: vi.fn().mockResolvedValue(0),
    getStats: vi.fn().mockResolvedValue({ total: 0, byRole: {}, byStatus: {}, activeToday: 0, newThisWeek: 0 }),
    findPendingDeletion: vi.fn().mockResolvedValue([]),
  }
}

// ============================================================================
// Reset All Mocks
// ============================================================================

/**
 * Reset all pre-configured mocks
 */
export function resetAllMocks() {
  mockLogger._reset()
  mockEventBus._reset()
}
