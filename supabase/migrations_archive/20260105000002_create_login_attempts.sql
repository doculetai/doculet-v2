-- Login Attempts Table
-- Tracks login attempts for security monitoring and rate limiting

CREATE TABLE IF NOT EXISTS login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  ip_address INET NOT NULL,
  user_agent TEXT,
  success BOOLEAN NOT NULL,
  failure_reason TEXT,
  device_fingerprint TEXT,
  city TEXT,
  country TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for security queries
CREATE INDEX idx_login_attempts_email ON login_attempts(email);
CREATE INDEX idx_login_attempts_ip ON login_attempts(ip_address);
CREATE INDEX idx_login_attempts_created ON login_attempts(created_at DESC);
CREATE INDEX idx_login_attempts_user_id ON login_attempts(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_login_attempts_failed ON login_attempts(ip_address, created_at) WHERE success = false;

-- Partial index for recent failed attempts (used for rate limiting)
CREATE INDEX idx_login_attempts_recent_failed ON login_attempts(email, ip_address, created_at DESC)
  WHERE success = false AND created_at > (now() - interval '1 hour');

COMMENT ON TABLE login_attempts IS 'Tracks all login attempts for security monitoring';
COMMENT ON COLUMN login_attempts.failure_reason IS 'Reason for failed login (e.g., invalid_password, rate_limited)';
