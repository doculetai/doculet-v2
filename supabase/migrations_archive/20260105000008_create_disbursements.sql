-- Migration: Create disbursements and fund allocations tables
test
CREATE TABLE IF NOT EXISTS disbursements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sponsor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  sponsorship_id UUID REFERENCES sponsorships(id),
  enrollment_id UUID REFERENCES enrollments(id),
  application_id UUID REFERENCES applications(id),
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  currency TEXT NOT NULL DEFAULT 'NGN',
  disbursement_type TEXT NOT NULL,
  description TEXT,
  schedule_type TEXT NOT NULL DEFAULT 'one_time',
  recurring_frequency TEXT,
  recurring_start_date DATE,
  recurring_end_date DATE,
  next_disbursement_date DATE,
  status TEXT NOT NULL DEFAULT 'pending',
  processed_at TIMESTAMPTZ,
  processed_by UUID REFERENCES profiles(id),
  transaction_id UUID REFERENCES transactions(id),
  external_reference TEXT,
  payment_method TEXT,
  failure_reason TEXT,
  failure_code TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  last_retry_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancelled_by UUID REFERENCES profiles(id),
  cancellation_reason TEXT,
  metadata JSONB DEFAULT '{}',
  notes TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id),
  updated_by UUID REFERENCES profiles(id)
);

CREATE TABLE IF NOT EXISTS fund_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sponsor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  program_id UUID REFERENCES programs(id),
  university_id UUID REFERENCES profiles(id),
  allocation_name TEXT NOT NULL,
  total_amount_kobo BIGINT NOT NULL CHECK (total_amount_kobo > 0),
  disbursed_amount_kobo BIGINT NOT NULL DEFAULT 0,
  remaining_amount_kobo BIGINT GENERATED ALWAYS AS (total_amount_kobo - disbursed_amount_kobo) STORED,
  currency TEXT NOT NULL DEFAULT 'NGN',
  max_recipients INTEGER,
  max_per_recipient_kobo BIGINT,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  description TEXT,
  criteria JSONB DEFAULT '{}',
  metadata JSONB DEFAULT '{}',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id),
  updated_by UUID REFERENCES profiles(id)
);

CREATE INDEX idx_disbursements_sponsor ON disbursements(sponsor_id);
CREATE INDEX idx_disbursements_recipient ON disbursements(recipient_id);
CREATE INDEX idx_disbursements_status ON disbursements(status);
CREATE INDEX idx_fund_allocations_sponsor ON fund_allocations(sponsor_id);

CREATE TRIGGER update_disbursements_updated_at BEFORE UPDATE ON disbursements FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_fund_allocations_updated_at BEFORE UPDATE ON fund_allocations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE disbursements ENABLE ROW LEVEL SECURITY;
ALTER TABLE fund_allocations ENABLE ROW LEVEL SECURITY;

CREATE POLICY sponsors_view_disbursements ON disbursements FOR SELECT TO authenticated USING (sponsor_id = auth.uid());
CREATE POLICY recipients_view_disbursements ON disbursements FOR SELECT TO authenticated USING (recipient_id = auth.uid());
CREATE POLICY sponsors_create_disbursements ON disbursements FOR INSERT TO authenticated WITH CHECK (sponsor_id = auth.uid());
CREATE POLICY admins_manage_disbursements ON disbursements FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY sponsors_view_allocations ON fund_allocations FOR SELECT TO authenticated USING (sponsor_id = auth.uid());
CREATE POLICY admins_manage_allocations ON fund_allocations FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
