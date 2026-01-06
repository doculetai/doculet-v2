-- Migration: Create all v2 tables in doculet_v2 schema
-- This migration creates all 26 tables with the doculet_v2 schema prefix
-- Safe: Does not modify any existing tables in public schema

-- ============================================================================
-- Utility Function (in doculet_v2 schema)
-- ============================================================================

CREATE OR REPLACE FUNCTION doculet_v2.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. Profiles Table (User aggregate)
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Core identity
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  role TEXT NOT NULL CHECK (role IN ('student', 'sponsor', 'university', 'admin')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'onboarding', 'active', 'suspended', 'deactivated', 'deleted')),

  -- Profile information
  first_name TEXT,
  last_name TEXT,
  date_of_birth DATE,
  nationality TEXT,
  address JSONB DEFAULT '{}',
  avatar TEXT,
  timezone TEXT DEFAULT 'Africa/Lagos',
  language TEXT DEFAULT 'en',

  -- Preferences
  preferences JSONB NOT NULL DEFAULT '{
    "emailNotifications": true,
    "smsNotifications": false,
    "marketingEmails": true,
    "twoFactorEnabled": false
  }',

  -- Onboarding progress
  onboarding JSONB NOT NULL DEFAULT '{
    "emailVerified": false,
    "profileCompleted": false,
    "phoneVerified": false,
    "identityVerified": false,
    "roleSpecificCompleted": false
  }',

  -- Role-specific data
  student_data JSONB,
  sponsor_data JSONB,
  university_data JSONB,

  -- Account status
  last_login_at TIMESTAMPTZ,
  suspended_until TIMESTAMPTZ,
  suspension_reason TEXT,
  deleted_at TIMESTAMPTZ,
  deletion_reason TEXT,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID,
  updated_by UUID
);

CREATE INDEX idx_v2_profiles_email ON doculet_v2.profiles(email);
CREATE INDEX idx_v2_profiles_role ON doculet_v2.profiles(role);
CREATE INDEX idx_v2_profiles_status ON doculet_v2.profiles(status);
CREATE INDEX idx_v2_profiles_created_at ON doculet_v2.profiles(created_at DESC);
CREATE INDEX idx_v2_profiles_name_search ON doculet_v2.profiles USING gin(
  to_tsvector('english', COALESCE(first_name, '') || ' ' || COALESCE(last_name, ''))
);

CREATE TRIGGER update_v2_profiles_updated_at
  BEFORE UPDATE ON doculet_v2.profiles
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.profiles IS 'User profiles with role-specific data (Student, Sponsor, University, Admin)';

-- ============================================================================
-- 2. Documents Table (Document aggregate)
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Document classification
  document_type TEXT NOT NULL CHECK (document_type IN (
    'bank_statement', 'proof_of_funds', 'acceptance_letter', 'transcript',
    'passport', 'national_id', 'birth_certificate', 'sponsorship_letter',
    'affidavit_of_support', 'tax_return', 'employment_letter',
    'bank_reference_letter', 'tuition_invoice', 'scholarship_letter',
    'proof_of_accommodation', 'other'
  )),

  -- Status tracking
  status TEXT NOT NULL DEFAULT 'uploaded' CHECK (status IN (
    'uploaded', 'processing', 'analyzed', 'verified', 'rejected', 'expired', 'archived'
  )),

  -- Metadata
  name TEXT,
  description TEXT,
  current_version_id UUID,

  -- Verification linkage
  verification_id UUID,
  certificate_id TEXT,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES doculet_v2.profiles(id),
  updated_by UUID REFERENCES doculet_v2.profiles(id)
);

CREATE INDEX idx_v2_documents_user_id ON doculet_v2.documents(user_id);
CREATE INDEX idx_v2_documents_type ON doculet_v2.documents(document_type);
CREATE INDEX idx_v2_documents_status ON doculet_v2.documents(status);
CREATE INDEX idx_v2_documents_created_at ON doculet_v2.documents(created_at DESC);
CREATE INDEX idx_v2_documents_verification_id ON doculet_v2.documents(verification_id) WHERE verification_id IS NOT NULL;

CREATE TRIGGER update_v2_documents_updated_at
  BEFORE UPDATE ON doculet_v2.documents
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.documents IS 'Document aggregate for financial proof verification';

-- ============================================================================
-- 3. Document Versions Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.document_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES doculet_v2.documents(id) ON DELETE CASCADE,

  -- Version info
  version_number INTEGER NOT NULL,
  is_current_version BOOLEAN NOT NULL DEFAULT false,

  -- File details
  file_name TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes > 0),
  mime_type TEXT NOT NULL,
  file_hash TEXT NOT NULL,
  storage_key TEXT NOT NULL,

  -- Version metadata
  reason TEXT CHECK (reason IN ('initial_upload', 'update', 'correction', 'quality_improvement', 'resubmission')),
  notes TEXT,

  -- Upload info
  uploaded_by UUID NOT NULL REFERENCES doculet_v2.profiles(id),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_document_versions_document_id ON doculet_v2.document_versions(document_id);
CREATE INDEX idx_v2_document_versions_current ON doculet_v2.document_versions(document_id, is_current_version) WHERE is_current_version = true;
CREATE INDEX idx_v2_document_versions_hash ON doculet_v2.document_versions(file_hash);
CREATE UNIQUE INDEX idx_v2_document_versions_unique_version ON doculet_v2.document_versions(document_id, version_number);

-- Add FK for current_version_id
ALTER TABLE doculet_v2.documents
  ADD CONSTRAINT fk_v2_documents_current_version
  FOREIGN KEY (current_version_id) REFERENCES doculet_v2.document_versions(id);

COMMENT ON TABLE doculet_v2.document_versions IS 'Version history for documents with file storage references';

