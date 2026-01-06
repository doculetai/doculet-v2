/**
 * Saga Orchestrator
 *
 * Central manager for saga execution that provides:
 * - Saga lifecycle management (start, track, complete)
 * - Saga state persistence and recovery
 * - Execution logging and monitoring
 * - Compensation coordination
 *
 * The orchestrator maintains a registry of running sagas and ensures
 * proper cleanup on success or failure.
 */

import { Result, DomainError } from '@/domain/shared/types'
import type { Saga, SagaStatus, SagaExecutionResult } from './saga-base'
import { SagaError, SagaErrorCodes } from './saga-errors'
import type { IEventBus } from '@/application/shared/events'
import type { ILogger } from '@/application/shared/logging'
import type { DomainEvent } from '@/domain/shared/entities'

/**
 * Saga execution record for tracking
 */
export interface SagaRecord<TState = unknown> {
  sagaId: string
  sagaName: string
  correlationId: string
  status: SagaStatus
  state: TState
  startedAt: Date
  completedAt?: Date
  error?: SagaError
  executedSteps: string[]
  compensatedSteps: string[]
}

/**
 * Saga registry entry
 */
interface SagaRegistryEntry {
  saga: Saga<unknown>
  record: SagaRecord
}

/**
 * Saga lifecycle events
 */
export interface SagaStartedEvent extends DomainEvent {
  eventType: 'saga.started'
  sagaId: string
  sagaName: string
  correlationId: string
}

export interface SagaCompletedEvent extends DomainEvent {
  eventType: 'saga.completed'
  sagaId: string
  sagaName: string
  correlationId: string
  executedSteps: string[]
  durationMs: number
}

export interface SagaFailedEvent extends DomainEvent {
  eventType: 'saga.failed'
  sagaId: string
  sagaName: string
  correlationId: string
  failedStep?: string
  errorMessage: string
  compensatedSteps: string[]
}

export interface SagaCompensatedEvent extends DomainEvent {
  eventType: 'saga.compensated'
  sagaId: string
  sagaName: string
  correlationId: string
  compensatedSteps: string[]
}

/**
 * Orchestrator configuration
 */
export interface SagaOrchestratorConfig {
  /** Maximum concurrent sagas */
  maxConcurrentSagas?: number
  /** Default saga timeout */
  defaultTimeoutMs?: number
  /** Enable event publishing for saga lifecycle */
  publishEvents?: boolean
  /** Enable detailed logging */
  debug?: boolean
  /** Event bus for publishing saga lifecycle events (optional for backward compat) */
  eventBus?: IEventBus
  /** Logger for saga orchestrator logs (optional for backward compat) */
  logger?: ILogger
}

const DEFAULT_CONFIG: Omit<Required<SagaOrchestratorConfig>, 'eventBus' | 'logger'> = {
  maxConcurrentSagas: 100,
  defaultTimeoutMs: 300000, // 5 minutes
  publishEvents: true,
  debug: process.env.NODE_ENV === 'development',
}

/**
 * Saga Orchestrator
 *
 * Manages the lifecycle of saga instances, providing:
 * - Execution control and tracking
 * - Concurrency management
 * - Event publication for observability
 * - Error handling and recovery coordination
 */
export class SagaOrchestrator {
  private readonly config: SagaOrchestratorConfig & typeof DEFAULT_CONFIG
  private readonly runningSagas: Map<string, SagaRegistryEntry> = new Map()
  private readonly completedSagas: Map<string, SagaRecord> = new Map()

