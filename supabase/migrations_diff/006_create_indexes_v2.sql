-- Migration: Create additional composite indexes for doculet_v2 schema
-- These optimize the most frequent application queries

-- ============================================================================
-- Composite Indexes for Common Queries
-- ============================================================================

-- User dashboard: recent documents with status
CREATE INDEX IF NOT EXISTS idx_v2_documents_user_recent
  ON doculet_v2.documents(user_id, created_at DESC)
  WHERE status NOT IN ('archived', 'deleted');

-- User dashboard: pending verifications
CREATE INDEX IF NOT EXISTS idx_v2_verifications_user_pending
  ON doculet_v2.verifications(user_id, created_at DESC)
  WHERE status IN ('pending', 'in_progress');

-- User dashboard: recent transactions
CREATE INDEX IF NOT EXISTS idx_v2_transactions_user_recent
  ON doculet_v2.transactions(user_id, created_at DESC)
  WHERE status = 'completed';

-- University dashboard: pending applications
CREATE INDEX IF NOT EXISTS idx_v2_applications_university_pending
  ON doculet_v2.applications(university_id, submitted_at DESC)
  WHERE status IN ('submitted', 'under_review', 'documents_requested');

-- University dashboard: program applications count
CREATE INDEX IF NOT EXISTS idx_v2_applications_program_count
  ON doculet_v2.applications(program_id, status);

-- Sponsor dashboard: active sponsorships
CREATE INDEX IF NOT EXISTS idx_v2_sponsorships_sponsor_active
  ON doculet_v2.sponsorships(sponsor_id, created_at DESC)
  WHERE status IN ('pending', 'active');

-- Student dashboard: active sponsorships
CREATE INDEX IF NOT EXISTS idx_v2_sponsorships_student_active
  ON doculet_v2.sponsorships(student_id, created_at DESC)
  WHERE status IN ('pending', 'active');

-- ============================================================================
-- Full-text Search Indexes
-- ============================================================================

-- Document search
CREATE INDEX IF NOT EXISTS idx_v2_documents_search
  ON doculet_v2.documents USING gin(
    to_tsvector('english', COALESCE(name, '') || ' ' || COALESCE(description, ''))
  );

-- Program search
CREATE INDEX IF NOT EXISTS idx_v2_programs_search
  ON doculet_v2.programs USING gin(
    to_tsvector('english', name || ' ' || COALESCE(description, '') || ' ' || COALESCE(department, ''))
  );

-- Notification search
CREATE INDEX IF NOT EXISTS idx_v2_notifications_search
  ON doculet_v2.notifications USING gin(
    to_tsvector('english', title || ' ' || body)
  );

-- ============================================================================
-- JSONB Indexes
-- ============================================================================

-- Profile address search
CREATE INDEX IF NOT EXISTS idx_v2_profiles_address_city
  ON doculet_v2.profiles USING gin((address->'city'));

CREATE INDEX IF NOT EXISTS idx_v2_profiles_address_country
  ON doculet_v2.profiles USING gin((address->'country'));

-- Document extracted data fields
CREATE INDEX IF NOT EXISTS idx_v2_extracted_data_fields
  ON doculet_v2.document_extracted_data USING gin(fields);

-- Application metadata
CREATE INDEX IF NOT EXISTS idx_v2_applications_submitted_docs
  ON doculet_v2.applications USING gin(submitted_documents);

-- Transaction metadata
CREATE INDEX IF NOT EXISTS idx_v2_transactions_metadata
  ON doculet_v2.transactions USING gin(metadata)
  WHERE metadata IS NOT NULL AND metadata != '{}';

-- ============================================================================
-- Partial Indexes for Active Records
-- ============================================================================

-- Active subscriptions only
CREATE INDEX IF NOT EXISTS idx_v2_subscriptions_active_details
  ON doculet_v2.subscriptions(user_id, plan_type, current_period_end)
  WHERE status = 'active';

-- Non-revoked share links
CREATE INDEX IF NOT EXISTS idx_v2_share_links_active_token
  ON doculet_v2.share_links(token)
  WHERE status = 'active';

-- Unread in-app notifications
CREATE INDEX IF NOT EXISTS idx_v2_notifications_user_unread
  ON doculet_v2.notifications(user_id, created_at DESC)
  WHERE notification_type = 'in_app' AND read = false;

-- High-risk verifications
CREATE INDEX IF NOT EXISTS idx_v2_verifications_high_risk
  ON doculet_v2.verifications(created_at DESC)
  WHERE risk_level IN ('high', 'critical') AND status NOT IN ('verified', 'rejected');

-- ============================================================================
-- Expression Indexes
-- ============================================================================

-- Lowercase email for case-insensitive lookup
CREATE INDEX IF NOT EXISTS idx_v2_profiles_email_lower
  ON doculet_v2.profiles(lower(email));

-- Date-based queries on timestamps
CREATE INDEX IF NOT EXISTS idx_v2_documents_created_date
  ON doculet_v2.documents(date(created_at));

CREATE INDEX IF NOT EXISTS idx_v2_transactions_created_date
  ON doculet_v2.transactions(date(created_at));

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON INDEX doculet_v2.idx_v2_documents_user_recent IS 'Optimizes user dashboard document listing';
COMMENT ON INDEX doculet_v2.idx_v2_applications_university_pending IS 'Optimizes university application review queue';
