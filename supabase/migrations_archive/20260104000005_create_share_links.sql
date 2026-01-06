-- Share links table
-- Manages document sharing with access controls

CREATE TABLE IF NOT EXISTS share_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,

  -- Share token (URL-safe identifier)
  token TEXT NOT NULL UNIQUE,
  name TEXT,

  -- Access settings
  expires_at TIMESTAMPTZ,
  max_views INTEGER,
  view_count INTEGER NOT NULL DEFAULT 0,
  requires_email BOOLEAN NOT NULL DEFAULT false,
  requires_password BOOLEAN NOT NULL DEFAULT false,
  password_hash TEXT,
  allowed_domains TEXT[], -- ['university.edu', 'bank.com']

  -- Display options
  show_name BOOLEAN NOT NULL DEFAULT true,
  show_sensitive_data BOOLEAN NOT NULL DEFAULT false,
  show_verification_status BOOLEAN NOT NULL DEFAULT true,
  allow_download BOOLEAN NOT NULL DEFAULT false,
  watermark_enabled BOOLEAN NOT NULL DEFAULT true,

  -- Status tracking
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked', 'expired')),
  revoked_at TIMESTAMPTZ,
  revoked_by UUID REFERENCES profiles(id),

  -- Audit
  created_by UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_accessed_at TIMESTAMPTZ
);

-- Indexes
CREATE INDEX idx_share_links_document ON share_links(document_id);
CREATE INDEX idx_share_links_token ON share_links(token);
CREATE INDEX idx_share_links_status ON share_links(status);
CREATE INDEX idx_share_links_expires ON share_links(expires_at) WHERE expires_at IS NOT NULL AND status = 'active';

COMMENT ON TABLE share_links IS 'Document share links with access controls and expiration';
