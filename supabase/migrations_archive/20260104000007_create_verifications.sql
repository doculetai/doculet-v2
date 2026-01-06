-- Verifications table (Verification aggregate)
-- Core verification workflow and trust score management

CREATE TABLE IF NOT EXISTS verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  -- Verification tier
  tier TEXT NOT NULL CHECK (tier IN ('basic', 'standard', 'premium', 'enterprise')),

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending',
    'in_progress',
    'ai_complete',
    'bank_complete',
    'identity_complete',
    'verified',
    'rejected',
    'expired'
  )),

  -- Trust scoring
  trust_score INTEGER CHECK (trust_score >= 0 AND trust_score <= 100),
  risk_level TEXT NOT NULL DEFAULT 'low' CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),

  -- Outcome
  rejection_reason TEXT,
  certificate_id TEXT,
  expires_at TIMESTAMPTZ,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id),
  updated_by UUID REFERENCES profiles(id)
);

-- Indexes
CREATE INDEX idx_verifications_document ON verifications(document_id);
CREATE INDEX idx_verifications_user ON verifications(user_id);
CREATE INDEX idx_verifications_status ON verifications(status);
CREATE INDEX idx_verifications_tier ON verifications(tier);
CREATE INDEX idx_verifications_risk ON verifications(risk_level) WHERE risk_level IN ('high', 'critical');
CREATE INDEX idx_verifications_expires ON verifications(expires_at) WHERE expires_at IS NOT NULL;

CREATE TRIGGER update_verifications_updated_at
  BEFORE UPDATE ON verifications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE verifications IS 'Document verification workflow with trust scores';
