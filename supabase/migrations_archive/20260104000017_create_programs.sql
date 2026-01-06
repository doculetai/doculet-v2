-- Programs table (University context)
-- University programs available for applications

CREATE TABLE IF NOT EXISTS programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  -- Program details
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  description TEXT,
  department TEXT,
  faculty TEXT,

  -- Degree info
  degree_type TEXT NOT NULL CHECK (degree_type IN (
    'certificate',
    'diploma',
    'bachelor',
    'master',
    'doctorate',
    'professional'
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

  -- Fees (in kobo)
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

-- Indexes
CREATE INDEX idx_programs_university ON programs(university_id);
CREATE INDEX idx_programs_status ON programs(status);
CREATE INDEX idx_programs_degree ON programs(degree_type);
CREATE UNIQUE INDEX idx_programs_code ON programs(university_id, code);
CREATE INDEX idx_programs_intake ON programs(intake_start, intake_end) WHERE status = 'published';

CREATE TRIGGER update_programs_updated_at
  BEFORE UPDATE ON programs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE programs IS 'University programs with requirements and fees';