-- ============================================================================
-- 4. Document Extracted Data Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.document_extracted_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES doculet_v2.documents(id) ON DELETE CASCADE,
  version_id UUID NOT NULL REFERENCES doculet_v2.document_versions(id) ON DELETE CASCADE,

  -- Extraction metadata
  extraction_method TEXT NOT NULL DEFAULT 'ai',
  ai_model TEXT,
  confidence DECIMAL(5,4) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  confidence_level TEXT NOT NULL CHECK (confidence_level IN ('very_high', 'high', 'medium', 'low', 'very_low')),

  -- Extracted fields
  fields JSONB NOT NULL DEFAULT '{}',

  -- Financial amounts
  primary_amount_kobo BIGINT,
  primary_currency TEXT,

  -- Issues detected
  detected_issues JSONB DEFAULT '[]',
  has_high_severity_issues BOOLEAN DEFAULT false,

  -- AI analysis metadata
  raw_response JSONB,
  processing_time_ms INTEGER,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_v2_extracted_data_document ON doculet_v2.document_extracted_data(document_id);
CREATE INDEX idx_v2_extracted_data_version ON doculet_v2.document_extracted_data(version_id);
CREATE INDEX idx_v2_extracted_data_confidence ON doculet_v2.document_extracted_data(confidence_level);

COMMENT ON TABLE doculet_v2.document_extracted_data IS 'AI-extracted data from documents with confidence scores';

-- ============================================================================
-- 5. Share Links Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.share_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES doculet_v2.documents(id) ON DELETE CASCADE,

  -- Share token
  token TEXT NOT NULL UNIQUE,
  name TEXT,

  -- Access settings
  expires_at TIMESTAMPTZ,
  max_views INTEGER,
  view_count INTEGER NOT NULL DEFAULT 0,
  requires_email BOOLEAN NOT NULL DEFAULT false,
  requires_password BOOLEAN NOT NULL DEFAULT false,
  password_hash TEXT,
  allowed_domains TEXT[],

  -- Display options
  show_name BOOLEAN NOT NULL DEFAULT true,
  show_sensitive_data BOOLEAN NOT NULL DEFAULT false,
  show_verification_status BOOLEAN NOT NULL DEFAULT true,
  allow_download BOOLEAN NOT NULL DEFAULT false,
  watermark_enabled BOOLEAN NOT NULL DEFAULT true,

  -- Status tracking
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked', 'expired')),
  revoked_at TIMESTAMPTZ,
  revoked_by UUID REFERENCES doculet_v2.profiles(id),

  -- Audit
  created_by UUID NOT NULL REFERENCES doculet_v2.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_accessed_at TIMESTAMPTZ
);

CREATE INDEX idx_v2_share_links_document ON doculet_v2.share_links(document_id);
CREATE INDEX idx_v2_share_links_token ON doculet_v2.share_links(token);
CREATE INDEX idx_v2_share_links_status ON doculet_v2.share_links(status);
CREATE INDEX idx_v2_share_links_expires ON doculet_v2.share_links(expires_at) WHERE expires_at IS NOT NULL AND status = 'active';

COMMENT ON TABLE doculet_v2.share_links IS 'Document share links with access controls and expiration';

-- ============================================================================
-- 6. Share Link Accesses Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.share_link_accesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  share_link_id UUID NOT NULL REFERENCES doculet_v2.share_links(id) ON DELETE CASCADE,

  -- Viewer information
  viewer_email TEXT,
  viewer_ip INET,
  user_agent TEXT,

  -- Access metadata
  accessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_share_link_accesses_link ON doculet_v2.share_link_accesses(share_link_id);
CREATE INDEX idx_v2_share_link_accesses_time ON doculet_v2.share_link_accesses(accessed_at DESC);
CREATE INDEX idx_v2_share_link_accesses_email ON doculet_v2.share_link_accesses(viewer_email) WHERE viewer_email IS NOT NULL;

COMMENT ON TABLE doculet_v2.share_link_accesses IS 'Audit log of share link views';

-- ============================================================================
-- 7. Verifications Table (Verification aggregate)
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES doculet_v2.documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Verification tier
  tier TEXT NOT NULL CHECK (tier IN ('basic', 'standard', 'premium', 'enterprise')),

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'in_progress', 'ai_complete', 'bank_complete', 'identity_complete',
    'verified', 'rejected', 'expired'
  )),

  -- Trust scoring
  trust_score INTEGER CHECK (trust_score >= 0 AND trust_score <= 100),
  risk_level TEXT NOT NULL DEFAULT 'low' CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),

  -- Outcome
  rejection_reason TEXT,
  certificate_id TEXT,
  expires_at TIMESTAMPTZ,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES doculet_v2.profiles(id),
  updated_by UUID REFERENCES doculet_v2.profiles(id)
);

CREATE INDEX idx_v2_verifications_document ON doculet_v2.verifications(document_id);
CREATE INDEX idx_v2_verifications_user ON doculet_v2.verifications(user_id);
CREATE INDEX idx_v2_verifications_status ON doculet_v2.verifications(status);
CREATE INDEX idx_v2_verifications_tier ON doculet_v2.verifications(tier);
CREATE INDEX idx_v2_verifications_risk ON doculet_v2.verifications(risk_level) WHERE risk_level IN ('high', 'critical');
CREATE INDEX idx_v2_verifications_expires ON doculet_v2.verifications(expires_at) WHERE expires_at IS NOT NULL;

CREATE TRIGGER update_v2_verifications_updated_at
  BEFORE UPDATE ON doculet_v2.verifications
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.verifications IS 'Document verification workflow with trust scores';

