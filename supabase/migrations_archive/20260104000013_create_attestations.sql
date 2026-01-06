-- Attestations table
-- Sponsor attestations for documents/applications

CREATE TABLE IF NOT EXISTS attestations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Participants
  sponsorship_id UUID NOT NULL REFERENCES sponsorships(id) ON DELETE CASCADE,
  sponsor_id UUID NOT NULL REFERENCES profiles(id),
  student_id UUID NOT NULL REFERENCES profiles(id),

  -- Type and target
  attestation_type TEXT NOT NULL CHECK (attestation_type IN (
    'financial_support',
    'relationship',
    'document_verification',
    'application_endorsement',
    'identity_confirmation'
  )),
  target_type TEXT, -- 'document', 'application', 'general'
  target_id UUID, -- document_id or application_id

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending',
    'submitted',
    'verified',
    'rejected',
    'expired',
    'revoked'
  )),

  -- Attestation content
  statement TEXT NOT NULL,
  amount_attested_kobo BIGINT,
  supporting_documents UUID[], -- array of document_ids

  -- Verification
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES profiles(id),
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

-- Indexes
CREATE INDEX idx_attestations_sponsorship ON attestations(sponsorship_id);
CREATE INDEX idx_attestations_sponsor ON attestations(sponsor_id);
CREATE INDEX idx_attestations_student ON attestations(student_id);
CREATE INDEX idx_attestations_status ON attestations(status);
CREATE INDEX idx_attestations_target ON attestations(target_type, target_id) WHERE target_id IS NOT NULL;

CREATE TRIGGER update_attestations_updated_at
  BEFORE UPDATE ON attestations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE attestations IS 'Sponsor attestations for student documents and applications';
