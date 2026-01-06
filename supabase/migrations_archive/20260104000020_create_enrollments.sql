-- Enrollments table
-- Confirmed student enrollments

CREATE TABLE IF NOT EXISTS enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Link to application
  application_id UUID NOT NULL REFERENCES applications(id),
  student_id UUID NOT NULL REFERENCES profiles(id),
  program_id UUID NOT NULL REFERENCES programs(id),
  university_id UUID NOT NULL REFERENCES profiles(id),

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending',
    'confirmed',
    'deferred',
    'active',
    'on_hold',
    'graduated',
    'withdrawn',
    'expelled',
    'transferred'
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

-- Indexes
CREATE INDEX idx_enrollments_student ON enrollments(student_id);
CREATE INDEX idx_enrollments_program ON enrollments(program_id);
CREATE INDEX idx_enrollments_university ON enrollments(university_id);
CREATE INDEX idx_enrollments_application ON enrollments(application_id);
CREATE INDEX idx_enrollments_status ON enrollments(status);
CREATE INDEX idx_enrollments_academic_year ON enrollments(academic_year, semester);

CREATE TRIGGER update_enrollments_updated_at
  BEFORE UPDATE ON enrollments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE enrollments IS 'Confirmed student enrollments in programs';
