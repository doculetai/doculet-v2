-- Credit reservations table
-- Temporary holds on wallet credits

CREATE TABLE IF NOT EXISTS credit_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,

  -- Reservation details
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  reason TEXT NOT NULL,
  operation_type TEXT NOT NULL CHECK (operation_type IN (
    'verification',
    'subscription',
    'transfer',
    'withdrawal',
    'other'
  )),

  -- Reference to related entity
  reference_id TEXT,

  -- Status
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled', 'expired')),
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT,

  -- Expiration
  expires_at TIMESTAMPTZ NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_credit_reservations_wallet ON credit_reservations(wallet_id);
CREATE INDEX idx_credit_reservations_status ON credit_reservations(status);
CREATE INDEX idx_credit_reservations_expires ON credit_reservations(expires_at) WHERE status = 'active';
CREATE INDEX idx_credit_reservations_reference ON credit_reservations(reference_id) WHERE reference_id IS NOT NULL;

COMMENT ON TABLE credit_reservations IS 'Temporary credit holds for pending operations';