-- ============================================================================
-- 8. Verification Results Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.verification_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_id UUID NOT NULL REFERENCES doculet_v2.verifications(id) ON DELETE CASCADE,

  -- Step identification
  step_type TEXT NOT NULL CHECK (step_type IN (
    'ai_analysis', 'bank_statement_fetch', 'account_balance_check',
    'transaction_analysis', 'bvn_verification', 'nin_verification',
    'identity_match', 'address_verification', 'manual_review'
  )),

  -- Result
  success BOOLEAN NOT NULL,
  confidence DECIMAL(5,4) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),

  -- Details
  details JSONB NOT NULL DEFAULT '{}',
  error_message TEXT,
  error_code TEXT,

  -- Provider info
  provider TEXT,
  provider_reference TEXT,
  provider_response JSONB,

  -- Timing
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  duration_ms INTEGER,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_verification_results_verification ON doculet_v2.verification_results(verification_id);
CREATE INDEX idx_v2_verification_results_step ON doculet_v2.verification_results(step_type);
CREATE INDEX idx_v2_verification_results_success ON doculet_v2.verification_results(success);

COMMENT ON TABLE doculet_v2.verification_results IS 'Individual verification step results with confidence scores';

-- ============================================================================
-- 9. Fraud Signals Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.fraud_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_id UUID NOT NULL REFERENCES doculet_v2.verifications(id) ON DELETE CASCADE,

  -- Signal type
  signal_type TEXT NOT NULL CHECK (signal_type IN (
    'document_tampering', 'metadata_manipulation', 'amount_inconsistency',
    'date_anomaly', 'font_mismatch', 'digital_artifact', 'duplicate_document',
    'identity_mismatch', 'suspicious_pattern', 'velocity_anomaly',
    'geographic_anomaly', 'device_fingerprint', 'other'
  )),

  -- Severity
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'danger', 'critical')),

  -- Details
  description TEXT NOT NULL,
  evidence JSONB DEFAULT '{}',
  source TEXT,
  confidence DECIMAL(5,4),

  -- Resolution
  reviewed BOOLEAN NOT NULL DEFAULT false,
  reviewed_by UUID REFERENCES doculet_v2.profiles(id),
  reviewed_at TIMESTAMPTZ,
  resolution TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_fraud_signals_verification ON doculet_v2.fraud_signals(verification_id);
CREATE INDEX idx_v2_fraud_signals_type ON doculet_v2.fraud_signals(signal_type);
CREATE INDEX idx_v2_fraud_signals_severity ON doculet_v2.fraud_signals(severity);
CREATE INDEX idx_v2_fraud_signals_unreviewed ON doculet_v2.fraud_signals(reviewed) WHERE reviewed = false;

COMMENT ON TABLE doculet_v2.fraud_signals IS 'Detected fraud indicators with severity levels';

-- ============================================================================
-- 10. Identity Verifications Table (Identity context)
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.identity_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Verification type
  verification_type TEXT NOT NULL CHECK (verification_type IN ('bvn', 'nin', 'drivers_license', 'voters_card', 'passport')),

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'verified', 'failed', 'expired')),

  -- Identity data
  id_number_hash TEXT NOT NULL,
  id_number_last4 TEXT,

  -- Verified data
  verified_data JSONB DEFAULT '{}',
  match_score INTEGER CHECK (match_score >= 0 AND match_score <= 100),

  -- Provider info
  provider TEXT NOT NULL DEFAULT 'dojah',
  provider_reference TEXT,
  provider_response JSONB,

  -- Error handling
  failure_reason TEXT,
  failure_code TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,

  -- Validity
  verified_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_identity_verifications_user ON doculet_v2.identity_verifications(user_id);
CREATE INDEX idx_v2_identity_verifications_type ON doculet_v2.identity_verifications(verification_type);
CREATE INDEX idx_v2_identity_verifications_status ON doculet_v2.identity_verifications(status);
CREATE INDEX idx_v2_identity_verifications_hash ON doculet_v2.identity_verifications(id_number_hash);
CREATE UNIQUE INDEX idx_v2_identity_verifications_unique ON doculet_v2.identity_verifications(user_id, verification_type) WHERE status = 'verified';

CREATE TRIGGER update_v2_identity_verifications_updated_at
  BEFORE UPDATE ON doculet_v2.identity_verifications
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.identity_verifications IS 'BVN/NIN identity verification records via Dojah';

-- ============================================================================
-- 11. Sponsorships Table (Sponsorship context)
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.sponsorships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Participants
  student_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  sponsor_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'active', 'suspended', 'terminated', 'completed'
  )),

  -- Relationship details
  relationship TEXT NOT NULL CHECK (relationship IN (
    'parent', 'guardian', 'relative', 'employer', 'scholarship', 'government', 'other'
  )),
  relationship_description TEXT,

  -- Financial commitment
  committed_amount_kobo BIGINT,
  currency TEXT DEFAULT 'NGN',
  funding_purpose TEXT,

  -- Dates
  start_date DATE,
  end_date DATE,

  -- Termination
  terminated_at TIMESTAMPTZ,
  termination_reason TEXT,
  terminated_by UUID REFERENCES doculet_v2.profiles(id),

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES doculet_v2.profiles(id),
  updated_by UUID REFERENCES doculet_v2.profiles(id)
);

CREATE INDEX idx_v2_sponsorships_student ON doculet_v2.sponsorships(student_id);
CREATE INDEX idx_v2_sponsorships_sponsor ON doculet_v2.sponsorships(sponsor_id);
CREATE INDEX idx_v2_sponsorships_status ON doculet_v2.sponsorships(status);
CREATE UNIQUE INDEX idx_v2_sponsorships_active ON doculet_v2.sponsorships(student_id, sponsor_id) WHERE status IN ('pending', 'active');

CREATE TRIGGER update_v2_sponsorships_updated_at
  BEFORE UPDATE ON doculet_v2.sponsorships
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.sponsorships IS 'Student-Sponsor relationships with financial commitments';

