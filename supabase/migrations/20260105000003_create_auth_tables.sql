-- Migration: Create auth tables in doculet_v2 schema
-- Tables: auth_sessions, login_attempts, totp_secrets, magic_links, user_settings, push_subscriptions
-- Depends on: 20260105000002_create_core_tables.sql

-- ============================================================================
-- 1. Auth Sessions Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.auth_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Session info
  token_hash TEXT NOT NULL,
  device_fingerprint TEXT,
  user_agent TEXT,
  ip_address INET,

  -- Status
  is_active BOOLEAN NOT NULL DEFAULT true,

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  revoked_reason TEXT
);

CREATE INDEX idx_v2_auth_sessions_user ON doculet_v2.auth_sessions(user_id);
CREATE INDEX idx_v2_auth_sessions_token ON doculet_v2.auth_sessions(token_hash);
CREATE INDEX idx_v2_auth_sessions_active ON doculet_v2.auth_sessions(user_id, is_active) WHERE is_active = true;
CREATE INDEX idx_v2_auth_sessions_expires ON doculet_v2.auth_sessions(expires_at) WHERE is_active = true;

COMMENT ON TABLE doculet_v2.auth_sessions IS 'User session management with device tracking';

-- ============================================================================
-- 2. Login Attempts Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Target
  email TEXT NOT NULL,
  user_id UUID REFERENCES doculet_v2.profiles(id) ON DELETE SET NULL,

  -- Attempt details
  success BOOLEAN NOT NULL,
  failure_reason TEXT,

  -- Client info
  ip_address INET NOT NULL,
  user_agent TEXT,
  device_fingerprint TEXT,

  -- Location (if available)
  country TEXT,
  city TEXT,

  -- Timestamp
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_login_attempts_email ON doculet_v2.login_attempts(email);
CREATE INDEX idx_v2_login_attempts_user ON doculet_v2.login_attempts(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_v2_login_attempts_ip ON doculet_v2.login_attempts(ip_address);
CREATE INDEX idx_v2_login_attempts_time ON doculet_v2.login_attempts(attempted_at DESC);
CREATE INDEX idx_v2_login_attempts_failed ON doculet_v2.login_attempts(email, attempted_at) WHERE success = false;

COMMENT ON TABLE doculet_v2.login_attempts IS 'Login attempt tracking for security monitoring';

-- ============================================================================
-- 3. TOTP Secrets Table (Two-Factor Authentication)
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.totp_secrets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Secret (encrypted)
  secret_encrypted TEXT NOT NULL,

  -- Status
  is_verified BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT false,

  -- Backup codes (encrypted, JSON array)
  backup_codes_encrypted TEXT,
  backup_codes_used INTEGER NOT NULL DEFAULT 0,

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  verified_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ
);

CREATE INDEX idx_v2_totp_secrets_user ON doculet_v2.totp_secrets(user_id);
CREATE INDEX idx_v2_totp_secrets_active ON doculet_v2.totp_secrets(user_id) WHERE is_active = true;

COMMENT ON TABLE doculet_v2.totp_secrets IS 'TOTP two-factor authentication secrets';

-- ============================================================================
-- 4. Magic Links Table (Passwordless Authentication)
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.magic_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Target
  email TEXT NOT NULL,
  user_id UUID REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Token
  token_hash TEXT NOT NULL UNIQUE,

  -- Purpose
  purpose TEXT NOT NULL CHECK (purpose IN ('login', 'signup', 'password_reset', 'email_verification')),

  -- Status
  is_used BOOLEAN NOT NULL DEFAULT false,

  -- Client info
  ip_address INET,
  user_agent TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ
);

CREATE INDEX idx_v2_magic_links_token ON doculet_v2.magic_links(token_hash);
CREATE INDEX idx_v2_magic_links_email ON doculet_v2.magic_links(email);
CREATE INDEX idx_v2_magic_links_user ON doculet_v2.magic_links(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_v2_magic_links_expires ON doculet_v2.magic_links(expires_at) WHERE is_used = false;

COMMENT ON TABLE doculet_v2.magic_links IS 'Magic link tokens for passwordless authentication';

-- ============================================================================
-- 5. User Settings Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Notification settings
  email_notifications BOOLEAN NOT NULL DEFAULT true,
  sms_notifications BOOLEAN NOT NULL DEFAULT false,
  push_notifications BOOLEAN NOT NULL DEFAULT true,
  marketing_emails BOOLEAN NOT NULL DEFAULT false,

  -- Notification preferences by category
  notification_preferences JSONB NOT NULL DEFAULT '{
    "verification": {"email": true, "push": true, "sms": false},
    "document": {"email": true, "push": true, "sms": false},
    "payment": {"email": true, "push": true, "sms": true},
    "sponsorship": {"email": true, "push": true, "sms": false},
    "application": {"email": true, "push": true, "sms": false},
    "security": {"email": true, "push": true, "sms": true}
  }',

  -- Display settings
  theme TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  language TEXT NOT NULL DEFAULT 'en',
  timezone TEXT NOT NULL DEFAULT 'Africa/Lagos',
  date_format TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
  currency_display TEXT NOT NULL DEFAULT 'NGN',

  -- Privacy settings
  profile_visibility TEXT NOT NULL DEFAULT 'sponsors_only' CHECK (profile_visibility IN ('private', 'sponsors_only', 'public')),
  show_email BOOLEAN NOT NULL DEFAULT false,
  show_phone BOOLEAN NOT NULL DEFAULT false,

  -- Security settings
  session_timeout_minutes INTEGER NOT NULL DEFAULT 1440,
  require_2fa_for_sensitive BOOLEAN NOT NULL DEFAULT false,

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_user_settings_user ON doculet_v2.user_settings(user_id);

CREATE TRIGGER update_v2_user_settings_updated_at
  BEFORE UPDATE ON doculet_v2.user_settings
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.user_settings IS 'User preferences and settings';

-- ============================================================================
-- 6. Push Subscriptions Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Subscription data
  endpoint TEXT NOT NULL,
  p256dh_key TEXT NOT NULL,
  auth_key TEXT NOT NULL,

  -- Device info
  device_name TEXT,
  device_type TEXT CHECK (device_type IN ('web', 'ios', 'android')),
  browser TEXT,

  -- Status
  is_active BOOLEAN NOT NULL DEFAULT true,

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_used_at TIMESTAMPTZ,

  UNIQUE(user_id, endpoint)
);

CREATE INDEX idx_v2_push_subscriptions_user ON doculet_v2.push_subscriptions(user_id);
CREATE INDEX idx_v2_push_subscriptions_active ON doculet_v2.push_subscriptions(user_id, is_active) WHERE is_active = true;

COMMENT ON TABLE doculet_v2.push_subscriptions IS 'Web push notification subscriptions';
