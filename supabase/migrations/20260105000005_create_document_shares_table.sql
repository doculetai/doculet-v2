-- Migration: Create document_shares table in doculet_v2 schema
-- Purpose: Enable explicit document sharing between users (for sponsor access)
-- Depends on: 20260105000002_create_core_tables.sql

-- ============================================================================
-- Document Shares Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.document_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Document and parties
  document_id UUID NOT NULL REFERENCES doculet_v2.documents(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  shared_with_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Permissions
  can_view BOOLEAN NOT NULL DEFAULT true,
  can_download BOOLEAN NOT NULL DEFAULT false,
  can_verify BOOLEAN NOT NULL DEFAULT false,

  -- Access settings
  show_sensitive_data BOOLEAN NOT NULL DEFAULT false,
  expires_at TIMESTAMPTZ,

  -- Status
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked', 'expired')),
  revoked_at TIMESTAMPTZ,
  revoked_by UUID REFERENCES doculet_v2.profiles(id),
  revocation_reason TEXT,

  -- Notification
  notification_sent BOOLEAN NOT NULL DEFAULT false,
  notification_sent_at TIMESTAMPTZ,

  -- Access tracking
  access_count INTEGER NOT NULL DEFAULT 0,
  last_accessed_at TIMESTAMPTZ,

  -- Audit
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Ensure unique share per document-user pair (only one active share)
  CONSTRAINT unique_active_document_share UNIQUE(document_id, shared_with_id)
);

-- Indexes for RLS policy performance
CREATE INDEX idx_v2_document_shares_document ON doculet_v2.document_shares(document_id);
CREATE INDEX idx_v2_document_shares_owner ON doculet_v2.document_shares(owner_id);
CREATE INDEX idx_v2_document_shares_shared_with ON doculet_v2.document_shares(shared_with_id);

-- Index for sponsor document access RLS check
CREATE INDEX idx_v2_document_shares_lookup ON doculet_v2.document_shares(shared_with_id, document_id, status)
  WHERE status = 'active';

-- Index for active shares by owner
CREATE INDEX idx_v2_document_shares_owner_active ON doculet_v2.document_shares(owner_id, status)
  WHERE status = 'active';

-- Index for expiring shares
CREATE INDEX idx_v2_document_shares_expires ON doculet_v2.document_shares(expires_at)
  WHERE status = 'active' AND expires_at IS NOT NULL;

CREATE TRIGGER update_v2_document_shares_updated_at
  BEFORE UPDATE ON doculet_v2.document_shares
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.document_shares IS 'Explicit document sharing between users (students sharing with sponsors)';
