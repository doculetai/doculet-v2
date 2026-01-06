/**
 * Platform Settings Domain Events
 *
 * Events published when platform settings are updated.
 */

import { BaseDomainEvent } from '@/domain/shared/entities'

/**
 * Platform settings updated event
 */
export class PlatformSettingsUpdatedEvent extends BaseDomainEvent {
  readonly eventType = 'platform.settings.updated'

  constructor(
    props: {
      aggregateId: string
      aggregateType: string
      version: number
      category: string
      updatedBy: string
      correlationId?: string
    }
  ) {
    super(props)
  }
}

