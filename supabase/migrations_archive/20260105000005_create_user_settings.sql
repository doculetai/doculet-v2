-- User Settings Table
-- Stores user preferences and settings

CREATE TABLE IF NOT EXISTS user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,

  -- Notification preferences (JSONB for flexibility)
  notification_preferences JSONB DEFAULT '{
    "email": {"enabled": true, "digest": "instant", "categories": {"security": true, "documents": true, "sponsorship": true, "payments": true, "marketing": true}},
    "sms": {"enabled": false, "categories": {"security": true, "otp": true}},
    "push": {"enabled": true, "categories": {"security": true, "documents": true, "sponsorship": true}},
    "in_app": {"enabled": true}
  }'::jsonb,

  -- Privacy settings
  privacy_settings JSONB DEFAULT '{
    "profile_visible": true,
    "show_in_search": true,
    "allow_sponsor_contact": true
  }'::jsonb,

  -- Appearance
  theme TEXT DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  language TEXT DEFAULT 'en',
  timezone TEXT DEFAULT 'Africa/Lagos',

  -- Onboarding
  onboarding_completed BOOLEAN DEFAULT false,
  onboarding_completed_at TIMESTAMPTZ,
  onboarding_skipped BOOLEAN DEFAULT false,
  completed_onboarding_steps TEXT[] DEFAULT '{}',

  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Index for user lookup
CREATE INDEX idx_user_settings_user_id ON user_settings(user_id);

-- Trigger to update updated_at
CREATE TRIGGER update_user_settings_timestamp
  BEFORE UPDATE ON user_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE user_settings IS 'User preferences and application settings';
COMMENT ON COLUMN user_settings.notification_preferences IS 'User notification preferences per channel';
COMMENT ON COLUMN user_settings.privacy_settings IS 'User privacy settings';
