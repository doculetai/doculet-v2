/**
 * Fraud Signal Type Value Object
 *
 * Types of fraud signals that can be detected across the system.
 */

export const FRAUD_SIGNAL_TYPES = [
  'document_tampering',
  'identity_mismatch',
  'balance_inconsistency',
  'suspicious_transactions',
  'velocity_abuse',
  'duplicate_submission',
  'blacklist_match',
  'ip_anomaly',
  'device_fingerprint',
  'behavioral_anomaly',
  'data_inconsistency',
  'font_mismatch',
  'date_anomaly',
  'manipulation',
  'other',
] as const

export type FraudSignalTypeValue = (typeof FRAUD_SIGNAL_TYPES)[number]

/**
 * Fraud signal weights for risk calculation
 * Higher weights indicate more severe fraud indicators
 */
export const FRAUD_SIGNAL_WEIGHTS: Record<FraudSignalTypeValue, number> = {
  document_tampering: 0.9,
  identity_mismatch: 0.85,
  blacklist_match: 1.0,
  balance_inconsistency: 0.7,
  suspicious_transactions: 0.75,
  velocity_abuse: 0.6,
  duplicate_submission: 0.5,
  ip_anomaly: 0.4,
  device_fingerprint: 0.35,
  behavioral_anomaly: 0.5,
  data_inconsistency: 0.6,
  font_mismatch: 0.8,
  date_anomaly: 0.65,
  manipulation: 0.85,
  other: 0.3,
} as const

export class FraudSignalType {
  private constructor(private readonly _value: FraudSignalTypeValue) {}

  get value(): FraudSignalTypeValue {
    return this._value
  }

  get weight(): number {
    return FRAUD_SIGNAL_WEIGHTS[this._value] ?? 0.3
  }

  static create(value: string): FraudSignalType {
    if (!FRAUD_SIGNAL_TYPES.includes(value as FraudSignalTypeValue)) {
      throw new Error(`Invalid fraud signal type: ${value}`)
    }
    return new FraudSignalType(value as FraudSignalTypeValue)
  }

  equals(other: FraudSignalType): boolean {
    return this._value === other._value
  }
}

