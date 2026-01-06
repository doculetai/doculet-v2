-- Auth Sessions Table
-- Stores user session data for tracking active sessions

CREATE TABLE IF NOT EXISTS auth_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  device_fingerprint TEXT,
  ip_address INET,
  user_agent TEXT,
  city TEXT,
  country TEXT,
  is_active BOOLEAN DEFAULT true,
  last_activity_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),

  CONSTRAINT valid_expiry CHECK (expires_at > created_at)
);

-- Indexes for common queries
CREATE INDEX idx_auth_sessions_user_id ON auth_sessions(user_id);
CREATE INDEX idx_auth_sessions_token_hash ON auth_sessions(token_hash);
CREATE INDEX idx_auth_sessions_expires_at ON auth_sessions(expires_at);
CREATE INDEX idx_auth_sessions_active ON auth_sessions(user_id, is_active) WHERE is_active = true;

-- Trigger to update last_activity_at
CREATE OR REPLACE FUNCTION update_session_activity()
RETURNS TRIGGER AS $$
BEGIN
  NEW.last_activity_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_auth_sessions_activity
  BEFORE UPDATE ON auth_sessions
  FOR EACH ROW
  WHEN (OLD.* IS DISTINCT FROM NEW.*)
  EXECUTE FUNCTION update_session_activity();

COMMENT ON TABLE auth_sessions IS 'User authentication sessions for tracking active logins';
COMMENT ON COLUMN auth_sessions.token_hash IS 'SHA-256 hash of the session token';
COMMENT ON COLUMN auth_sessions.device_fingerprint IS 'Device fingerprint for recognizing trusted devices';
