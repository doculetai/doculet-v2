/**
 * Event Upcaster
 *
 * Transforms old event schemas to new ones during event replay.
 * This enables schema evolution while maintaining backwards compatibility.
 *
 * Usage:
 * 1. When changing an event schema, increment its SCHEMA_VERSION
 * 2. Register an upcaster to transform v1 → v2 (and v2 → v3, etc.)
 * 3. During replay, events are automatically upcasted to current schema
 *
 * @example
 * // Register upcaster for DocumentVerifiedEvent v1 → v2
 * eventUpcasterRegistry.register('DocumentVerifiedEvent', 1, 2, (event) => ({
 *   ...event,
 *   verificationDetails: {
 *     verifiedAt: event.occurredAt,
 *     verifier: event.verifierId ?? 'system',
 *   },
 * }))
 */

import type { DomainEvent } from '@/domain/shared/entities'

// ============================================================================
// Types
// ============================================================================

/**
 * Upcaster function that transforms an event from one schema version to another
 */
export type EventUpcaster = (event: DomainEvent) => DomainEvent

/**
 * Upcaster registration key
 */
interface UpcasterKey {
  eventType: string
  fromVersion: number
  toVersion: number
}

// ============================================================================
// Event Upcaster Registry
// ============================================================================

/**
 * Registry for event upcasters
 *
 * Maintains a graph of upcasters to transform events through multiple
 * schema versions if needed (e.g., v1 → v2 → v3).
 */
export class EventUpcasterRegistry {
  private upcasters = new Map<string, EventUpcaster>()
  private currentVersions = new Map<string, number>()

  /**
   * Generate a unique key for an upcaster
   */
  private key(eventType: string, fromVersion: number, toVersion: number): string {
    return `${eventType}:${fromVersion}:${toVersion}`
  }

  /**
   * Register an upcaster for a specific event type and version transition
   *
   * @param eventType The event type name (e.g., 'DocumentVerifiedEvent')
   * @param fromVersion The source schema version
   * @param toVersion The target schema version
   * @param upcaster Function to transform the event
   */
  register(
    eventType: string,
    fromVersion: number,
    toVersion: number,
    upcaster: EventUpcaster
  ): void {
    if (toVersion <= fromVersion) {
      throw new Error(`Invalid upcaster: toVersion (${toVersion}) must be greater than fromVersion (${fromVersion})`)
    }

    const k = this.key(eventType, fromVersion, toVersion)
    if (this.upcasters.has(k)) {
      console.warn(`[EventUpcaster] Overwriting existing upcaster for ${k}`)
    }

    this.upcasters.set(k, upcaster)

    // Track the highest known version for this event type
    const current = this.currentVersions.get(eventType) ?? 1
    if (toVersion > current) {
      this.currentVersions.set(eventType, toVersion)
    }
  }

  /**
   * Set the current schema version for an event type
   *
   * This is used to determine the target version during upcasting.
   */
  setCurrentVersion(eventType: string, version: number): void {
    this.currentVersions.set(eventType, version)
  }

  /**
   * Get the current schema version for an event type
   */
  getCurrentVersion(eventType: string): number {
    return this.currentVersions.get(eventType) ?? 1
  }

  /**
   * Upcast an event to the current schema version
   *
   * Applies upcasters in sequence until the event reaches the current version.
   * Returns the original event if no upcasting is needed.
   */
  upcast(event: DomainEvent): DomainEvent {
    const eventType = event.eventType
    const currentVersion = this.getCurrentVersion(eventType)
    let eventVersion = event.schemaVersion ?? 1

    // Already at current version
    if (eventVersion >= currentVersion) {
      return event
    }

    let result = event

    // Apply upcasters in sequence
    while (eventVersion < currentVersion) {
      const nextVersion = eventVersion + 1
      const k = this.key(eventType, eventVersion, nextVersion)
      const upcaster = this.upcasters.get(k)

      if (!upcaster) {
        // Try to find a direct path to current version
        const directKey = this.key(eventType, eventVersion, currentVersion)
        const directUpcaster = this.upcasters.get(directKey)

        if (directUpcaster) {
          result = directUpcaster(result)
          break
        }

        // No path found, log warning and return as-is
        console.warn(
          `[EventUpcaster] No upcaster found for ${eventType} from v${eventVersion} to v${nextVersion}. ` +
          `Event will be processed with schema version ${eventVersion}.`
        )
        break
      }

      result = upcaster(result)
      eventVersion = nextVersion
    }

    return result
  }

  /**
   * Upcast multiple events
   */
  upcastAll(events: DomainEvent[]): DomainEvent[] {
    return events.map((e) => this.upcast(e))
  }

  /**
   * Check if an upcaster exists for a specific transition
   */
  hasUpcaster(eventType: string, fromVersion: number, toVersion: number): boolean {
    return this.upcasters.has(this.key(eventType, fromVersion, toVersion))
  }

  /**
   * Get all registered upcasters (for debugging)
   */
  listUpcasters(): UpcasterKey[] {
    const result: UpcasterKey[] = []
    for (const key of this.upcasters.keys()) {
      const parts = key.split(':')
      const eventType = parts[0] ?? ''
      const from = parts[1] ?? '1'
      const to = parts[2] ?? '1'
      result.push({
        eventType,
        fromVersion: parseInt(from, 10),
        toVersion: parseInt(to, 10),
      })
    }
    return result
  }

  /**
   * Clear all upcasters (for testing)
   */
  clear(): void {
    this.upcasters.clear()
    this.currentVersions.clear()
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

/**
 * Global event upcaster registry
 */
export const eventUpcasterRegistry = new EventUpcasterRegistry()

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Register an upcaster on the global registry
 *
 * @example
 * registerUpcaster('DocumentVerifiedEvent', 1, 2, (event) => ({
 *   ...event,
 *   schemaVersion: 2,
 *   newField: 'default',
 * }))
 */
export function registerUpcaster(
  eventType: string,
  fromVersion: number,
  toVersion: number,
  upcaster: EventUpcaster
): void {
  eventUpcasterRegistry.register(eventType, fromVersion, toVersion, upcaster)
}

/**
 * Upcast an event using the global registry
 */
export function upcastEvent(event: DomainEvent): DomainEvent {
  return eventUpcasterRegistry.upcast(event)
}

/**
 * Upcast multiple events using the global registry
 */
export function upcastEvents(events: DomainEvent[]): DomainEvent[] {
  return eventUpcasterRegistry.upcastAll(events)
}
