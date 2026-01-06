-- Additional composite indexes for common query patterns
-- These optimize the most frequent application queries

-- ============================================================================
-- Composite Indexes for Common Queries
-- ============================================================================

-- User dashboard: recent documents with status
CREATE INDEX IF NOT EXISTS idx_documents_user_recent
  ON documents(user_id, created_at DESC)
  WHERE status NOT IN ('archived', 'deleted');

-- User dashboard: pending verifications
CREATE INDEX IF NOT EXISTS idx_verifications_user_pending
  ON verifications(user_id, created_at DESC)
  WHERE status IN ('pending', 'in_progress');

-- User dashboard: recent transactions
CREATE INDEX IF NOT EXISTS idx_transactions_user_recent
  ON transactions(user_id, created_at DESC)
  WHERE status = 'completed';

-- University dashboard: pending applications
CREATE INDEX IF NOT EXISTS idx_applications_university_pending
  ON applications(university_id, submitted_at DESC)
  WHERE status IN ('submitted', 'under_review', 'documents_requested');

-- University dashboard: program applications count
CREATE INDEX IF NOT EXISTS idx_applications_program_count
  ON applications(program_id, status);

-- Sponsor dashboard: active sponsorships
CREATE INDEX IF NOT EXISTS idx_sponsorships_sponsor_active
  ON sponsorships(sponsor_id, created_at DESC)
  WHERE status IN ('pending', 'active');

-- Student dashboard: active sponsorships
CREATE INDEX IF NOT EXISTS idx_sponsorships_student_active
  ON sponsorships(student_id, created_at DESC)
  WHERE status IN ('pending', 'active');

-- ============================================================================
-- Full-text Search Indexes
-- Note: Full-text search indexes using to_tsvector with language config
-- require IMMUTABLE functions. Use generated columns for production FTS.
-- ============================================================================

-- These indexes can be added later with generated columns:
-- ALTER TABLE documents ADD COLUMN search_vector tsvector
--   GENERATED ALWAYS AS (to_tsvector('english', coalesce(name, '') || ' ' || coalesce(description, ''))) STORED;
-- CREATE INDEX idx_documents_search ON documents USING gin(search_vector);

-- ============================================================================
-- JSONB Indexes
-- ============================================================================

-- Profile address search
CREATE INDEX IF NOT EXISTS idx_profiles_address_city
  ON profiles USING gin((address->'city'));

CREATE INDEX IF NOT EXISTS idx_profiles_address_country
  ON profiles USING gin((address->'country'));

-- Document extracted data fields
CREATE INDEX IF NOT EXISTS idx_extracted_data_fields
  ON document_extracted_data USING gin(fields);

-- Application metadata
CREATE INDEX IF NOT EXISTS idx_applications_submitted_docs
  ON applications USING gin(submitted_documents);

-- Transaction metadata
CREATE INDEX IF NOT EXISTS idx_transactions_metadata
  ON transactions USING gin(metadata)
  WHERE metadata IS NOT NULL AND metadata != '{}';

-- ============================================================================
-- Partial Indexes for Active Records
-- ============================================================================

-- Active subscriptions only
CREATE INDEX IF NOT EXISTS idx_subscriptions_active_details
  ON subscriptions(user_id, plan_type, current_period_end)
  WHERE status = 'active';

-- Non-revoked share links
CREATE INDEX IF NOT EXISTS idx_share_links_active_token
  ON share_links(token)
  WHERE status = 'active';

-- Unread in-app notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON notifications(user_id, created_at DESC)
  WHERE notification_type = 'in_app' AND read = false;

-- High-risk verifications
CREATE INDEX IF NOT EXISTS idx_verifications_high_risk
  ON verifications(created_at DESC)
  WHERE risk_level IN ('high', 'critical') AND status NOT IN ('verified', 'rejected');

-- ============================================================================
-- Expression Indexes
-- ============================================================================

-- Lowercase email for case-insensitive lookup
CREATE INDEX IF NOT EXISTS idx_profiles_email_lower
  ON profiles(lower(email));

-- Note: Date-based indexes using date(timestamptz) are not IMMUTABLE
-- because timezone can change. Use created_at directly with range queries:
-- WHERE created_at >= '2024-01-01' AND created_at < '2024-01-02'

COMMENT ON INDEX idx_documents_user_recent IS 'Optimizes user dashboard document listing';
COMMENT ON INDEX idx_applications_university_pending IS 'Optimizes university application review queue';
