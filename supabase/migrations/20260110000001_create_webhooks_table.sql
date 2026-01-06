-- Create webhooks table for partner webhook management
-- This table stores webhook configurations for partners

CREATE TABLE IF NOT EXISTS webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  events TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'failed')),
  secret TEXT NOT NULL,
  success_count INTEGER NOT NULL DEFAULT 0,
  failure_count INTEGER NOT NULL DEFAULT 0,
  last_triggered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Ensure URL is HTTPS
  CONSTRAINT webhook_url_https CHECK (url ~ '^https://'),
  -- Ensure at least one event is subscribed
  CONSTRAINT webhook_has_events CHECK (array_length(events, 1) > 0)
);

-- Create indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_webhooks_partner_id ON webhooks(partner_id);
CREATE INDEX IF NOT EXISTS idx_webhooks_status ON webhooks(status);
CREATE INDEX IF NOT EXISTS idx_webhooks_created_at ON webhooks(created_at DESC);

-- Enable RLS
ALTER TABLE webhooks ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Partners can only see and manage their own webhooks
CREATE POLICY "Partners can view their own webhooks"
  ON webhooks FOR SELECT
  USING (auth.uid() = partner_id);

CREATE POLICY "Partners can create their own webhooks"
  ON webhooks FOR INSERT
  WITH CHECK (auth.uid() = partner_id);

CREATE POLICY "Partners can update their own webhooks"
  ON webhooks FOR UPDATE
  USING (auth.uid() = partner_id)
  WITH CHECK (auth.uid() = partner_id);

CREATE POLICY "Partners can delete their own webhooks"
  ON webhooks FOR DELETE
  USING (auth.uid() = partner_id);

-- Admins can view all webhooks
CREATE POLICY "Admins can view all webhooks"
  ON webhooks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_webhooks_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at
CREATE TRIGGER update_webhooks_updated_at
  BEFORE UPDATE ON webhooks
  FOR EACH ROW
  EXECUTE FUNCTION update_webhooks_updated_at();

-- Add comment
COMMENT ON TABLE webhooks IS 'Stores webhook configurations for partner accounts';
COMMENT ON COLUMN webhooks.partner_id IS 'The partner/user who owns this webhook';
COMMENT ON COLUMN webhooks.url IS 'The HTTPS URL where webhook events will be sent';
COMMENT ON COLUMN webhooks.events IS 'Array of event types this webhook subscribes to';
COMMENT ON COLUMN webhooks.secret IS 'Secret key for webhook signature verification';
COMMENT ON COLUMN webhooks.status IS 'Current status of the webhook (active, inactive, failed)';

