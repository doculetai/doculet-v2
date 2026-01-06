/**
 * Supabase Webhook Repository Implementation
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import type { IWebhookRepository, WebhookStats } from '@/domain/partner/repositories'
import { Webhook, type WebhookProps } from '@/domain/partner/entities'
import type { WebhookStatusType } from '@/domain/partner/value-objects'

interface WebhookRow {
  id: string
  partner_id: string
  url: string
  events: string[]
  status: string
  secret: string
  success_count: number
  failure_count: number
  last_triggered_at: string | null
  created_at: string
  updated_at: string
}

function mapRowToEntity(row: WebhookRow): Webhook {
  const props: WebhookProps = {
    id: row.id,
    partnerId: row.partner_id,
    url: row.url,
    events: row.events,
    status: row.status as WebhookStatusType,
    secret: row.secret,
    successCount: row.success_count,
    failureCount: row.failure_count,
    lastTriggeredAt: row.last_triggered_at ? new Date(row.last_triggered_at) : null,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
  return Webhook.create(props)
}

export class SupabaseWebhookRepository implements IWebhookRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async findByPartnerId(partnerId: string): Promise<Webhook[]> {
    const { data, error } = await this.supabase
      .from('webhooks')
      .select('*')
      .eq('partner_id', partnerId)
      .order('created_at', { ascending: false })

    if (error) {
      throw new Error(`Failed to fetch webhooks: ${error.message}`)
    }

    return (data || []).map(mapRowToEntity)
  }

  async findById(id: string): Promise<Webhook | null> {
    const { data, error } = await this.supabase
      .from('webhooks')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return null // Not found
      }
      throw new Error(`Failed to fetch webhook: ${error.message}`)
    }

    return data ? mapRowToEntity(data) : null
  }

  async getStatsByPartnerId(partnerId: string): Promise<WebhookStats> {
    const { data, error } = await this.supabase
      .from('webhooks')
      .select('status, success_count, failure_count')
      .eq('partner_id', partnerId)

    if (error) {
      throw new Error(`Failed to fetch webhook stats: ${error.message}`)
    }

    const webhooks = data || []
    const totalWebhooks = webhooks.length
    const activeWebhooks = webhooks.filter((w) => w.status === 'active').length
    const totalSuccessCount = webhooks.reduce((sum, w) => sum + w.success_count, 0)
    const totalFailureCount = webhooks.reduce((sum, w) => sum + w.failure_count, 0)

    const totalCalls = totalSuccessCount + totalFailureCount
    const averageSuccessRate = totalCalls > 0 ? Math.round((totalSuccessCount / totalCalls) * 100) : 100

    return {
      totalWebhooks,
      activeWebhooks,
      totalSuccessCount,
      totalFailureCount,
      averageSuccessRate,
    }
  }

  async countByPartnerId(partnerId: string): Promise<number> {
    const { count, error } = await this.supabase
      .from('webhooks')
      .select('*', { count: 'exact', head: true })
      .eq('partner_id', partnerId)

    if (error) {
      throw new Error(`Failed to count webhooks: ${error.message}`)
    }

    return count || 0
  }
}
