-- Partner Team and API Request Logs Migration
-- Creates tables for partner team management and API request logging

-- ============================================================================
-- Partner Team Members Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS partner_team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT CHECK (role IN ('admin', 'developer', 'viewer')) DEFAULT 'viewer',
  invited_email TEXT,
  invite_token TEXT,
  invite_expires_at TIMESTAMPTZ,
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(partner_id, user_id)
);

-- ============================================================================
-- API Request Logs Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS api_request_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID REFERENCES profiles(id),
  api_key_id UUID REFERENCES api_keys(id),
  endpoint TEXT NOT NULL,
  method TEXT NOT NULL,
  status_code INTEGER,
  response_time_ms INTEGER,
  ip_address INET,
  user_agent TEXT,
  request_body JSONB,
  response_body JSONB,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- Partner Settings Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS partner_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  company_name TEXT,
  website_url TEXT,
  logo_url TEXT,
  description TEXT,
  primary_contact_name TEXT,
  primary_contact_email TEXT,
  primary_contact_phone TEXT,
  ip_allowlist TEXT[], -- Array of allowed IP addresses
  require_2fa BOOLEAN DEFAULT FALSE,
  webhook_signature_algorithm TEXT DEFAULT 'HMAC-SHA256',
  notify_failed_webhooks BOOLEAN DEFAULT TRUE,
  notify_rate_limit_warnings BOOLEAN DEFAULT TRUE,
  notify_security_events BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- Indexes
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_api_request_logs_partner_time
  ON api_request_logs(partner_id, created_at);

CREATE INDEX IF NOT EXISTS idx_api_request_logs_endpoint
  ON api_request_logs(endpoint);

CREATE INDEX IF NOT EXISTS idx_api_request_logs_status
  ON api_request_logs(status_code);

CREATE INDEX IF NOT EXISTS idx_api_request_logs_api_key
  ON api_request_logs(api_key_id);

CREATE INDEX IF NOT EXISTS idx_partner_team_members_partner
  ON partner_team_members(partner_id);

CREATE INDEX IF NOT EXISTS idx_partner_team_members_user
  ON partner_team_members(user_id);

CREATE INDEX IF NOT EXISTS idx_partner_team_members_invite_token
  ON partner_team_members(invite_token)
  WHERE invite_token IS NOT NULL;

-- ============================================================================
-- Row Level Security
-- ============================================================================

ALTER TABLE partner_team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_request_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_settings ENABLE ROW LEVEL SECURITY;

-- Partners can manage their own team
CREATE POLICY "Partners manage team" ON partner_team_members
  FOR ALL TO authenticated
  USING (partner_id = auth.uid() OR user_id = auth.uid());

-- Partners can view their own API request logs
CREATE POLICY "Partners view own logs" ON api_request_logs
  FOR SELECT TO authenticated
  USING (partner_id = auth.uid());

-- Partners can manage their own settings
CREATE POLICY "Partners manage settings" ON partner_settings
  FOR ALL TO authenticated
  USING (partner_id = auth.uid());

-- ============================================================================
-- Triggers for updated_at
-- ============================================================================

CREATE OR REPLACE FUNCTION update_partner_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS partner_settings_updated_at ON partner_settings;
CREATE TRIGGER partner_settings_updated_at
  BEFORE UPDATE ON partner_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_partner_settings_updated_at();

-- ============================================================================
-- Helper function to log API requests
-- ============================================================================

CREATE OR REPLACE FUNCTION log_api_request(
  p_partner_id UUID,
  p_api_key_id UUID,
  p_endpoint TEXT,
  p_method TEXT,
  p_status_code INTEGER,
  p_response_time_ms INTEGER,
  p_ip_address INET DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL,
  p_error_message TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_log_id UUID;
BEGIN
  INSERT INTO api_request_logs (
    partner_id, api_key_id, endpoint, method,
    status_code, response_time_ms, ip_address,
    user_agent, error_message
  )
  VALUES (
    p_partner_id, p_api_key_id, p_endpoint, p_method,
    p_status_code, p_response_time_ms, p_ip_address,
    p_user_agent, p_error_message
  )
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- Analytics helper function
-- ============================================================================

CREATE OR REPLACE FUNCTION get_partner_analytics(
  p_partner_id UUID,
  p_start_date TIMESTAMPTZ,
  p_end_date TIMESTAMPTZ
)
RETURNS TABLE (
  total_requests BIGINT,
  successful_requests BIGINT,
  failed_requests BIGINT,
  avg_response_time NUMERIC,
  p95_response_time NUMERIC,
  p99_response_time NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::BIGINT as total_requests,
    COUNT(*) FILTER (WHERE status_code >= 200 AND status_code < 400)::BIGINT as successful_requests,
    COUNT(*) FILTER (WHERE status_code >= 400)::BIGINT as failed_requests,
    ROUND(AVG(response_time_ms)::NUMERIC, 2) as avg_response_time,
    ROUND(PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY response_time_ms)::NUMERIC, 2) as p95_response_time,
    ROUND(PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY response_time_ms)::NUMERIC, 2) as p99_response_time
  FROM api_request_logs
  WHERE partner_id = p_partner_id
    AND created_at >= p_start_date
    AND created_at <= p_end_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