-- ============================================================================
-- 12. Sponsor Invitations Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.sponsor_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Sender and recipient
  student_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  sponsor_email TEXT NOT NULL,
  sponsor_name TEXT,

  -- Invitation token
  token TEXT NOT NULL UNIQUE,
  token_hash TEXT NOT NULL,

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'sent', 'viewed', 'accepted', 'declined', 'expired', 'revoked'
  )),

  -- Relationship context
  proposed_relationship TEXT CHECK (proposed_relationship IN (
    'parent', 'guardian', 'relative', 'employer', 'scholarship', 'government', 'other'
  )),
  personal_message TEXT,

  -- Response tracking
  responded_at TIMESTAMPTZ,
  decline_reason TEXT,
  resultant_sponsorship_id UUID REFERENCES doculet_v2.sponsorships(id),

  -- Expiration
  expires_at TIMESTAMPTZ NOT NULL,

  -- Delivery tracking
  sent_at TIMESTAMPTZ,
  last_sent_at TIMESTAMPTZ,
  send_count INTEGER NOT NULL DEFAULT 0,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_sponsor_invitations_student ON doculet_v2.sponsor_invitations(student_id);
CREATE INDEX idx_v2_sponsor_invitations_email ON doculet_v2.sponsor_invitations(sponsor_email);
CREATE INDEX idx_v2_sponsor_invitations_token ON doculet_v2.sponsor_invitations(token);
CREATE INDEX idx_v2_sponsor_invitations_token_hash ON doculet_v2.sponsor_invitations(token_hash);
CREATE INDEX idx_v2_sponsor_invitations_status ON doculet_v2.sponsor_invitations(status);
CREATE INDEX idx_v2_sponsor_invitations_expires ON doculet_v2.sponsor_invitations(expires_at) WHERE status IN ('pending', 'sent', 'viewed');

CREATE TRIGGER update_v2_sponsor_invitations_updated_at
  BEFORE UPDATE ON doculet_v2.sponsor_invitations
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.sponsor_invitations IS 'Invitations from students to potential sponsors';

-- ============================================================================
-- 13. Attestations Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.attestations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Participants
  sponsorship_id UUID NOT NULL REFERENCES doculet_v2.sponsorships(id) ON DELETE CASCADE,
  sponsor_id UUID NOT NULL REFERENCES doculet_v2.profiles(id),
  student_id UUID NOT NULL REFERENCES doculet_v2.profiles(id),

  -- Type and target
  attestation_type TEXT NOT NULL CHECK (attestation_type IN (
    'financial_support', 'relationship', 'document_verification',
    'application_endorsement', 'identity_confirmation'
  )),
  target_type TEXT,
  target_id UUID,

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'submitted', 'verified', 'rejected', 'expired', 'revoked'
  )),

  -- Attestation content
  statement TEXT NOT NULL,
  amount_attested_kobo BIGINT,
  supporting_documents UUID[],

  -- Verification
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES doculet_v2.profiles(id),
  rejection_reason TEXT,

  -- Signature
  signature_hash TEXT,
  signed_at TIMESTAMPTZ,
  ip_address INET,
  user_agent TEXT,

  -- Validity
  expires_at TIMESTAMPTZ,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_attestations_sponsorship ON doculet_v2.attestations(sponsorship_id);
CREATE INDEX idx_v2_attestations_sponsor ON doculet_v2.attestations(sponsor_id);
CREATE INDEX idx_v2_attestations_student ON doculet_v2.attestations(student_id);
CREATE INDEX idx_v2_attestations_status ON doculet_v2.attestations(status);
CREATE INDEX idx_v2_attestations_target ON doculet_v2.attestations(target_type, target_id) WHERE target_id IS NOT NULL;

CREATE TRIGGER update_v2_attestations_updated_at
  BEFORE UPDATE ON doculet_v2.attestations
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.attestations IS 'Sponsor attestations for student documents and applications';

-- ============================================================================
-- 14. Bank Accounts Table (Banking context)
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.bank_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Bank details
  bank_name TEXT NOT NULL,
  bank_code TEXT,
  account_name TEXT NOT NULL,
  account_number_last4 TEXT NOT NULL,
  account_number_hash TEXT NOT NULL,
  account_type TEXT CHECK (account_type IN ('savings', 'current', 'other')),
  currency TEXT NOT NULL DEFAULT 'NGN',

  -- Mono integration
  mono_account_id TEXT UNIQUE,
  mono_code TEXT,
  access_token_encrypted TEXT,

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'linked', 'active', 'stale', 'disconnected', 'error'
  )),

  -- Balance
  cached_balance_kobo BIGINT,
  balance_updated_at TIMESTAMPTZ,

  -- Sync tracking
  last_sync_at TIMESTAMPTZ,
  next_sync_at TIMESTAMPTZ,
  sync_error TEXT,
  consecutive_failures INTEGER NOT NULL DEFAULT 0,

  -- Verification
  ownership_verified BOOLEAN NOT NULL DEFAULT false,
  ownership_verified_at TIMESTAMPTZ,
  ownership_match_score INTEGER,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_bank_accounts_user ON doculet_v2.bank_accounts(user_id);
CREATE INDEX idx_v2_bank_accounts_mono ON doculet_v2.bank_accounts(mono_account_id) WHERE mono_account_id IS NOT NULL;
CREATE INDEX idx_v2_bank_accounts_status ON doculet_v2.bank_accounts(status);
CREATE INDEX idx_v2_bank_accounts_stale ON doculet_v2.bank_accounts(next_sync_at) WHERE status = 'active' AND next_sync_at < NOW();

CREATE TRIGGER update_v2_bank_accounts_updated_at
  BEFORE UPDATE ON doculet_v2.bank_accounts
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.bank_accounts IS 'Linked bank accounts via Mono for statement verification';

