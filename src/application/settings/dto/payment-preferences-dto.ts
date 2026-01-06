/**
 * Payment Preferences DTOs
 *
 * Data transfer objects for payment preferences.
 */

/**
 * Payment preferences for a user
 */
export interface PaymentPreferencesDTO {
  defaultPaymentMethod?: 'card' | 'bank_transfer' | 'ussd' | 'qr' | 'mobile_money' | 'bank'
  autoRenewal: boolean
  emailReceipts: boolean
  savePaymentMethods: boolean
}

