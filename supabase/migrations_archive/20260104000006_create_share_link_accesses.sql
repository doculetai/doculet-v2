-- Share link access log
-- Tracks every access to shared documents

CREATE TABLE IF NOT EXISTS share_link_accesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  share_link_id UUID NOT NULL REFERENCES share_links(id) ON DELETE CASCADE,

  -- Viewer information
  viewer_email TEXT,
  viewer_ip INET,
  user_agent TEXT,

  -- Access metadata
  accessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_share_link_accesses_link ON share_link_accesses(share_link_id);
CREATE INDEX idx_share_link_accesses_time ON share_link_accesses(accessed_at DESC);
CREATE INDEX idx_share_link_accesses_email ON share_link_accesses(viewer_email) WHERE viewer_email IS NOT NULL;

COMMENT ON TABLE share_link_accesses IS 'Audit log of share link views';
