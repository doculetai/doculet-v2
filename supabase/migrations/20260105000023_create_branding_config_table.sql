/**
 * Create Branding Configuration Table
 *
 * Stores branding configuration including colors, fonts, logos, and favicons.
 */

CREATE TABLE IF NOT EXISTS doculet_v2.branding_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  colors JSONB NOT NULL,
  fonts JSONB NOT NULL,
  logo_base_path TEXT NOT NULL,
  favicon_config JSONB NOT NULL,
  placement_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create index for faster lookups (though we'll only have one row)
CREATE INDEX IF NOT EXISTS idx_branding_config_updated_at ON doculet_v2.branding_config(updated_at);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_branding_config_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update updated_at
CREATE TRIGGER trigger_branding_config_updated_at
  BEFORE UPDATE ON doculet_v2.branding_config
  FOR EACH ROW
  EXECUTE FUNCTION update_branding_config_updated_at();

-- Enable RLS
ALTER TABLE doculet_v2.branding_config ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Everyone can read branding config (public)
CREATE POLICY "Branding config is publicly readable"
  ON doculet_v2.branding_config
  FOR SELECT
  TO authenticated, anon
  USING (true);

-- RLS Policy: Only admins can update branding config
CREATE POLICY "Only admins can update branding config"
  ON doculet_v2.branding_config
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- RLS Policy: Only admins can insert branding config
CREATE POLICY "Only admins can insert branding config"
  ON doculet_v2.branding_config
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM doculet_v2.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- Insert default configuration (can be updated later)
-- Note: This insert will only work if run by an admin user or service role
INSERT INTO doculet_v2.branding_config (
  colors,
  fonts,
  logo_base_path,
  favicon_config,
  placement_rules
) VALUES (
  '{
    "primary": "#053195",
    "background": "#FFFFFF",
    "text": "#1A1A1A",
    "muted": "#6B7280"
  }'::jsonb,
  '{
    "primary": "Inter",
    "mono": "IBM Plex Mono"
  }'::jsonb,
  '/logo.svg',
  '{
    "sizes": [
      {"width": 16, "height": 16, "path": "/favicon-16x16.png"},
      {"width": 32, "height": 32, "path": "/favicon-32x32.png"}
    ]
  }'::jsonb,
  '[]'::jsonb
) ON CONFLICT DO NOTHING;

