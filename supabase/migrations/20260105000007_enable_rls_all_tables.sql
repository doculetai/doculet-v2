-- Migration: Enable Row Level Security on all tables
-- This must be done before creating policies
-- Depends on: All table creation migrations

-- ============================================================================
-- Enable RLS on Core Tables (26 tables)
-- ============================================================================

ALTER TABLE doculet_v2.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.document_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.document_extracted_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.share_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.share_link_accesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.verification_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.fraud_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.identity_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.sponsorships ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.sponsor_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.attestations ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.bank_statements ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.statement_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.application_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.credit_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Enable RLS on Auth Tables (6 tables)
-- ============================================================================

ALTER TABLE doculet_v2.auth_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.login_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.totp_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.magic_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Enable RLS on Disbursement Tables (2 tables)
-- ============================================================================

ALTER TABLE doculet_v2.disbursements ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.fund_allocations ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Enable RLS on Document Shares Table (1 table)
-- ============================================================================

ALTER TABLE doculet_v2.document_shares ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Enable RLS on Domain Events Table (1 table)
-- ============================================================================

ALTER TABLE doculet_v2.domain_events ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Total: 36 tables with RLS enabled
-- ============================================================================

COMMENT ON SCHEMA doculet_v2 IS 'Doculet v2 DDD schema with Row Level Security enabled on all 36 tables';
