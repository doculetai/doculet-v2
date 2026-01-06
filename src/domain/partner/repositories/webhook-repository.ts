/**
 * Webhook Repository Interface
 */

import type { Webhook } from '../entities'

export interface WebhookStats {
  totalWebhooks: number
  activeWebhooks: number
  totalSuccessCount: number
  totalFailureCount: number
  averageSuccessRate: number
}

export interface IWebhookRepository {
  /**
   * Find all webhooks for a partner
   */
  findByPartnerId(partnerId: string): Promise<Webhook[]>

  /**
   * Find a webhook by ID
   */
  findById(id: string): Promise<Webhook | null>

  /**
   * Get webhook statistics for a partner
   */
  getStatsByPartnerId(partnerId: string): Promise<WebhookStats>

  /**
   * Count webhooks for a partner
   */
  countByPartnerId(partnerId: string): Promise<number>
}