-- ============================================================================
-- 15. Bank Statements Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.bank_statements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_account_id UUID NOT NULL REFERENCES doculet_v2.bank_accounts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Statement period
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  period_label TEXT,

  -- Summary
  opening_balance_kobo BIGINT NOT NULL,
  closing_balance_kobo BIGINT NOT NULL,
  total_credits_kobo BIGINT NOT NULL DEFAULT 0,
  total_debits_kobo BIGINT NOT NULL DEFAULT 0,
  transaction_count INTEGER NOT NULL DEFAULT 0,
  average_balance_kobo BIGINT,

  -- Analysis results
  analysis_status TEXT DEFAULT 'pending' CHECK (analysis_status IN ('pending', 'analyzing', 'complete', 'failed')),
  analysis_result JSONB DEFAULT '{}',
  red_flags JSONB DEFAULT '[]',
  health_score INTEGER CHECK (health_score >= 0 AND health_score <= 100),

  -- Source
  source TEXT NOT NULL DEFAULT 'mono' CHECK (source IN ('mono', 'upload', 'manual')),
  mono_statement_id TEXT,
  document_id UUID REFERENCES doculet_v2.documents(id),

  -- Fetched data
  raw_data JSONB,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_bank_statements_account ON doculet_v2.bank_statements(bank_account_id);
CREATE INDEX idx_v2_bank_statements_user ON doculet_v2.bank_statements(user_id);
CREATE INDEX idx_v2_bank_statements_period ON doculet_v2.bank_statements(period_start, period_end);
CREATE UNIQUE INDEX idx_v2_bank_statements_unique_period ON doculet_v2.bank_statements(bank_account_id, period_start, period_end);

COMMENT ON TABLE doculet_v2.bank_statements IS 'Bank statement records with financial analysis';

-- ============================================================================
-- 16. Statement Transactions Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.statement_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  statement_id UUID NOT NULL REFERENCES doculet_v2.bank_statements(id) ON DELETE CASCADE,
  bank_account_id UUID NOT NULL REFERENCES doculet_v2.bank_accounts(id) ON DELETE CASCADE,

  -- Transaction details
  transaction_date DATE NOT NULL,
  value_date DATE,
  narration TEXT NOT NULL,
  reference TEXT,

  -- Amount
  amount_kobo BIGINT NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('credit', 'debit')),
  currency TEXT NOT NULL DEFAULT 'NGN',

  -- Balance
  balance_after_kobo BIGINT,

  -- Categorization
  category TEXT,
  subcategory TEXT,
  counterparty TEXT,
  is_recurring BOOLEAN DEFAULT false,

  -- Analysis flags
  is_suspicious BOOLEAN DEFAULT false,
  suspicion_reason TEXT,
  is_salary BOOLEAN DEFAULT false,

  -- Source reference
  mono_transaction_id TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_statement_transactions_statement ON doculet_v2.statement_transactions(statement_id);
CREATE INDEX idx_v2_statement_transactions_account ON doculet_v2.statement_transactions(bank_account_id);
CREATE INDEX idx_v2_statement_transactions_date ON doculet_v2.statement_transactions(transaction_date);
CREATE INDEX idx_v2_statement_transactions_type ON doculet_v2.statement_transactions(transaction_type);
CREATE INDEX idx_v2_statement_transactions_suspicious ON doculet_v2.statement_transactions(is_suspicious) WHERE is_suspicious = true;

COMMENT ON TABLE doculet_v2.statement_transactions IS 'Individual bank transactions for analysis';

-- ============================================================================
-- 17. Programs Table (University context)
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Program details
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  description TEXT,
  department TEXT,
  faculty TEXT,

  -- Degree info
  degree_type TEXT NOT NULL CHECK (degree_type IN (
    'certificate', 'diploma', 'bachelor', 'master', 'doctorate', 'professional'
  )),
  duration_months INTEGER NOT NULL,
  study_mode TEXT NOT NULL CHECK (study_mode IN ('full_time', 'part_time', 'online', 'hybrid')),

  -- Intake
  intake_start DATE,
  intake_end DATE,
  academic_year TEXT,
  semester TEXT,

  -- Capacity
  total_capacity INTEGER,
  current_enrollment INTEGER NOT NULL DEFAULT 0,
  available_spots INTEGER GENERATED ALWAYS AS (total_capacity - current_enrollment) STORED,

  -- Requirements
  min_proof_of_funds_ngn BIGINT,
  required_documents TEXT[],
  additional_requirements JSONB DEFAULT '{}',

  -- Fees
  tuition_fee_kobo BIGINT,
  application_fee_kobo BIGINT,
  other_fees_kobo BIGINT,
  currency TEXT NOT NULL DEFAULT 'NGN',

  -- Status
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'closed', 'archived')),
  published_at TIMESTAMPTZ,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_programs_university ON doculet_v2.programs(university_id);
CREATE INDEX idx_v2_programs_status ON doculet_v2.programs(status);
CREATE INDEX idx_v2_programs_degree ON doculet_v2.programs(degree_type);
CREATE UNIQUE INDEX idx_v2_programs_code ON doculet_v2.programs(university_id, code);
CREATE INDEX idx_v2_programs_intake ON doculet_v2.programs(intake_start, intake_end) WHERE status = 'published';

CREATE TRIGGER update_v2_programs_updated_at
  BEFORE UPDATE ON doculet_v2.programs
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.programs IS 'University programs with requirements and fees';

