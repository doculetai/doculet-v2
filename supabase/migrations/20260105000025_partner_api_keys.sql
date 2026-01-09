-- Partner API Keys and Webhooks Migration
-- Creates tables for API key management and webhook delivery tracking

-- ============================================================================
-- API Keys Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL,
  environment TEXT CHECK (environment IN ('production', 'sandbox')) DEFAULT 'sandbox',
  status TEXT CHECK (status IN ('active', 'revoked', 'expired')) DEFAULT 'active',
  scopes TEXT[] DEFAULT '{}',
  rate_limit_per_minute INTEGER DEFAULT 60,
  request_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);

-- Create indexes for efficient queries
CREATE INDEX idx_api_keys_partner ON api_keys(partner_id);
CREATE INDEX idx_api_keys_prefix ON api_keys(key_prefix);
CREATE UNIQUE INDEX idx_api_keys_hash ON api_keys(key_hash);

-- ============================================================================
-- Webhook Deliveries Table
-- ============================================================================

-- Note: The webhooks table already exists from migration 20260110000001
-- We only need to add the webhook_deliveries table

CREATE TABLE IF NOT EXISTS webhook_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id UUID REFERENCES webhooks(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  response_status INTEGER,
  response_body TEXT,
  response_headers JSONB,
  latency_ms INTEGER,
  delivered_at TIMESTAMPTZ DEFAULT NOW(),
  success BOOLEAN DEFAULT false,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0
);

-- Create indexes for webhook deliveries
CREATE INDEX idx_webhook_deliveries_webhook ON webhook_deliveries(webhook_id);
CREATE INDEX idx_webhook_deliveries_event ON webhook_deliveries(event_type);
CREATE INDEX idx_webhook_deliveries_delivered ON webhook_deliveries(delivered_at DESC);
CREATE INDEX idx_webhook_deliveries_success ON webhook_deliveries(success);

-- ============================================================================
-- Add new columns to webhooks table if not exists
-- ============================================================================

-- Add name column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'webhooks' AND column_name = 'name'
  ) THEN
    ALTER TABLE webhooks ADD COLUMN name TEXT DEFAULT 'Unnamed Webhook';
  END IF;
END $$;

-- Add failure_count column if it doesn't exist (different name from existing)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'webhooks' AND column_name = 'failure_count'
  ) THEN
    ALTER TABLE webhooks ADD COLUMN failure_count INTEGER DEFAULT 0;
  END IF;
END $$;

-- Add last_success_at column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'webhooks' AND column_name = 'last_success_at'
  ) THEN
    ALTER TABLE webhooks ADD COLUMN last_success_at TIMESTAMPTZ;
  END IF;
END $$;

-- ============================================================================
-- Row Level Security for api_keys
-- ============================================================================

ALTER TABLE doculet_v2.api_keys ENABLE ROW LEVEL SECURITY;

-- Partners can manage their own API keys
CREATE POLICY "Partners manage own api_keys" ON doculet_v2.api_keys
  FOR ALL TO authenticated
  USING (partner_id = auth.uid());

-- Admins can view all API keys
CREATE POLICY "Admins can view all api_keys" ON doculet_v2.api_keys
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- ============================================================================
-- Row Level Security for webhook_deliveries
-- ============================================================================

ALTER TABLE doculet_v2.webhook_deliveries ENABLE ROW LEVEL SECURITY;

-- Partners can view their own webhook deliveries
CREATE POLICY "Partners view own webhook_deliveries" ON doculet_v2.webhook_deliveries
  FOR SELECT TO authenticated
  USING (
    webhook_id IN (
      SELECT id FROM doculet_v2.webhooks WHERE partner_id = auth.uid()
    )
  );

-- Admins can view all webhook deliveries
CREATE POLICY "Admins can view all webhook_deliveries" ON doculet_v2.webhook_deliveries
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- System can insert webhook deliveries (for webhook delivery service)
CREATE POLICY "System can insert webhook_deliveries" ON doculet_v2.webhook_deliveries
  FOR INSERT TO authenticated
  WITH CHECK (
    webhook_id IN (
      SELECT id FROM doculet_v2.webhooks WHERE partner_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM doculet_v2.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- ============================================================================
-- Functions
-- ============================================================================

-- Function to increment webhook failure count
CREATE OR REPLACE FUNCTION increment_webhook_failure_count()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.success = false THEN
    UPDATE doculet_v2.webhooks
    SET failure_count = COALESCE(failure_count, 0) + 1,
        last_triggered_at = NEW.delivered_at
    WHERE id = NEW.webhook_id;

    -- Mark webhook as failing if failure count exceeds threshold
    UPDATE doculet_v2.webhooks
    SET status = 'failed'
    WHERE id = NEW.webhook_id
    AND COALESCE(failure_count, 0) >= 5
    AND status = 'active';
  ELSE
    UPDATE doculet_v2.webhooks
    SET success_count = COALESCE(success_count, 0) + 1,
        failure_count = 0, -- Reset failure count on success
        last_triggered_at = NEW.delivered_at,
        last_success_at = NEW.delivered_at,
        status = CASE WHEN status = 'failed' THEN 'active' ELSE status END
    WHERE id = NEW.webhook_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for webhook delivery status updates
DROP TRIGGER IF EXISTS update_webhook_counts ON doculet_v2.webhook_deliveries;
CREATE TRIGGER update_webhook_counts
  AFTER INSERT ON doculet_v2.webhook_deliveries
  FOR EACH ROW
  EXECUTE FUNCTION increment_webhook_failure_count();

-- Function to increment API key request count
CREATE OR REPLACE FUNCTION increment_api_key_request_count(key_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE doculet_v2.api_keys
  SET request_count = COALESCE(request_count, 0) + 1,
      last_used_at = NOW()
  WHERE id = key_id;
END;
$$ LANGUAGE plpgsql;

-- Function to check and expire API keys
CREATE OR REPLACE FUNCTION expire_api_keys()
RETURNS void AS $$
BEGIN
  UPDATE doculet_v2.api_keys
  SET status = 'expired'
  WHERE expires_at IS NOT NULL
  AND expires_at < NOW()
  AND status = 'active';
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE api_keys IS 'Stores API keys for partner accounts with scopes and rate limits';
COMMENT ON COLUMN api_keys.partner_id IS 'The partner/user who owns this API key';
COMMENT ON COLUMN api_keys.key_hash IS 'SHA-256 hash of the API key for verification';
COMMENT ON COLUMN api_keys.scopes IS 'Array of permission scopes for this key';
COMMENT ON COLUMN api_keys.rate_limit_per_minute IS 'Maximum requests allowed per minute';
COMMENT ON COLUMN api_keys.expires_at IS 'Optional expiration date for the key';

COMMENT ON TABLE webhook_deliveries IS 'Logs of webhook delivery attempts';
COMMENT ON COLUMN webhook_deliveries.webhook_id IS 'Reference to the webhook configuration';
COMMENT ON COLUMN webhook_deliveries.event_type IS 'Type of event that triggered the webhook';
COMMENT ON COLUMN webhook_deliveries.payload IS 'The payload sent to the webhook endpoint';
COMMENT ON COLUMN webhook_deliveries.response_status IS 'HTTP status code from the endpoint';
COMMENT ON COLUMN webhook_deliveries.latency_ms IS 'Response time in milliseconds';
