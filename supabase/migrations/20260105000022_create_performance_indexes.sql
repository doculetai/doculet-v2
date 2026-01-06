-- Migration: Create additional performance indexes for doculet_v2 schema
-- Optimizes frequent queries, RLS policy checks, and dashboard operations
-- Depends on: All table creation migrations

-- ============================================================================
-- 1. COMPOSITE INDEXES FOR COMMON QUERIES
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
-- 2. RLS POLICY OPTIMIZATION INDEXES
-- ============================================================================

-- Document owner lookup (critical for RLS)
CREATE INDEX IF NOT EXISTS idx_v2_documents_user_id
  ON doculet_v2.documents(user_id);

-- Verification document lookup
CREATE INDEX IF NOT EXISTS idx_v2_verifications_document_id
  ON doculet_v2.verifications(document_id);

-- Application university lookup
CREATE INDEX IF NOT EXISTS idx_v2_applications_university_student
  ON doculet_v2.applications(university_id, student_id)
  WHERE status NOT IN ('draft', 'withdrawn', 'expired');

-- Sponsorship relationship lookup
CREATE INDEX IF NOT EXISTS idx_v2_sponsorships_relationship
  ON doculet_v2.sponsorships(sponsor_id, student_id)
  WHERE status IN ('pending', 'active');

-- Document shares lookup
CREATE INDEX IF NOT EXISTS idx_v2_document_shares_shared_with
  ON doculet_v2.document_shares(shared_with_id, document_id)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_v2_document_shares_document
  ON doculet_v2.document_shares(document_id, shared_with_id)
  WHERE status = 'active';

-- ============================================================================
-- 3. FULL-TEXT SEARCH INDEXES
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

-- Profile name search
CREATE INDEX IF NOT EXISTS idx_v2_profiles_name_search
  ON doculet_v2.profiles USING gin(
    to_tsvector('english', COALESCE(first_name, '') || ' ' || COALESCE(last_name, ''))
  );

-- ============================================================================
-- 4. JSONB INDEXES
-- ============================================================================

-- Profile address search
CREATE INDEX IF NOT EXISTS idx_v2_profiles_address_city
  ON doculet_v2.profiles USING gin((address->'city'));

CREATE INDEX IF NOT EXISTS idx_v2_profiles_address_country
  ON doculet_v2.profiles USING gin((address->'country'));

-- University data lookup
CREATE INDEX IF NOT EXISTS idx_v2_profiles_university_name
  ON doculet_v2.profiles USING gin((university_data->'institutionName'));

-- Document extracted data fields
CREATE INDEX IF NOT EXISTS idx_v2_extracted_data_fields
  ON doculet_v2.document_extracted_data USING gin(fields);

-- Application submitted documents (for array contains checks)
CREATE INDEX IF NOT EXISTS idx_v2_applications_submitted_docs
  ON doculet_v2.applications USING gin(submitted_documents);

-- Transaction metadata
CREATE INDEX IF NOT EXISTS idx_v2_transactions_metadata
  ON doculet_v2.transactions USING gin(metadata)
  WHERE metadata IS NOT NULL AND metadata != '{}';

-- Verification results details
CREATE INDEX IF NOT EXISTS idx_v2_verification_results_details
  ON doculet_v2.verification_results USING gin(details);

-- ============================================================================
-- 5. PARTIAL INDEXES FOR ACTIVE RECORDS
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

-- High-risk verifications for admin attention
CREATE INDEX IF NOT EXISTS idx_v2_verifications_high_risk
  ON doculet_v2.verifications(created_at DESC)
  WHERE risk_level IN ('high', 'critical') AND status NOT IN ('verified', 'rejected');

-- Pending sponsorships awaiting approval
CREATE INDEX IF NOT EXISTS idx_v2_sponsorships_pending
  ON doculet_v2.sponsorships(created_at DESC)
  WHERE status = 'pending';

-- Pending disbursements
CREATE INDEX IF NOT EXISTS idx_v2_disbursements_pending
  ON doculet_v2.disbursements(created_at DESC)
  WHERE status IN ('pending', 'processing');

-- Active bank accounts
CREATE INDEX IF NOT EXISTS idx_v2_bank_accounts_user_active
  ON doculet_v2.bank_accounts(user_id)
  WHERE status = 'active';

-- ============================================================================
-- 6. EXPRESSION INDEXES
-- ============================================================================

-- Lowercase email for case-insensitive lookup
CREATE INDEX IF NOT EXISTS idx_v2_profiles_email_lower
  ON doculet_v2.profiles(lower(email));

-- Date-based queries use the existing created_at/submitted_at indexes
-- (date() function is not immutable on timestamptz, so expression indexes
-- would require timezone specification which adds complexity)

-- ============================================================================
-- 7. FOREIGN KEY INDEXES (for join performance)
-- ============================================================================

