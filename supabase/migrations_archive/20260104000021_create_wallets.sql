-- Wallets table (Payment context)
-- User credit wallets

CREATE TABLE IF NOT EXISTS wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,

  -- Balance (in kobo - 100 kobo = 1 NGN)
  total_balance_kobo BIGINT NOT NULL DEFAULT 0 CHECK (total_balance_kobo >= 0),
  reserved_balance_kobo BIGINT NOT NULL DEFAULT 0 CHECK (reserved_balance_kobo >= 0),
  available_balance_kobo BIGINT GENERATED ALWAYS AS (total_balance_kobo - reserved_balance_kobo) STORED,

  -- Status
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen', 'closed')),
  frozen_reason TEXT,
  frozen_at TIMESTAMPTZ,
  frozen_by UUID REFERENCES profiles(id),

  -- Free verification quota
  free_verifications_used INTEGER NOT NULL DEFAULT 0,
  free_verifications_max INTEGER NOT NULL DEFAULT 3,
  quota_period_start TIMESTAMPTZ NOT NULL DEFAULT date_trunc('month', NOW()),
  quota_period_end TIMESTAMPTZ NOT NULL DEFAULT (date_trunc('month', NOW()) + INTERVAL '1 month'),

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id),
  updated_by UUID REFERENCES profiles(id)
);

-- Indexes
CREATE INDEX idx_wallets_user ON wallets(user_id);
CREATE INDEX idx_wallets_status ON wallets(status);
CREATE INDEX idx_wallets_frozen ON wallets(frozen_at) WHERE status = 'frozen';

CREATE TRIGGER update_wallets_updated_at
  BEFORE UPDATE ON wallets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE wallets IS 'User credit wallets for verification payments';
