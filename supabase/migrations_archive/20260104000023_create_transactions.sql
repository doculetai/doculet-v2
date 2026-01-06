-- Transactions table (Payment context)
-- Payment transaction records

CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  wallet_id UUID REFERENCES wallets(id),

  -- Amount (in kobo)
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  currency TEXT NOT NULL DEFAULT 'NGN',

  -- Transaction classification
  transaction_type TEXT NOT NULL CHECK (transaction_type IN (
    'credit',      -- Money in (funding)
    'debit',       -- Money out (spending)
    'refund',      -- Refund (credit)
    'adjustment',  -- Manual adjustment
    'bonus'        -- Promotional credit
  )),

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending',
    'completed',
    'failed',
    'refunded',
    'cancelled'
  )),

  -- References
  reference TEXT NOT NULL UNIQUE,
  provider TEXT NOT NULL DEFAULT 'paystack' CHECK (provider IN ('paystack', 'manual', 'system')),
  provider_reference TEXT,

  -- Description
  description TEXT NOT NULL,

  -- Failure tracking
  failure_reason TEXT,
  failure_code TEXT,

  -- Refund tracking
  refund_reference TEXT,
  refund_reason TEXT,
  refunded_by UUID REFERENCES profiles(id),

  -- Timestamps
  completed_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  refunded_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ, -- For pending transactions

  -- Additional data
  metadata JSONB DEFAULT '{}',

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id),
  updated_by UUID REFERENCES profiles(id)
);

-- Indexes
CREATE INDEX idx_transactions_user ON transactions(user_id);
CREATE INDEX idx_transactions_wallet ON transactions(wallet_id) WHERE wallet_id IS NOT NULL;
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_type ON transactions(transaction_type);
CREATE INDEX idx_transactions_reference ON transactions(reference);
CREATE INDEX idx_transactions_provider_ref ON transactions(provider_reference) WHERE provider_reference IS NOT NULL;
CREATE INDEX idx_transactions_created ON transactions(created_at DESC);
CREATE INDEX idx_transactions_pending ON transactions(expires_at) WHERE status = 'pending' AND expires_at IS NOT NULL;

CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE transactions IS 'Payment transactions via Paystack and internal';