-- Document versions
CREATE INDEX IF NOT EXISTS idx_v2_document_versions_document
  ON doculet_v2.document_versions(document_id);

-- Verification results
CREATE INDEX IF NOT EXISTS idx_v2_verification_results_verification
  ON doculet_v2.verification_results(verification_id);

-- Fraud signals
CREATE INDEX IF NOT EXISTS idx_v2_fraud_signals_verification
  ON doculet_v2.fraud_signals(verification_id);

-- Application notes
CREATE INDEX IF NOT EXISTS idx_v2_application_notes_application
  ON doculet_v2.application_notes(application_id);

-- Bank statements
CREATE INDEX IF NOT EXISTS idx_v2_bank_statements_account
  ON doculet_v2.bank_statements(bank_account_id);

-- Statement transactions
CREATE INDEX IF NOT EXISTS idx_v2_statement_transactions_statement
  ON doculet_v2.statement_transactions(statement_id);

-- Fund allocations
CREATE INDEX IF NOT EXISTS idx_v2_fund_allocations_sponsor
  ON doculet_v2.fund_allocations(sponsor_id);

CREATE INDEX IF NOT EXISTS idx_v2_fund_allocations_sponsorship
  ON doculet_v2.fund_allocations(sponsorship_id)
  WHERE sponsorship_id IS NOT NULL;

-- Credit reservations
CREATE INDEX IF NOT EXISTS idx_v2_credit_reservations_wallet
  ON doculet_v2.credit_reservations(wallet_id);

-- Share link accesses
CREATE INDEX IF NOT EXISTS idx_v2_share_link_accesses_link
  ON doculet_v2.share_link_accesses(share_link_id);

-- ============================================================================
-- 8. UNIQUE INDEXES FOR BUSINESS RULES
-- ============================================================================

-- One active subscription per user per type
CREATE UNIQUE INDEX IF NOT EXISTS idx_v2_subscriptions_user_plan_unique
  ON doculet_v2.subscriptions(user_id, plan_type)
  WHERE status = 'active';

-- One wallet per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_v2_wallets_user_unique
  ON doculet_v2.wallets(user_id);

-- One active identity verification per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_v2_identity_verifications_user_active
  ON doculet_v2.identity_verifications(user_id)
  WHERE status IN ('pending', 'verified');

-- One active enrollment per student per program
CREATE UNIQUE INDEX IF NOT EXISTS idx_v2_enrollments_student_program_active
  ON doculet_v2.enrollments(student_id, program_id)
  WHERE status IN ('active', 'suspended');

-- ============================================================================
-- 9. DOMAIN EVENTS INDEXES (for event sourcing/replay)
-- ============================================================================

-- Events by aggregate (for replay)
CREATE INDEX IF NOT EXISTS idx_v2_domain_events_aggregate
  ON doculet_v2.domain_events(aggregate_id, version ASC);

-- Events by type (for projections)
CREATE INDEX IF NOT EXISTS idx_v2_domain_events_type
  ON doculet_v2.domain_events(event_type, occurred_at DESC);

-- Unprocessed events (for handlers)
CREATE INDEX IF NOT EXISTS idx_v2_domain_events_unprocessed
  ON doculet_v2.domain_events(event_type, stored_at ASC)
  WHERE processed = false;

-- ============================================================================
-- 10. AUTH TABLES INDEXES
-- (Note: Basic indexes already defined in 20260105000003_create_auth_tables.sql)
-- ============================================================================

-- Additional auth indexes for specific query patterns
-- Session revocation lookup
CREATE INDEX IF NOT EXISTS idx_v2_auth_sessions_revoked
  ON doculet_v2.auth_sessions(user_id, revoked_at)
  WHERE revoked_at IS NOT NULL;

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON INDEX doculet_v2.idx_v2_documents_user_recent IS 'Optimizes user dashboard document listing';
COMMENT ON INDEX doculet_v2.idx_v2_applications_university_pending IS 'Optimizes university application review queue';
COMMENT ON INDEX doculet_v2.idx_v2_sponsorships_sponsor_active IS 'Optimizes sponsor dashboard sponsorship listing';
COMMENT ON INDEX doculet_v2.idx_v2_documents_search IS 'Full-text search on document names and descriptions';
COMMENT ON INDEX doculet_v2.idx_v2_programs_search IS 'Full-text search on program details';
COMMENT ON INDEX doculet_v2.idx_v2_profiles_email_lower IS 'Case-insensitive email lookups';
COMMENT ON INDEX doculet_v2.idx_v2_subscriptions_user_plan_unique IS 'Enforces one active subscription per user per plan type';
COMMENT ON INDEX doculet_v2.idx_v2_wallets_user_unique IS 'Enforces one wallet per user';
COMMENT ON INDEX doculet_v2.idx_v2_domain_events_unprocessed IS 'Event handler polling for unprocessed events';
