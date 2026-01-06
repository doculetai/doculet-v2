/**
 * Webhook Status Value Object
 */

export type WebhookStatusType = 'active' | 'inactive' | 'failed'

export class WebhookStatus {
  private constructor(private readonly value: WebhookStatusType) {}

  static create(value: string): WebhookStatus {
    const validStatuses: WebhookStatusType[] = ['active', 'inactive', 'failed']
    if (!validStatuses.includes(value as WebhookStatusType)) {
      throw new Error(`Invalid webhook status: ${value}`)
    }
    return new WebhookStatus(value as WebhookStatusType)
  }

  static active(): WebhookStatus {
    return new WebhookStatus('active')
  }

  static inactive(): WebhookStatus {
    return new WebhookStatus('inactive')
  }

  static failed(): WebhookStatus {
    return new WebhookStatus('failed')
  }

  getValue(): WebhookStatusType {
    return this.value
  }

  isActive(): boolean {
    return this.value === 'active'
  }

  isFailed(): boolean {
    return this.value === 'failed'
  }

  equals(other: WebhookStatus): boolean {
    return this.value === other.value
  }

  toString(): string {
    return this.value
  }
}
