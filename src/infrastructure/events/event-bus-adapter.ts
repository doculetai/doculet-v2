import { IEventBus, EventHandler } from '@/application/shared/events'
import { DomainEvent } from '@/domain/shared/entities'
import { eventBus as infrastructureEventBus } from './event-bus'

export class EventBusAdapter implements IEventBus {
  subscribe<T extends DomainEvent>(eventType: string, handler: EventHandler<T>): () => void {
    return infrastructureEventBus.subscribe(eventType, handler as EventHandler)
  }

  async publish<T extends DomainEvent>(event: T): Promise<void> {
    await infrastructureEventBus.publish(event)
  }

  async publishAll<T extends DomainEvent>(events: T[]): Promise<void> {
    await infrastructureEventBus.publishAll(events)
  }

  clear(): void {
    infrastructureEventBus.clear()
  }

  getHandlerCount(eventType?: string): number {
    return infrastructureEventBus.getHandlerCount(eventType)
  }
}

export const eventBusAdapter = new EventBusAdapter()
