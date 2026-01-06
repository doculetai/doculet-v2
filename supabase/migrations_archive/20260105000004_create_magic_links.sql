-- Magic Links Table
-- Stores magic link tokens for passwordless authentication

CREATE TABLE IF NOT EXISTS magic_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for token lookup and cleanup
CREATE INDEX idx_magic_links_token ON magic_links(token_hash);
CREATE INDEX idx_magic_links_email ON magic_links(email);
CREATE INDEX idx_magic_links_expires ON magic_links(expires_at);
CREATE INDEX idx_magic_links_unused ON magic_links(email, created_at DESC) WHERE used_at IS NULL;

COMMENT ON TABLE magic_links IS 'Magic link tokens for passwordless login';
COMMENT ON COLUMN magic_links.token_hash IS 'SHA-256 hash of the magic link token';
COMMENT ON COLUMN magic_links.used_at IS 'Timestamp when the link was used (null if unused)';
