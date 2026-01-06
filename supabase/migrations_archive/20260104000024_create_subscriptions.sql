-- Subscriptions table (Payment context)
-- User subscription plans

CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  wallet_id UUID REFERENCES wallets(id),

  -- Plan details
  plan_type TEXT NOT NULL CHECK (plan_type IN ('basic', 'pro', 'enterprise')),
  billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('monthly', 'quarterly', 'yearly')),

  -- Pricing (in kobo)
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo >= 0),
  currency TEXT NOT NULL DEFAULT 'NGN',

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending',
    'active',
    'paused',
    'past_due',
    'cancelled',
    'expired'
  )),

  -- Period
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,

  -- Auto-renewal
  auto_renew BOOLEAN NOT NULL DEFAULT true,

  -- Cancellation
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT,
  cancellation_effective_date TIMESTAMPTZ, -- When it actually ends
  cancelled_by UUID REFERENCES profiles(id),

  -- Pause
  paused_at TIMESTAMPTZ,
  pause_reason TEXT,
  resume_date DATE,

  -- Downgrade (scheduled for next period)
  pending_plan_change TEXT,
  plan_change_effective_date TIMESTAMPTZ,

  -- Payment
  last_payment_at TIMESTAMPTZ,
  last_payment_amount_kobo BIGINT,
  next_payment_at TIMESTAMPTZ,
  payment_retry_count INTEGER NOT NULL DEFAULT 0,

  -- Paystack subscription (if using Paystack plans)
  paystack_subscription_code TEXT,
  paystack_email_token TEXT,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_subscriptions_user ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_wallet ON subscriptions(wallet_id) WHERE wallet_id IS NOT NULL;
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_plan ON subscriptions(plan_type);
CREATE INDEX idx_subscriptions_billing ON subscriptions(billing_cycle);
CREATE INDEX idx_subscriptions_next_payment ON subscriptions(next_payment_at) WHERE status = 'active' AND auto_renew = true;
CREATE INDEX idx_subscriptions_expiring ON subscriptions(current_period_end) WHERE status = 'active';
CREATE UNIQUE INDEX idx_subscriptions_active_user ON subscriptions(user_id) WHERE status IN ('active', 'pending', 'paused', 'past_due');

CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE subscriptions IS 'User subscription plans with recurring billing';