  constructor(config?: SagaOrchestratorConfig) {
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  /**
   * Execute a saga and manage its lifecycle
   */
  async execute<TState>(
    saga: Saga<TState>
  ): Promise<Result<SagaExecutionResult<TState>, DomainError>> {
    const sagaId = saga.sagaId
    const sagaName = saga.name

    // Check concurrency limit
    if (this.runningSagas.size >= this.config.maxConcurrentSagas) {
      return Result.fail(
        new SagaError(
          SagaErrorCodes.ORCHESTRATOR_ERROR,
          `Maximum concurrent sagas (${this.config.maxConcurrentSagas}) reached`,
          { sagaName }
        )
      )
    }

    // Check if saga is already running
    if (this.runningSagas.has(sagaId)) {
      return Result.fail(
        new SagaError(
          SagaErrorCodes.SAGA_ALREADY_RUNNING,
          `Saga ${sagaId} is already running`,
          { sagaName }
        )
      )
    }

    // Create saga record
    const record: SagaRecord<TState> = {
      sagaId,
      sagaName,
      correlationId: saga.correlationId,
      status: 'pending',
      state: saga.getState(),
      startedAt: new Date(),
      executedSteps: [],
      compensatedSteps: [],
    }

    // Register saga
    this.runningSagas.set(sagaId, {
      saga: saga as Saga<unknown>,
      record: record as SagaRecord,
    })

    this.log('info', `Starting saga: ${sagaName} (${sagaId})`)

    // Publish started event
    if (this.config.publishEvents) {
      await this.publishSagaStarted(saga)
    }

    try {
      // Execute saga
      const result = await saga.execute()

      // Update record
      const finalRecord: SagaRecord<TState> = {
        ...record,
        status: saga.getStatus(),
        state: saga.getState(),
        completedAt: new Date(),
        executedSteps: Result.isOk(result) ? result.value.executedSteps : [],
        compensatedSteps: Result.isOk(result) ? result.value.compensatedSteps : [],
        error: Result.isErr(result) ? (result.error as SagaError) : undefined,
      }

      // Move to completed
      this.runningSagas.delete(sagaId)
      this.completedSagas.set(sagaId, finalRecord as SagaRecord)

      // Publish lifecycle events
      if (this.config.publishEvents) {
        if (Result.isOk(result)) {
          await this.publishSagaCompleted(saga, result.value)
        } else {
          await this.publishSagaFailed(saga, result.error as SagaError, finalRecord.compensatedSteps)
        }
      }

      this.log(
        Result.isOk(result) ? 'info' : 'error',
        `Saga ${Result.isOk(result) ? 'completed' : 'failed'}: ${sagaName} (${sagaId})`
      )

      return result
    } catch (error) {
      // Unexpected error
      const sagaError =
        error instanceof SagaError
          ? error
          : new SagaError(
              SagaErrorCodes.ORCHESTRATOR_ERROR,
              `Unexpected error: ${error instanceof Error ? error.message : String(error)}`,
              { sagaName, cause: error instanceof Error ? error : undefined }
            )

      // Clean up
      this.runningSagas.delete(sagaId)
      const errorRecord: SagaRecord<TState> = {
        ...record,
        status: 'failed',
        state: saga.getState(),
        completedAt: new Date(),
        error: sagaError,
      }
      this.completedSagas.set(sagaId, errorRecord as SagaRecord)

      this.log('error', `Saga error: ${sagaName} (${sagaId}) - ${sagaError.message}`)

      return Result.fail(sagaError)
    }
  }

  /**
   * Get status of a running or completed saga
   */
  getSagaStatus(sagaId: string): SagaRecord | null {
    const running = this.runningSagas.get(sagaId)
    if (running) {
      return {
        ...running.record,
        status: running.saga.getStatus(),
        state: running.saga.getState(),
      }
    }

    const completed = this.completedSagas.get(sagaId)
    return completed ?? null
  }

  /**
   * Get all running sagas
   */
  getRunningSagas(): SagaRecord[] {
    return Array.from(this.runningSagas.values()).map((entry) => ({
      ...entry.record,
      status: entry.saga.getStatus(),
      state: entry.saga.getState(),
    }))
  }

  /**
   * Get completed sagas (limited for memory efficiency)
   */
  getCompletedSagas(limit: number = 100): SagaRecord[] {
    const sagas = Array.from(this.completedSagas.values())
    return sagas.slice(-limit)
  }

  /**
   * Get saga by correlation ID
   */
  findByCorrelationId(correlationId: string): SagaRecord | null {
    // Check running sagas
    for (const entry of this.runningSagas.values()) {
      if (entry.record.correlationId === correlationId) {
        return {
          ...entry.record,
          status: entry.saga.getStatus(),
          state: entry.saga.getState(),
        }
      }
    }

    // Check completed sagas
    for (const record of this.completedSagas.values()) {
      if (record.correlationId === correlationId) {
        return record
      }
    }

    return null
  }

  /**
   * Get count of running sagas
   */
  getRunningCount(): number {
    return this.runningSagas.size
  }

  /**
   * Get count of completed sagas
   */
  getCompletedCount(): number {
    return this.completedSagas.size
  }

  /**
   * Get orchestrator statistics
   */
  getStats(): {
    running: number
    completed: number
    failed: number
    compensated: number
    byName: Record<string, { running: number; completed: number; failed: number }>
  } {
    const byName: Record<string, { running: number; completed: number; failed: number }> = {}

    let failed = 0
    let compensated = 0

    // Count running sagas
    for (const entry of this.runningSagas.values()) {
      const name = entry.record.sagaName
      if (!byName[name]) {
        byName[name] = { running: 0, completed: 0, failed: 0 }
      }
      const stats = byName[name]
      if (stats) stats.running++
    }

    // Count completed sagas
    for (const record of this.completedSagas.values()) {
      const name = record.sagaName
      if (!byName[name]) {
        byName[name] = { running: 0, completed: 0, failed: 0 }
      }
      const stats = byName[name]

      if (record.status === 'completed') {
        if (stats) stats.completed++
      } else if (record.status === 'failed' || record.status === 'compensation_failed') {
        if (stats) stats.failed++
        failed++
      }

      if (record.status === 'compensated') {
        compensated++
      }
    }

    return {
      running: this.runningSagas.size,
      completed: this.completedSagas.size,
      failed,
      compensated,
      byName,
    }
  }

  /**
   * Clear completed saga history
   */
  clearCompletedHistory(): void {
    this.completedSagas.clear()
    this.log('info', 'Cleared completed saga history')
  }

  /**
   * Clean up old completed sagas (for memory management)
   */
  pruneCompletedSagas(maxAge: number = 3600000): number {
    const now = Date.now()
    let pruned = 0

    for (const [id, record] of this.completedSagas.entries()) {
      const completedAt = record.completedAt?.getTime() ?? 0
      if (now - completedAt > maxAge) {
        this.completedSagas.delete(id)
        pruned++
      }
    }

    if (pruned > 0) {
      this.log('info', `Pruned ${pruned} old saga records`)
    }

    return pruned
  }

  // ============================================================================
  // Private Helpers
  // ============================================================================

  private async publishSagaStarted<TState>(saga: Saga<TState>): Promise<void> {
    if (!this.config.eventBus) return
    try {
      await this.config.eventBus.publish({
        eventId: crypto.randomUUID(),
        eventType: 'saga.started',
        occurredAt: new Date(),
        aggregateId: saga.sagaId,
        aggregateType: 'Saga',
        sagaId: saga.sagaId,
        sagaName: saga.name,
        correlationId: saga.correlationId,
      } as SagaStartedEvent)
    } catch (error) {
      this.log('warn', `Failed to publish saga.started event: ${error}`)
    }
  }

  private async publishSagaCompleted<TState>(
    saga: Saga<TState>,
    result: SagaExecutionResult<TState>
  ): Promise<void> {
    if (!this.config.eventBus) return
    try {
      await this.config.eventBus.publish({
        eventId: crypto.randomUUID(),
        eventType: 'saga.completed',
        occurredAt: new Date(),
        aggregateId: saga.sagaId,
        aggregateType: 'Saga',
        sagaId: saga.sagaId,
        sagaName: saga.name,
        correlationId: saga.correlationId,
        executedSteps: result.executedSteps,
        durationMs: result.durationMs,
      } as SagaCompletedEvent)
    } catch (error) {
      this.log('warn', `Failed to publish saga.completed event: ${error}`)
    }
  }

  private async publishSagaFailed<TState>(
    saga: Saga<TState>,
    error: SagaError,
    compensatedSteps: string[]
  ): Promise<void> {
    if (!this.config.eventBus) return
    try {
      await this.config.eventBus.publish({
        eventId: crypto.randomUUID(),
        eventType: 'saga.failed',
        occurredAt: new Date(),
        aggregateId: saga.sagaId,
        aggregateType: 'Saga',
        sagaId: saga.sagaId,
        sagaName: saga.name,
        correlationId: saga.correlationId,
        failedStep: error.stepName,
        errorMessage: error.message,
        compensatedSteps,
      } as SagaFailedEvent)
    } catch (err) {
      this.log('warn', `Failed to publish saga.failed event: ${err}`)
    }
  }

  private log(level: 'info' | 'warn' | 'error', message: string): void {
    if (!this.config.debug && level === 'info') {
      return
    }

    const prefix = '[SagaOrchestrator]'
     
    switch (level) {
      case 'info':
        console.warn(`${prefix} ${message}`)
        break
      case 'warn':
        console.warn(`${prefix} ${message}`)
        break
      case 'error':
        console.error(`${prefix} ${message}`)
        break
    }
  }
}

/**
 * Singleton orchestrator instance
 */
let orchestratorInstance: SagaOrchestrator | null = null

/**
 * Get the singleton orchestrator instance
 */
export function getSagaOrchestrator(config?: SagaOrchestratorConfig): SagaOrchestrator {
  if (!orchestratorInstance) {
    orchestratorInstance = new SagaOrchestrator(config)
  }
  return orchestratorInstance
}

/**
 * Create a new orchestrator instance (for testing)
 */
export function createSagaOrchestrator(config?: SagaOrchestratorConfig): SagaOrchestrator {
  return new SagaOrchestrator(config)
}

/**
 * Reset the singleton orchestrator (for testing)
 */
export function resetSagaOrchestrator(): void {
  orchestratorInstance = null
}