-- ============================================================================
-- 18. Applications Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Participants
  student_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  program_id UUID NOT NULL REFERENCES doculet_v2.programs(id) ON DELETE CASCADE,
  university_id UUID NOT NULL REFERENCES doculet_v2.profiles(id),

  -- Status
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
    'draft', 'submitted', 'under_review', 'documents_requested',
    'interview_scheduled', 'approved', 'rejected', 'waitlisted',
    'accepted', 'enrolled', 'withdrawn', 'expired'
  )),

  -- Application reference
  application_number TEXT UNIQUE,

  -- Submitted documents
  submitted_documents UUID[],

  -- Financial proof
  proof_of_funds_status TEXT DEFAULT 'pending' CHECK (proof_of_funds_status IN (
    'pending', 'submitted', 'verified', 'insufficient', 'rejected'
  )),
  verified_funds_kobo BIGINT,
  funds_verification_id UUID REFERENCES doculet_v2.verifications(id),

  -- Sponsor attestation
  sponsor_attestation_id UUID REFERENCES doculet_v2.attestations(id),
  sponsor_attestation_status TEXT CHECK (sponsor_attestation_status IN ('pending', 'received', 'verified')),

  -- Decision
  decision_date TIMESTAMPTZ,
  decision_by UUID REFERENCES doculet_v2.profiles(id),
  decision_notes TEXT,
  rejection_reasons TEXT[],

  -- Offer
  offer_letter_document_id UUID REFERENCES doculet_v2.documents(id),
  offer_expires_at TIMESTAMPTZ,
  offer_accepted_at TIMESTAMPTZ,

  -- Fees
  application_fee_paid BOOLEAN NOT NULL DEFAULT false,
  application_fee_transaction_id UUID,

  -- Deadlines
  submitted_at TIMESTAMPTZ,
  deadline TIMESTAMPTZ,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_applications_student ON doculet_v2.applications(student_id);
CREATE INDEX idx_v2_applications_program ON doculet_v2.applications(program_id);
CREATE INDEX idx_v2_applications_university ON doculet_v2.applications(university_id);
CREATE INDEX idx_v2_applications_status ON doculet_v2.applications(status);
CREATE INDEX idx_v2_applications_number ON doculet_v2.applications(application_number) WHERE application_number IS NOT NULL;
CREATE UNIQUE INDEX idx_v2_applications_unique ON doculet_v2.applications(student_id, program_id) WHERE status NOT IN ('withdrawn', 'expired');

CREATE TRIGGER update_v2_applications_updated_at
  BEFORE UPDATE ON doculet_v2.applications
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.applications IS 'Student applications to university programs';

-- ============================================================================
-- 19. Application Notes Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.application_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES doculet_v2.applications(id) ON DELETE CASCADE,

  -- Note content
  content TEXT NOT NULL,
  note_type TEXT NOT NULL DEFAULT 'general' CHECK (note_type IN (
    'general', 'review', 'documents', 'interview', 'decision', 'follow_up'
  )),

  -- Author
  author_id UUID NOT NULL REFERENCES doculet_v2.profiles(id),
  author_name TEXT,

  -- Visibility
  is_internal BOOLEAN NOT NULL DEFAULT true,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_application_notes_application ON doculet_v2.application_notes(application_id);
CREATE INDEX idx_v2_application_notes_author ON doculet_v2.application_notes(author_id);
CREATE INDEX idx_v2_application_notes_type ON doculet_v2.application_notes(note_type);

CREATE TRIGGER update_v2_application_notes_updated_at
  BEFORE UPDATE ON doculet_v2.application_notes
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.application_notes IS 'Internal notes and comments on applications';

-- ============================================================================
-- 20. Enrollments Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Link to application
  application_id UUID NOT NULL REFERENCES doculet_v2.applications(id),
  student_id UUID NOT NULL REFERENCES doculet_v2.profiles(id),
  program_id UUID NOT NULL REFERENCES doculet_v2.programs(id),
  university_id UUID NOT NULL REFERENCES doculet_v2.profiles(id),

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'confirmed', 'deferred', 'active', 'on_hold',
    'graduated', 'withdrawn', 'expelled', 'transferred'
  )),

  -- Enrollment details
  enrollment_number TEXT UNIQUE,
  academic_year TEXT NOT NULL,
  semester TEXT NOT NULL,
  study_mode TEXT NOT NULL CHECK (study_mode IN ('full_time', 'part_time', 'online', 'hybrid')),

  -- Dates
  enrollment_date DATE,
  expected_start_date DATE,
  actual_start_date DATE,
  expected_end_date DATE,
  actual_end_date DATE,

  -- Deferral
  deferred BOOLEAN NOT NULL DEFAULT false,
  deferred_until DATE,
  deferral_reason TEXT,

  -- Fees
  tuition_fee_kobo BIGINT,
  fees_paid_kobo BIGINT NOT NULL DEFAULT 0,
  fees_outstanding_kobo BIGINT GENERATED ALWAYS AS (COALESCE(tuition_fee_kobo, 0) - fees_paid_kobo) STORED,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_enrollments_student ON doculet_v2.enrollments(student_id);
CREATE INDEX idx_v2_enrollments_program ON doculet_v2.enrollments(program_id);
CREATE INDEX idx_v2_enrollments_university ON doculet_v2.enrollments(university_id);
CREATE INDEX idx_v2_enrollments_application ON doculet_v2.enrollments(application_id);
CREATE INDEX idx_v2_enrollments_status ON doculet_v2.enrollments(status);
CREATE INDEX idx_v2_enrollments_academic_year ON doculet_v2.enrollments(academic_year, semester);

CREATE TRIGGER update_v2_enrollments_updated_at
  BEFORE UPDATE ON doculet_v2.enrollments
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.enrollments IS 'Confirmed student enrollments in programs';

