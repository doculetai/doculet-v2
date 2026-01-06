-- Documents table (Document aggregate)
-- Core document storage with verification status tracking

CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  -- Document classification
  document_type TEXT NOT NULL CHECK (document_type IN (
    'bank_statement',
    'proof_of_funds',
    'acceptance_letter',
    'transcript',
    'passport',
    'national_id',
    'birth_certificate',
    'sponsorship_letter',
    'affidavit_of_support',
    'tax_return',
    'employment_letter',
    'bank_reference_letter',
    'tuition_invoice',
    'scholarship_letter',
    'proof_of_accommodation',
    'other'
  )),

  -- Status tracking
  status TEXT NOT NULL DEFAULT 'uploaded' CHECK (status IN (
    'uploaded',
    'processing',
    'analyzed',
    'verified',
    'rejected',
    'expired',
    'archived'
  )),

  -- Metadata
  name TEXT,
  description TEXT,
  current_version_id UUID, -- References document_versions

  -- Verification linkage
  verification_id UUID,
  certificate_id TEXT,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id),
  updated_by UUID REFERENCES profiles(id)
);

-- Indexes
CREATE INDEX idx_documents_user_id ON documents(user_id);
CREATE INDEX idx_documents_type ON documents(document_type);
CREATE INDEX idx_documents_status ON documents(status);
CREATE INDEX idx_documents_created_at ON documents(created_at DESC);
CREATE INDEX idx_documents_verification_id ON documents(verification_id) WHERE verification_id IS NOT NULL;

CREATE TRIGGER update_documents_updated_at
  BEFORE UPDATE ON documents
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE documents IS 'Document aggregate for financial proof verification';
