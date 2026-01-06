-- Application notes table
-- Internal notes on applications

CREATE TABLE IF NOT EXISTS application_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,

  -- Note content
  content TEXT NOT NULL,
  note_type TEXT NOT NULL DEFAULT 'general' CHECK (note_type IN (
    'general',
    'review',
    'documents',
    'interview',
    'decision',
    'follow_up'
  )),

  -- Author
  author_id UUID NOT NULL REFERENCES profiles(id),
  author_name TEXT,

  -- Visibility
  is_internal BOOLEAN NOT NULL DEFAULT true, -- false = visible to student

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_application_notes_application ON application_notes(application_id);
CREATE INDEX idx_application_notes_author ON application_notes(author_id);
CREATE INDEX idx_application_notes_type ON application_notes(note_type);

CREATE TRIGGER update_application_notes_updated_at
  BEFORE UPDATE ON application_notes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE application_notes IS 'Internal notes and comments on applications';