-- ============================================================================
-- 21. Wallets Table (Payment context)
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Balance
  total_balance_kobo BIGINT NOT NULL DEFAULT 0 CHECK (total_balance_kobo >= 0),
  reserved_balance_kobo BIGINT NOT NULL DEFAULT 0 CHECK (reserved_balance_kobo >= 0),
  available_balance_kobo BIGINT GENERATED ALWAYS AS (total_balance_kobo - reserved_balance_kobo) STORED,

  -- Status
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen', 'closed')),
  frozen_reason TEXT,
  frozen_at TIMESTAMPTZ,
  frozen_by UUID REFERENCES doculet_v2.profiles(id),

  -- Free verification quota
  free_verifications_used INTEGER NOT NULL DEFAULT 0,
  free_verifications_max INTEGER NOT NULL DEFAULT 3,
  quota_period_start TIMESTAMPTZ NOT NULL DEFAULT date_trunc('month', NOW()),
  quota_period_end TIMESTAMPTZ NOT NULL DEFAULT (date_trunc('month', NOW()) + INTERVAL '1 month'),

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES doculet_v2.profiles(id),
  updated_by UUID REFERENCES doculet_v2.profiles(id)
);

CREATE INDEX idx_v2_wallets_user ON doculet_v2.wallets(user_id);
CREATE INDEX idx_v2_wallets_status ON doculet_v2.wallets(status);
CREATE INDEX idx_v2_wallets_frozen ON doculet_v2.wallets(frozen_at) WHERE status = 'frozen';

CREATE TRIGGER update_v2_wallets_updated_at
  BEFORE UPDATE ON doculet_v2.wallets
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.wallets IS 'User credit wallets for verification payments';

-- ============================================================================
-- 22. Credit Reservations Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.credit_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID NOT NULL REFERENCES doculet_v2.wallets(id) ON DELETE CASCADE,

  -- Reservation details
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  reason TEXT NOT NULL,
  operation_type TEXT NOT NULL CHECK (operation_type IN (
    'verification', 'subscription', 'transfer', 'withdrawal', 'other'
  )),

  -- Reference
  reference_id TEXT,

  -- Status
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled', 'expired')),
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT,

  -- Expiration
  expires_at TIMESTAMPTZ NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_credit_reservations_wallet ON doculet_v2.credit_reservations(wallet_id);
CREATE INDEX idx_v2_credit_reservations_status ON doculet_v2.credit_reservations(status);
CREATE INDEX idx_v2_credit_reservations_expires ON doculet_v2.credit_reservations(expires_at) WHERE status = 'active';
CREATE INDEX idx_v2_credit_reservations_reference ON doculet_v2.credit_reservations(reference_id) WHERE reference_id IS NOT NULL;

COMMENT ON TABLE doculet_v2.credit_reservations IS 'Temporary credit holds for pending operations';

-- ============================================================================
-- 23. Transactions Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  wallet_id UUID REFERENCES doculet_v2.wallets(id),

  -- Amount
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  currency TEXT NOT NULL DEFAULT 'NGN',

  -- Transaction classification
  transaction_type TEXT NOT NULL CHECK (transaction_type IN (
    'credit', 'debit', 'refund', 'adjustment', 'bonus'
  )),

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'completed', 'failed', 'refunded', 'cancelled'
  )),

  -- References
  reference TEXT NOT NULL UNIQUE,
  provider TEXT NOT NULL DEFAULT 'paystack' CHECK (provider IN ('paystack', 'manual', 'system')),
  provider_reference TEXT,

  -- Description
  description TEXT NOT NULL,

  -- Failure tracking
  failure_reason TEXT,
  failure_code TEXT,

  -- Refund tracking
  refund_reference TEXT,
  refund_reason TEXT,
  refunded_by UUID REFERENCES doculet_v2.profiles(id),

  -- Timestamps
  completed_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  refunded_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,

  -- Additional data
  metadata JSONB DEFAULT '{}',

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES doculet_v2.profiles(id),
  updated_by UUID REFERENCES doculet_v2.profiles(id)
);

CREATE INDEX idx_v2_transactions_user ON doculet_v2.transactions(user_id);
CREATE INDEX idx_v2_transactions_wallet ON doculet_v2.transactions(wallet_id) WHERE wallet_id IS NOT NULL;
CREATE INDEX idx_v2_transactions_status ON doculet_v2.transactions(status);
CREATE INDEX idx_v2_transactions_type ON doculet_v2.transactions(transaction_type);
CREATE INDEX idx_v2_transactions_reference ON doculet_v2.transactions(reference);
CREATE INDEX idx_v2_transactions_provider_ref ON doculet_v2.transactions(provider_reference) WHERE provider_reference IS NOT NULL;
CREATE INDEX idx_v2_transactions_created ON doculet_v2.transactions(created_at DESC);
CREATE INDEX idx_v2_transactions_pending ON doculet_v2.transactions(expires_at) WHERE status = 'pending' AND expires_at IS NOT NULL;

CREATE TRIGGER update_v2_transactions_updated_at
  BEFORE UPDATE ON doculet_v2.transactions
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.transactions IS 'Payment transactions via Paystack and internal';

-- ============================================================================
-- 24. Subscriptions Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  wallet_id UUID REFERENCES doculet_v2.wallets(id),

  -- Plan details
  plan_type TEXT NOT NULL CHECK (plan_type IN ('basic', 'pro', 'enterprise')),
  billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('monthly', 'quarterly', 'yearly')),

  -- Pricing
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo >= 0),
  currency TEXT NOT NULL DEFAULT 'NGN',

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'active', 'paused', 'past_due', 'cancelled', 'expired'
  )),

  -- Period
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,

  -- Auto-renewal
  auto_renew BOOLEAN NOT NULL DEFAULT true,

  -- Cancellation
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT,
  cancellation_effective_date TIMESTAMPTZ,
  cancelled_by UUID REFERENCES doculet_v2.profiles(id),

  -- Pause
  paused_at TIMESTAMPTZ,
  pause_reason TEXT,
  resume_date DATE,

  -- Downgrade
  pending_plan_change TEXT,
  plan_change_effective_date TIMESTAMPTZ,

  -- Payment
  last_payment_at TIMESTAMPTZ,
  last_payment_amount_kobo BIGINT,
  next_payment_at TIMESTAMPTZ,
  payment_retry_count INTEGER NOT NULL DEFAULT 0,

  -- Paystack
  paystack_subscription_code TEXT,
  paystack_email_token TEXT,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_subscriptions_user ON doculet_v2.subscriptions(user_id);
