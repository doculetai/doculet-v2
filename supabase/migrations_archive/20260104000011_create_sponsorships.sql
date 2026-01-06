-- Sponsorships table (Sponsorship context)
-- Student-Sponsor relationships

CREATE TABLE IF NOT EXISTS sponsorships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Participants
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  sponsor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending',
    'active',
    'suspended',
    'terminated',
    'completed'
  )),

  -- Relationship details
  relationship TEXT NOT NULL CHECK (relationship IN (
    'parent',
    'guardian',
    'relative',
    'employer',
    'scholarship',
    'government',
    'other'
  )),
  relationship_description TEXT,

  -- Financial commitment
  committed_amount_kobo BIGINT,
  currency TEXT DEFAULT 'NGN',
  funding_purpose TEXT, -- 'tuition', 'living_expenses', 'full_support', etc.

  -- Dates
  start_date DATE,
  end_date DATE,

  -- Termination
  terminated_at TIMESTAMPTZ,
  termination_reason TEXT,
  terminated_by UUID REFERENCES profiles(id),

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id),
  updated_by UUID REFERENCES profiles(id)
);

-- Indexes
CREATE INDEX idx_sponsorships_student ON sponsorships(student_id);
CREATE INDEX idx_sponsorships_sponsor ON sponsorships(sponsor_id);
CREATE INDEX idx_sponsorships_status ON sponsorships(status);
CREATE UNIQUE INDEX idx_sponsorships_active ON sponsorships(student_id, sponsor_id) WHERE status IN ('pending', 'active');

CREATE TRIGGER update_sponsorships_updated_at
  BEFORE UPDATE ON sponsorships
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE sponsorships IS 'Student-Sponsor relationships with financial commitments';
