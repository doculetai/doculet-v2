-- Migration: Create combined_verifications table
-- This migration creates the table for tracking combined financial verification
-- that aggregates student and sponsor documents with Mono bank balances
-- Depends on: 20260105000002_create_core_tables.sql, 20260106000001_create_ipeds_tables.sql

-- ============================================================================
-- Combined Verifications Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.combined_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  
  -- Verification mode
  verification_mode TEXT NOT NULL CHECK (verification_mode IN ('requirement_based', 'quality_based')),
  
  -- University context (optional)
  university_ipeds_id TEXT REFERENCES doculet_v2.ipeds_institutions(unitid),
  university_name TEXT,
  ipeds_required_coa_cents BIGINT,
  
  -- Aggregated amounts (from multiple sources)
  student_documents_cents BIGINT NOT NULL DEFAULT 0,
  student_mono_balance_cents BIGINT NOT NULL DEFAULT 0, -- From linked bank accounts
  student_mono_included BOOLEAN DEFAULT true, -- Toggle for Mono inclusion
  sponsor_documents_cents BIGINT NOT NULL DEFAULT 0,
  sponsor_mono_balance_cents BIGINT NOT NULL DEFAULT 0, -- Sponsors can also link Mono
  total_verified_cents BIGINT NOT NULL,
  
  -- Verification tiers
  student_tier TEXT CHECK (student_tier IN ('document', 'bank_confirmed', 'mixed')),
  sponsor_tiers JSONB DEFAULT '[]'::jsonb, -- Array of { sponsorId, tier }
  
  -- IPEDS comparison (if applicable)
  ipeds_comparison JSONB, -- { required: number, sufficiency: 'sufficient'|'insufficient', gap: number, coverage: number }
  
  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'partial', 'complete', 'certificate_generated'
  )),
  
  -- Certificate
  certificate_id TEXT,
  certificate_url TEXT,
  certificate_generated_at TIMESTAMPTZ,
  
  -- Metadata
  parties_included JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of { type: 'student'|'sponsor', id: string, name: string }
  documents_included JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of document IDs
  mono_accounts_included JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of bank account IDs
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_v2_combined_verifications_student_id ON doculet_v2.combined_verifications(student_id);
CREATE INDEX idx_v2_combined_verifications_university_ipeds_id ON doculet_v2.combined_verifications(university_ipeds_id) WHERE university_ipeds_id IS NOT NULL;
CREATE INDEX idx_v2_combined_verifications_status ON doculet_v2.combined_verifications(status);
CREATE INDEX idx_v2_combined_verifications_created_at ON doculet_v2.combined_verifications(created_at DESC);
CREATE INDEX idx_v2_combined_verifications_certificate_id ON doculet_v2.combined_verifications(certificate_id) WHERE certificate_id IS NOT NULL;

-- Update trigger
CREATE TRIGGER update_v2_combined_verifications_updated_at
  BEFORE UPDATE ON doculet_v2.combined_verifications
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.combined_verifications IS 'Combined financial verification aggregating student and sponsor documents with Mono bank balances, optionally compared against IPEDS requirements';