CREATE INDEX idx_v2_subscriptions_wallet ON doculet_v2.subscriptions(wallet_id) WHERE wallet_id IS NOT NULL;
CREATE INDEX idx_v2_subscriptions_status ON doculet_v2.subscriptions(status);
CREATE INDEX idx_v2_subscriptions_plan ON doculet_v2.subscriptions(plan_type);
CREATE INDEX idx_v2_subscriptions_billing ON doculet_v2.subscriptions(billing_cycle);
CREATE INDEX idx_v2_subscriptions_next_payment ON doculet_v2.subscriptions(next_payment_at) WHERE status = 'active' AND auto_renew = true;
CREATE INDEX idx_v2_subscriptions_expiring ON doculet_v2.subscriptions(current_period_end) WHERE status = 'active';
CREATE UNIQUE INDEX idx_v2_subscriptions_active_user ON doculet_v2.subscriptions(user_id) WHERE status IN ('active', 'pending', 'paused', 'past_due');

CREATE TRIGGER update_v2_subscriptions_updated_at
  BEFORE UPDATE ON doculet_v2.subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.subscriptions IS 'User subscription plans with recurring billing';

-- ============================================================================
-- 25. Notifications Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,

  -- Notification type
  notification_type TEXT NOT NULL CHECK (notification_type IN (
    'email', 'sms', 'in_app', 'push'
  )),

  -- Template and category
  template_id TEXT,
  category TEXT NOT NULL CHECK (category IN (
    'verification', 'document', 'payment', 'sponsorship',
    'application', 'security', 'marketing', 'system'
  )),

  -- Content
  subject TEXT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  html_body TEXT,

  -- Recipient
  recipient_email TEXT,
  recipient_phone TEXT,

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'queued', 'sending', 'sent', 'delivered', 'failed', 'bounced'
  )),

  -- Delivery tracking
  sent_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  failure_reason TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  next_retry_at TIMESTAMPTZ,

  -- Read tracking
  read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,

  -- Provider info
  provider TEXT,
  provider_message_id TEXT,

  -- Action link
  action_url TEXT,
  action_label TEXT,

  -- Metadata
  metadata JSONB DEFAULT '{}',

  -- Priority
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_notifications_user ON doculet_v2.notifications(user_id);
CREATE INDEX idx_v2_notifications_type ON doculet_v2.notifications(notification_type);
CREATE INDEX idx_v2_notifications_status ON doculet_v2.notifications(status);
CREATE INDEX idx_v2_notifications_category ON doculet_v2.notifications(category);
CREATE INDEX idx_v2_notifications_unread ON doculet_v2.notifications(user_id, read) WHERE read = false AND notification_type = 'in_app';
CREATE INDEX idx_v2_notifications_created ON doculet_v2.notifications(created_at DESC);
CREATE INDEX idx_v2_notifications_retry ON doculet_v2.notifications(next_retry_at) WHERE status = 'failed' AND retry_count < 3;

CREATE TRIGGER update_v2_notifications_updated_at
  BEFORE UPDATE ON doculet_v2.notifications
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.notifications IS 'Multi-channel notifications with delivery tracking';

-- ============================================================================
-- 26. Audit Logs Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Actor
  actor_id UUID REFERENCES doculet_v2.profiles(id) ON DELETE SET NULL,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('user', 'system', 'admin', 'api', 'webhook')),
  actor_email TEXT,
  actor_ip INET,
  actor_user_agent TEXT,

  -- Action
  action TEXT NOT NULL CHECK (action IN (
    'create', 'read', 'update', 'delete', 'login', 'logout',
    'export', 'import', 'verify', 'reject', 'approve',
    'suspend', 'reactivate', 'share', 'revoke'
  )),

  -- Target resource
  resource_type TEXT NOT NULL,
  resource_id UUID,
  resource_name TEXT,

  -- Change details
  previous_state JSONB,
  new_state JSONB,
  changed_fields TEXT[],

  -- Context
  description TEXT,
  reason TEXT,
  metadata JSONB DEFAULT '{}',

  -- Request context
  request_id TEXT,
  session_id TEXT,

  -- Severity
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),

  -- Immutable timestamp
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_audit_logs_actor ON doculet_v2.audit_logs(actor_id);
CREATE INDEX idx_v2_audit_logs_action ON doculet_v2.audit_logs(action);
CREATE INDEX idx_v2_audit_logs_resource ON doculet_v2.audit_logs(resource_type, resource_id);
CREATE INDEX idx_v2_audit_logs_created ON doculet_v2.audit_logs(created_at DESC);
CREATE INDEX idx_v2_audit_logs_severity ON doculet_v2.audit_logs(severity) WHERE severity IN ('warning', 'critical');

-- Prevent modifications to audit logs
CREATE OR REPLACE FUNCTION doculet_v2.prevent_audit_log_modification()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit logs are immutable and cannot be modified or deleted';
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_v2_audit_log_update
  BEFORE UPDATE ON doculet_v2.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.prevent_audit_log_modification();

CREATE TRIGGER prevent_v2_audit_log_delete
  BEFORE DELETE ON doculet_v2.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.prevent_audit_log_modification();

COMMENT ON TABLE doculet_v2.audit_logs IS 'Immutable audit trail of all system actions';
