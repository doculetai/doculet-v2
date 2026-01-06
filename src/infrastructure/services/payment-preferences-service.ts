/**
 * Payment Preferences Service
 *
 * Service for accessing payment preferences from the database.
 * This is a temporary solution until we properly extend the settings repository.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { Result } from '@/domain/shared/types'
import { DatabaseError } from '@/domain/shared/errors'

/**
 * Input data for payment preferences (from database, all fields optional)
 */
export interface PaymentPreferencesInput {
  defaultPaymentMethod?: 'card' | 'bank_transfer' | 'ussd' | 'qr' | 'mobile_money' | 'bank'
  autoRenewal?: boolean
  emailReceipts?: boolean
  savePaymentMethods?: boolean
}

/**
 * Output data for payment preferences (with defaults applied)
 */
export interface PaymentPreferencesData {
  defaultPaymentMethod?: 'card' | 'bank_transfer' | 'ussd' | 'qr' | 'mobile_money' | 'bank'
  autoRenewal: boolean
  emailReceipts: boolean
  savePaymentMethods: boolean
}

/**
 * Service for accessing payment preferences
 */
export class PaymentPreferencesService {
  constructor(private readonly client: SupabaseClient) {}

  /**
   * Get payment preferences for a user
   */
  async getPaymentPreferences(userId: string): Promise<Result<PaymentPreferencesData, DatabaseError>> {
    try {
      const { data, error } = await this.client
        .from('user_settings')
        .select('preferences')
        .eq('user_id', userId)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          // Not found - return defaults
          return Result.ok({
            defaultPaymentMethod: undefined,
            autoRenewal: true,
            emailReceipts: true,
            savePaymentMethods: false,
          })
        }
        return Result.fail(new DatabaseError(`Failed to get payment preferences: ${error.message}`, error))
      }

      // Extract payment preferences from the preferences JSONB column
      const preferences = (data.preferences as { payment?: unknown }) || {}
      const paymentPrefs = (preferences.payment as PaymentPreferencesInput) || {}

      return Result.ok({
        defaultPaymentMethod: paymentPrefs.defaultPaymentMethod,
        autoRenewal: paymentPrefs.autoRenewal ?? true,
        emailReceipts: paymentPrefs.emailReceipts ?? true,
        savePaymentMethods: paymentPrefs.savePaymentMethods ?? false,
      })
    } catch (error) {
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to get payment preferences',
          error
        )
      )
    }
  }

  /**
   * Update payment preferences for a user
   */
  async updatePaymentPreferences(
    userId: string,
    preferences: Partial<PaymentPreferencesInput>
  ): Promise<Result<PaymentPreferencesData, DatabaseError>> {
    try {
      // Get existing settings
      const { data: existingSettings } = await this.client
        .from('user_settings')
        .select('preferences')
        .eq('user_id', userId)
        .single()

      const currentPreferences = (existingSettings?.preferences as { payment?: unknown }) || {}
      const currentPaymentPrefs = (currentPreferences.payment as PaymentPreferencesInput) || {}

      // Merge with new preferences
      const updatedPaymentPrefs = {
        ...currentPaymentPrefs,
        ...preferences,
      }

      const updatedPreferences = {
        ...currentPreferences,
        payment: updatedPaymentPrefs,
      }

      // Upsert user settings
      const { data, error } = await this.client
        .from('user_settings')
        .upsert(
          {
            user_id: userId,
            preferences: updatedPreferences,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: 'user_id',
          }
        )
        .select('preferences')
        .single()

      if (error) {
        return Result.fail(new DatabaseError(`Failed to update payment preferences: ${error.message}`, error))
      }

      // Extract and return payment preferences
      const prefs = ((data.preferences as { payment?: unknown })?.payment as PaymentPreferencesInput) || {}

      return Result.ok({
        defaultPaymentMethod: prefs.defaultPaymentMethod,
        autoRenewal: prefs.autoRenewal ?? true,
        emailReceipts: prefs.emailReceipts ?? true,
        savePaymentMethods: prefs.savePaymentMethods ?? false,
      })
    } catch (error) {
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to update payment preferences',
          error
        )
      )
    }
  }
}

