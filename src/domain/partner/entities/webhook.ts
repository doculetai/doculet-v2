/**
 * Webhook Entity
 */

import { WebhookStatus, type WebhookStatusType } from '../value-objects'

export interface WebhookProps {
  id: string
  partnerId: string
  url: string
  events: string[]
  status: WebhookStatusType
  secret: string
  successCount: number
  failureCount: number
  lastTriggeredAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export class Webhook {
  private constructor(private readonly props: WebhookProps) {}

  static create(props: WebhookProps): Webhook {
    return new Webhook(props)
  }

  get id(): string {
    return this.props.id
  }

  get partnerId(): string {
    return this.props.partnerId
  }

  get url(): string {
    return this.props.url
  }

  get events(): string[] {
    return [...this.props.events]
  }

  get status(): WebhookStatus {
    return WebhookStatus.create(this.props.status)
  }

  get statusValue(): WebhookStatusType {
    return this.props.status
  }

  get secret(): string {
    return this.props.secret
  }

  get successCount(): number {
    return this.props.successCount
  }

  get failureCount(): number {
    return this.props.failureCount
  }

  get lastTriggeredAt(): Date | null {
    return this.props.lastTriggeredAt
  }

  get createdAt(): Date {
    return this.props.createdAt
  }

  get updatedAt(): Date {
    return this.props.updatedAt
  }

  isActive(): boolean {
    return this.props.status === 'active'
  }

  getSuccessRate(): number {
    const total = this.props.successCount + this.props.failureCount
    if (total === 0) return 100
    return Math.round((this.props.successCount / total) * 100)
  }

  toPlainObject(): WebhookProps {
    return { ...this.props }
  }
}
