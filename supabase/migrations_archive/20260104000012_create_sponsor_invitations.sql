-- Sponsor invitations table
-- Invitations sent to sponsors

CREATE TABLE IF NOT EXISTS sponsor_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Sender and recipient
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  sponsor_email TEXT NOT NULL,
  sponsor_name TEXT,

  -- Invitation token
  token TEXT NOT NULL UNIQUE,
  token_hash TEXT NOT NULL, -- For secure lookup

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending',
    'sent',
    'viewed',
    'accepted',
    'declined',
    'expired',
    'revoked'
  )),

  -- Relationship context
  proposed_relationship TEXT CHECK (proposed_relationship IN (
    'parent', 'guardian', 'relative', 'employer', 'scholarship', 'government', 'other'
  )),
  personal_message TEXT,

  -- Response tracking
  responded_at TIMESTAMPTZ,
  decline_reason TEXT,
  resultant_sponsorship_id UUID REFERENCES sponsorships(id),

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

-- Indexes
CREATE INDEX idx_sponsor_invitations_student ON sponsor_invitations(student_id);
CREATE INDEX idx_sponsor_invitations_email ON sponsor_invitations(sponsor_email);
CREATE INDEX idx_sponsor_invitations_token ON sponsor_invitations(token);
CREATE INDEX idx_sponsor_invitations_token_hash ON sponsor_invitations(token_hash);
CREATE INDEX idx_sponsor_invitations_status ON sponsor_invitations(status);
CREATE INDEX idx_sponsor_invitations_expires ON sponsor_invitations(expires_at) WHERE status IN ('pending', 'sent', 'viewed');

CREATE TRIGGER update_sponsor_invitations_updated_at
  BEFORE UPDATE ON sponsor_invitations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE sponsor_invitations IS 'Invitations from students to potential sponsors';
