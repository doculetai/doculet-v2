-- Migration: Create platform_settings table
-- This migration creates the platform_settings table for storing admin-configurable settings
-- Depends on: 20260105000002_create_core_tables.sql (for profiles reference)

-- ============================================================================
-- Platform Settings Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.platform_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Setting identification
  category TEXT NOT NULL CHECK (category IN ('general', 'security', 'email', 'payments', 'notifications')),
  key TEXT NOT NULL,
  value JSONB NOT NULL,
  description TEXT,
  
  -- Security
  is_sensitive BOOLEAN NOT NULL DEFAULT FALSE,
  
  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES doculet_v2.profiles(id) ON DELETE SET NULL,
  
  -- Constraints
  UNIQUE(category, key)
);

-- ============================================================================
-- Indexes
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_platform_settings_category ON doculet_v2.platform_settings(category);
CREATE INDEX IF NOT EXISTS idx_platform_settings_key ON doculet_v2.platform_settings(key);
CREATE INDEX IF NOT EXISTS idx_platform_settings_category_key ON doculet_v2.platform_settings(category, key);

-- ============================================================================
-- Update Trigger
-- ============================================================================

CREATE OR REPLACE FUNCTION doculet_v2.update_platform_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_platform_settings_updated_at
  BEFORE UPDATE ON doculet_v2.platform_settings
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_platform_settings_updated_at();

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE doculet_v2.platform_settings IS 'Platform-wide settings configurable by admins';
COMMENT ON COLUMN doculet_v2.platform_settings.category IS 'Settings category: general, security, email, payments, notifications';
COMMENT ON COLUMN doculet_v2.platform_settings.key IS 'Setting key within the category';
COMMENT ON COLUMN doculet_v2.platform_settings.value IS 'Setting value stored as JSONB';
COMMENT ON COLUMN doculet_v2.platform_settings.is_sensitive IS 'Whether this setting contains sensitive data (passwords, API keys)';
COMMENT ON COLUMN doculet_v2.platform_settings.updated_by IS 'User ID who last updated this setting';

