-- Bank statements table
-- Fetched bank statements from Mono

CREATE TABLE IF NOT EXISTS bank_statements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_account_id UUID NOT NULL REFERENCES bank_accounts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  -- Statement period
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  period_label TEXT, -- 'January 2026', 'Q1 2026', etc.

  -- Summary
  opening_balance_kobo BIGINT NOT NULL,
  closing_balance_kobo BIGINT NOT NULL,
  total_credits_kobo BIGINT NOT NULL DEFAULT 0,
  total_debits_kobo BIGINT NOT NULL DEFAULT 0,
  transaction_count INTEGER NOT NULL DEFAULT 0,
  average_balance_kobo BIGINT,

  -- Analysis results
  analysis_status TEXT DEFAULT 'pending' CHECK (analysis_status IN ('pending', 'analyzing', 'complete', 'failed')),
  analysis_result JSONB DEFAULT '{}',
  red_flags JSONB DEFAULT '[]',
  health_score INTEGER CHECK (health_score >= 0 AND health_score <= 100),

  -- Source
  source TEXT NOT NULL DEFAULT 'mono' CHECK (source IN ('mono', 'upload', 'manual')),
  mono_statement_id TEXT,
  document_id UUID REFERENCES documents(id), -- If from uploaded document

  -- Fetched data
  raw_data JSONB,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_bank_statements_account ON bank_statements(bank_account_id);
CREATE INDEX idx_bank_statements_user ON bank_statements(user_id);
CREATE INDEX idx_bank_statements_period ON bank_statements(period_start, period_end);
CREATE UNIQUE INDEX idx_bank_statements_unique_period ON bank_statements(bank_account_id, period_start, period_end);

COMMENT ON TABLE bank_statements IS 'Bank statement records with financial analysis';
