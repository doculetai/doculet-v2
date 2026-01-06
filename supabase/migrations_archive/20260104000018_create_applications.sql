-- Applications table (University context)
-- Student applications to university programs

CREATE TABLE IF NOT EXISTS applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Participants
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  program_id UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  university_id UUID NOT NULL REFERENCES profiles(id),

  -- Status
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
    'draft',
    'submitted',
    'under_review',
    'documents_requested',
    'interview_scheduled',
    'approved',
    'rejected',
    'waitlisted',
    'accepted',
    'enrolled',
    'withdrawn',
    'expired'
  )),

  -- Application reference
  application_number TEXT UNIQUE,

  -- Submitted documents
  submitted_documents UUID[], -- array of document_ids

  -- Financial proof
  proof_of_funds_status TEXT DEFAULT 'pending' CHECK (proof_of_funds_status IN (
    'pending', 'submitted', 'verified', 'insufficient', 'rejected'
  )),
  verified_funds_kobo BIGINT,
  funds_verification_id UUID REFERENCES verifications(id),

  -- Sponsor attestation
  sponsor_attestation_id UUID REFERENCES attestations(id),
  sponsor_attestation_status TEXT CHECK (sponsor_attestation_status IN ('pending', 'received', 'verified')),

  -- Decision
  decision_date TIMESTAMPTZ,
  decision_by UUID REFERENCES profiles(id),
  decision_notes TEXT,
  rejection_reasons TEXT[],

  -- Offer
  offer_letter_document_id UUID REFERENCES documents(id),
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

-- Indexes
CREATE INDEX idx_applications_student ON applications(student_id);
CREATE INDEX idx_applications_program ON applications(program_id);
CREATE INDEX idx_applications_university ON applications(university_id);
CREATE INDEX idx_applications_status ON applications(status);
CREATE INDEX idx_applications_number ON applications(application_number) WHERE application_number IS NOT NULL;
CREATE UNIQUE INDEX idx_applications_unique ON applications(student_id, program_id) WHERE status NOT IN ('withdrawn', 'expired');

CREATE TRIGGER update_applications_updated_at
  BEFORE UPDATE ON applications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE applications IS 'Student applications to university programs';
