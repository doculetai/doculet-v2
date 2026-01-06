-- Identity verifications table (Identity context)
-- BVN/NIN verification records via Dojah

CREATE TABLE IF NOT EXISTS identity_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  -- Verification type
  verification_type TEXT NOT NULL CHECK (verification_type IN ('bvn', 'nin', 'drivers_license', 'voters_card', 'passport')),

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'verified', 'failed', 'expired')),

  -- Identity data (encrypted/hashed sensitive fields)
  id_number_hash TEXT NOT NULL, -- SHA-256 hash of BVN/NIN
  id_number_last4 TEXT, -- Last 4 digits for reference

  -- Verified data (returned from provider)
  verified_data JSONB DEFAULT '{}', -- firstName, lastName, dob, phone, etc.
  match_score INTEGER CHECK (match_score >= 0 AND match_score <= 100),

  -- Provider info
  provider TEXT NOT NULL DEFAULT 'dojah',
  provider_reference TEXT,
  provider_response JSONB,

  -- Error handling
  failure_reason TEXT,
  failure_code TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,

  -- Validity
  verified_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_identity_verifications_user ON identity_verifications(user_id);
CREATE INDEX idx_identity_verifications_type ON identity_verifications(verification_type);
CREATE INDEX idx_identity_verifications_status ON identity_verifications(status);
CREATE INDEX idx_identity_verifications_hash ON identity_verifications(id_number_hash);
CREATE UNIQUE INDEX idx_identity_verifications_unique ON identity_verifications(user_id, verification_type) WHERE status = 'verified';

CREATE TRIGGER update_identity_verifications_updated_at
  BEFORE UPDATE ON identity_verifications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE identity_verifications IS 'BVN/NIN identity verification records via Dojah';
