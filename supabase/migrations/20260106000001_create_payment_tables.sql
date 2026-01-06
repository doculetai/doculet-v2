-- Migration: Create Payment Transactions Table
-- This migration creates the payment_transactions table for PayStack payments
-- Depends on: 20260105000002_create_core_tables.sql

-- ============================================================================
-- Payment Transactions Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Payment reference (PayStack reference)
  reference TEXT NOT NULL UNIQUE,
  
  -- Payment details
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed', 'refunded', 'expired')),
  description TEXT NOT NULL,
  callback_url TEXT,
  
  -- Metadata
  metadata JSONB DEFAULT '{}',
  payment_method TEXT CHECK (payment_method IN ('card', 'bank_transfer', 'ussd', 'qr', 'mobile_money', 'bank')),
  
  -- Provider details (PayStack)
  provider_reference TEXT UNIQUE,
  authorization_code TEXT,
  
  -- Failure details
  failure_reason TEXT,
  failure_code TEXT,
  
  -- Refund details
  refund_reference TEXT,
  refund_reason TEXT,
  refunded_by TEXT,
  
  -- Timestamps
  initiated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  refunded_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  
  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by TEXT,
  updated_by TEXT
);

-- Indexes
CREATE INDEX idx_payment_transactions_user_id ON doculet_v2.payment_transactions(user_id);
CREATE UNIQUE INDEX idx_payment_transactions_reference ON doculet_v2.payment_transactions(reference);
CREATE UNIQUE INDEX idx_payment_transactions_provider_reference ON doculet_v2.payment_transactions(provider_reference) WHERE provider_reference IS NOT NULL;
CREATE INDEX idx_payment_transactions_status ON doculet_v2.payment_transactions(status);
CREATE INDEX idx_payment_transactions_expires_at ON doculet_v2.payment_transactions(expires_at) WHERE status = 'pending';
CREATE INDEX idx_payment_transactions_initiated_at ON doculet_v2.payment_transactions(initiated_at DESC);

-- Trigger for updated_at
CREATE TRIGGER update_payment_transactions_updated_at
  BEFORE UPDATE ON doculet_v2.payment_transactions
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

-- RLS Policies
ALTER TABLE doculet_v2.payment_transactions ENABLE ROW LEVEL SECURITY;

-- Users can read their own payments
CREATE POLICY "Users can read own payments"
  ON doculet_v2.payment_transactions
  FOR SELECT
  USING (user_id = auth.uid() OR doculet_v2.is_admin());

-- Users can create their own payments
CREATE POLICY "Users can create own payments"
  ON doculet_v2.payment_transactions
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- Admins can read all payments
CREATE POLICY "Admins can read all payments"
  ON doculet_v2.payment_transactions
  FOR SELECT
  USING (doculet_v2.is_admin());

-- Admins can update payments (for refunds, etc.)
CREATE POLICY "Admins can update payments"
  ON doculet_v2.payment_transactions
  FOR UPDATE
  USING (doculet_v2.is_admin());

COMMENT ON TABLE doculet_v2.payment_transactions IS 'PayStack payment transactions';
COMMENT ON COLUMN doculet_v2.payment_transactions.reference IS 'PayStack payment reference (unique)';
COMMENT ON COLUMN doculet_v2.payment_transactions.provider_reference IS 'PayStack transaction reference';
COMMENT ON COLUMN doculet_v2.payment_transactions.amount_kobo IS 'Payment amount in kobo (smallest currency unit)';

