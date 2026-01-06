-- Fraud signals table
-- Detected fraud indicators during verification

CREATE TABLE IF NOT EXISTS fraud_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_id UUID NOT NULL REFERENCES verifications(id) ON DELETE CASCADE,

  -- Signal type
  signal_type TEXT NOT NULL CHECK (signal_type IN (
    'document_tampering',
    'metadata_manipulation',
    'amount_inconsistency',
    'date_anomaly',
    'font_mismatch',
    'digital_artifact',
    'duplicate_document',
    'identity_mismatch',
    'suspicious_pattern',
    'velocity_anomaly',
    'geographic_anomaly',
    'device_fingerprint',
    'other'
  )),

  -- Severity
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'danger', 'critical')),

  -- Details
  description TEXT NOT NULL,
  evidence JSONB DEFAULT '{}',
  source TEXT, -- 'ai', 'rules', 'manual'
  confidence DECIMAL(5,4),

  -- Resolution
  reviewed BOOLEAN NOT NULL DEFAULT false,
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  resolution TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_fraud_signals_verification ON fraud_signals(verification_id);
CREATE INDEX idx_fraud_signals_type ON fraud_signals(signal_type);
CREATE INDEX idx_fraud_signals_severity ON fraud_signals(severity);
CREATE INDEX idx_fraud_signals_unreviewed ON fraud_signals(reviewed) WHERE reviewed = false;

COMMENT ON TABLE fraud_signals IS 'Detected fraud indicators with severity levels';
