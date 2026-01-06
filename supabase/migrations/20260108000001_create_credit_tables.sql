-- Migration: Create Credit and Credit Package Tables
-- This migration creates tables for credit purchases and credit packages
-- Depends on: 20260106000001_create_payment_tables.sql

-- ============================================================================
-- Credit Packages Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.credit_packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Package details
  name TEXT NOT NULL,
  credits INTEGER NOT NULL CHECK (credits > 0),
  price_kobo BIGINT NOT NULL CHECK (price_kobo > 0),
  features TEXT[] DEFAULT '{}',
  
  -- Status
  is_active BOOLEAN NOT NULL DEFAULT true,
  
  -- Pricing
  bulk_discount_percentage INTEGER NOT NULL DEFAULT 0 CHECK (bulk_discount_percentage >= 0 AND bulk_discount_percentage <= 100),
  promotional_price_kobo BIGINT CHECK (promotional_price_kobo > 0),
  promotional_expires_at TIMESTAMPTZ,
  
  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by TEXT,
  updated_by TEXT
);

-- Indexes
CREATE INDEX idx_credit_packages_is_active ON doculet_v2.credit_packages(is_active) WHERE is_active = true;
CREATE INDEX idx_credit_packages_created_at ON doculet_v2.credit_packages(created_at DESC);

-- Trigger for updated_at
CREATE TRIGGER update_credit_packages_updated_at
  BEFORE UPDATE ON doculet_v2.credit_packages
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

-- RLS Policies
ALTER TABLE doculet_v2.credit_packages ENABLE ROW LEVEL SECURITY;

-- Everyone can read active credit packages
CREATE POLICY "Anyone can read active credit packages"
  ON doculet_v2.credit_packages
  FOR SELECT
  USING (is_active = true OR doculet_v2.is_admin());

-- Only admins can manage credit packages
CREATE POLICY "Admins can manage credit packages"
  ON doculet_v2.credit_packages
  FOR ALL
  USING (doculet_v2.is_admin())
  WITH CHECK (doculet_v2.is_admin());

COMMENT ON TABLE doculet_v2.credit_packages IS 'Credit packages available for purchase';
COMMENT ON COLUMN doculet_v2.credit_packages.price_kobo IS 'Base price in kobo (smallest currency unit)';
COMMENT ON COLUMN doculet_v2.credit_packages.promotional_price_kobo IS 'Promotional price in kobo (overrides base price if active)';

-- ============================================================================
-- Credits Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.credits (
  id TEXT PRIMARY KEY, -- Composite: userId-timestamp-sequence
  
  -- User and amount
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  
  -- Source and status
  source TEXT NOT NULL CHECK (source IN ('purchase', 'subscription', 'referral', 'bonus')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'expired', 'used')),
  
  -- Expiration
  expires_at TIMESTAMPTZ,
  
  -- Timestamps
  purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  activated_at TIMESTAMPTZ,
  consumed_at TIMESTAMPTZ,
  expired_at TIMESTAMPTZ,
  
  -- Package reference (if purchased from package)
  package_id UUID REFERENCES doculet_v2.credit_packages(id) ON DELETE SET NULL,
  
  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by TEXT,
  updated_by TEXT
);

-- Indexes
CREATE INDEX idx_credits_user_id ON doculet_v2.credits(user_id);
CREATE INDEX idx_credits_user_id_status ON doculet_v2.credits(user_id, status);
CREATE INDEX idx_credits_status ON doculet_v2.credits(status);
CREATE INDEX idx_credits_expires_at ON doculet_v2.credits(expires_at) WHERE status = 'active' AND expires_at IS NOT NULL;
CREATE INDEX idx_credits_purchased_at ON doculet_v2.credits(purchased_at);
CREATE INDEX idx_credits_package_id ON doculet_v2.credits(package_id) WHERE package_id IS NOT NULL;

-- Trigger for updated_at
CREATE TRIGGER update_credits_updated_at
  BEFORE UPDATE ON doculet_v2.credits
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

-- RLS Policies
ALTER TABLE doculet_v2.credits ENABLE ROW LEVEL SECURITY;

-- Users can read their own credits
CREATE POLICY "Users can read own credits"
  ON doculet_v2.credits
  FOR SELECT
  USING (user_id = auth.uid() OR doculet_v2.is_admin());

-- Users can create their own credits (via payment verification)
CREATE POLICY "Users can create own credits"
  ON doculet_v2.credits
  FOR INSERT
  WITH CHECK (user_id = auth.uid() OR doculet_v2.is_admin());

-- Users can update their own credits (for consumption, etc.)
CREATE POLICY "Users can update own credits"
  ON doculet_v2.credits
  FOR UPDATE
  USING (user_id = auth.uid() OR doculet_v2.is_admin())
  WITH CHECK (user_id = auth.uid() OR doculet_v2.is_admin());

-- Admins can read all credits
CREATE POLICY "Admins can read all credits"
  ON doculet_v2.credits
  FOR SELECT
  USING (doculet_v2.is_admin());

COMMENT ON TABLE doculet_v2.credits IS 'User credit purchases and grants';
COMMENT ON COLUMN doculet_v2.credits.id IS 'Composite ID: userId-timestamp-sequence';
COMMENT ON COLUMN doculet_v2.credits.amount_kobo IS 'Credit amount in kobo (smallest currency unit)';
COMMENT ON COLUMN doculet_v2.credits.source IS 'Source of credits: purchase, subscription, referral, or bonus';
COMMENT ON COLUMN doculet_v2.credits.status IS 'Credit status: pending (awaiting payment), active (available), expired, or used';

-- ============================================================================
-- Update Subscriptions Table (add payment_reference column)
-- ============================================================================

-- Add payment_reference column to subscriptions if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'doculet_v2' 
    AND table_name = 'subscriptions' 
    AND column_name = 'payment_reference'
  ) THEN
    ALTER TABLE doculet_v2.subscriptions
    ADD COLUMN payment_reference TEXT REFERENCES doculet_v2.payment_transactions(reference) ON DELETE SET NULL;
    
    CREATE INDEX idx_subscriptions_payment_reference ON doculet_v2.subscriptions(payment_reference) WHERE payment_reference IS NOT NULL;
    
    COMMENT ON COLUMN doculet_v2.subscriptions.payment_reference IS 'Payment reference linking subscription to payment transaction';
  END IF;
END $$;

