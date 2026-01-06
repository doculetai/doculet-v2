-- Migration: Create disbursement tables in doculet_v2 schema
-- Tables: disbursements, fund_allocations
-- Depends on: 20260105000002_create_core_tables.sql

-- ============================================================================
-- 1. Disbursements Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.disbursements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Participants
  sponsor_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  sponsorship_id UUID REFERENCES doculet_v2.sponsorships(id) ON DELETE SET NULL,

  -- Amount
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  currency TEXT NOT NULL DEFAULT 'NGN',

  -- Purpose
  purpose TEXT NOT NULL CHECK (purpose IN (
    'tuition', 'accommodation', 'living_expenses', 'books', 'travel', 'other'
  )),
  purpose_description TEXT,

  -- Recipient type
  recipient_type TEXT NOT NULL CHECK (recipient_type IN ('student', 'university', 'vendor')),

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'approved', 'processing', 'completed', 'failed', 'cancelled', 'refunded'
  )),

  -- Approval
  requires_approval BOOLEAN NOT NULL DEFAULT true,
  approved_at TIMESTAMPTZ,
  approved_by UUID REFERENCES doculet_v2.profiles(id),
  rejection_reason TEXT,

  -- Payment details
  payment_method TEXT CHECK (payment_method IN ('bank_transfer', 'wallet', 'paystack')),
  payment_reference TEXT,
  transaction_id UUID REFERENCES doculet_v2.transactions(id),

  -- Bank details (for bank transfer)
  bank_account_id UUID REFERENCES doculet_v2.bank_accounts(id),
  bank_name TEXT,
  account_number_last4 TEXT,

  -- Timestamps
  scheduled_for TIMESTAMPTZ,
  processed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  failure_reason TEXT,

  -- Supporting documents
  supporting_documents UUID[],
  notes TEXT,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES doculet_v2.profiles(id),
  updated_by UUID REFERENCES doculet_v2.profiles(id)
);

CREATE INDEX idx_v2_disbursements_sponsor ON doculet_v2.disbursements(sponsor_id);
CREATE INDEX idx_v2_disbursements_recipient ON doculet_v2.disbursements(recipient_id);
CREATE INDEX idx_v2_disbursements_sponsorship ON doculet_v2.disbursements(sponsorship_id) WHERE sponsorship_id IS NOT NULL;
CREATE INDEX idx_v2_disbursements_status ON doculet_v2.disbursements(status);
CREATE INDEX idx_v2_disbursements_pending ON doculet_v2.disbursements(sponsor_id, status) WHERE status = 'pending';
CREATE INDEX idx_v2_disbursements_scheduled ON doculet_v2.disbursements(scheduled_for) WHERE status = 'approved' AND scheduled_for IS NOT NULL;
CREATE INDEX idx_v2_disbursements_created ON doculet_v2.disbursements(created_at DESC);

CREATE TRIGGER update_v2_disbursements_updated_at
  BEFORE UPDATE ON doculet_v2.disbursements
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.disbursements IS 'Fund disbursements from sponsors to students/universities';

-- ============================================================================
-- 2. Fund Allocations Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.fund_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Sponsor
  sponsor_id UUID NOT NULL REFERENCES doculet_v2.profiles(id) ON DELETE CASCADE,
  sponsorship_id UUID REFERENCES doculet_v2.sponsorships(id) ON DELETE SET NULL,

  -- Allocation details
  name TEXT NOT NULL,
  description TEXT,

  -- Budget
  total_amount_kobo BIGINT NOT NULL CHECK (total_amount_kobo > 0),
  disbursed_amount_kobo BIGINT NOT NULL DEFAULT 0 CHECK (disbursed_amount_kobo >= 0),
  remaining_amount_kobo BIGINT GENERATED ALWAYS AS (total_amount_kobo - disbursed_amount_kobo) STORED,
  currency TEXT NOT NULL DEFAULT 'NGN',

  -- Purpose
  purpose TEXT NOT NULL CHECK (purpose IN (
    'tuition', 'accommodation', 'living_expenses', 'books', 'travel', 'general', 'other'
  )),

  -- Period
  period_start DATE,
  period_end DATE,
  academic_year TEXT,
  semester TEXT,

  -- Status
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'depleted', 'cancelled', 'expired')),

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_v2_fund_allocations_sponsor ON doculet_v2.fund_allocations(sponsor_id);
CREATE INDEX idx_v2_fund_allocations_sponsorship ON doculet_v2.fund_allocations(sponsorship_id) WHERE sponsorship_id IS NOT NULL;
CREATE INDEX idx_v2_fund_allocations_status ON doculet_v2.fund_allocations(status);
CREATE INDEX idx_v2_fund_allocations_active ON doculet_v2.fund_allocations(sponsor_id, status) WHERE status = 'active';
CREATE INDEX idx_v2_fund_allocations_period ON doculet_v2.fund_allocations(period_start, period_end);

CREATE TRIGGER update_v2_fund_allocations_updated_at
  BEFORE UPDATE ON doculet_v2.fund_allocations
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

COMMENT ON TABLE doculet_v2.fund_allocations IS 'Sponsor fund allocations for specific purposes';
