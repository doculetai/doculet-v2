-- Verification results table
-- Individual verification step results

CREATE TABLE IF NOT EXISTS verification_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_id UUID NOT NULL REFERENCES verifications(id) ON DELETE CASCADE,

  -- Step identification
  step_type TEXT NOT NULL CHECK (step_type IN (
    'ai_analysis',
    'bank_statement_fetch',
    'account_balance_check',
    'transaction_analysis',
    'bvn_verification',
    'nin_verification',
    'identity_match',
    'address_verification',
    'manual_review'
  )),

  -- Result
  success BOOLEAN NOT NULL,
  confidence DECIMAL(5,4) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),

  -- Details
  details JSONB NOT NULL DEFAULT '{}',
  error_message TEXT,
  error_code TEXT,

  -- Provider info (for external verifications)
  provider TEXT,
  provider_reference TEXT,
  provider_response JSONB,

  -- Timing
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  duration_ms INTEGER,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_verification_results_verification ON verification_results(verification_id);
CREATE INDEX idx_verification_results_step ON verification_results(step_type);
CREATE INDEX idx_verification_results_success ON verification_results(success);

COMMENT ON TABLE verification_results IS 'Individual verification step results with confidence scores';
