-- Migration: Enable Row Level Security on all v2 tables
-- This must be done before creating policies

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

COMMENT ON SCHEMA doculet_v2 IS 'Doculet v2 DDD schema - Row Level Security enabled on all 26 tables';
