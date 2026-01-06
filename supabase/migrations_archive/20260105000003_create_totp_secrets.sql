-- TOTP Secrets Table
-- Stores TOTP (Time-based One-Time Password) secrets for 2FA

CREATE TABLE IF NOT EXISTS totp_secrets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  secret_encrypted TEXT NOT NULL,
  backup_codes_encrypted TEXT,
  enabled_at TIMESTAMPTZ DEFAULT now(),
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Index for user lookup
CREATE INDEX idx_totp_secrets_user_id ON totp_secrets(user_id);

COMMENT ON TABLE totp_secrets IS 'TOTP secrets for two-factor authentication';
COMMENT ON COLUMN totp_secrets.secret_encrypted IS 'Base32-encoded TOTP secret (encrypted)';
COMMENT ON COLUMN totp_secrets.backup_codes_encrypted IS 'JSON array of backup codes (encrypted)';
