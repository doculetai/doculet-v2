-- Statement transactions table
-- Individual transactions from bank statements

CREATE TABLE IF NOT EXISTS statement_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  statement_id UUID NOT NULL REFERENCES bank_statements(id) ON DELETE CASCADE,
  bank_account_id UUID NOT NULL REFERENCES bank_accounts(id) ON DELETE CASCADE,

  -- Transaction details
  transaction_date DATE NOT NULL,
  value_date DATE,
  narration TEXT NOT NULL,
  reference TEXT,

  -- Amount
  amount_kobo BIGINT NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('credit', 'debit')),
  currency TEXT NOT NULL DEFAULT 'NGN',

  -- Balance
  balance_after_kobo BIGINT,

  -- Categorization
  category TEXT,
  subcategory TEXT,
  counterparty TEXT,
  is_recurring BOOLEAN DEFAULT false,

  -- Analysis flags
  is_suspicious BOOLEAN DEFAULT false,
  suspicion_reason TEXT,
  is_salary BOOLEAN DEFAULT false,

  -- Source reference
  mono_transaction_id TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_statement_transactions_statement ON statement_transactions(statement_id);
CREATE INDEX idx_statement_transactions_account ON statement_transactions(bank_account_id);
CREATE INDEX idx_statement_transactions_date ON statement_transactions(transaction_date);
CREATE INDEX idx_statement_transactions_type ON statement_transactions(transaction_type);
CREATE INDEX idx_statement_transactions_suspicious ON statement_transactions(is_suspicious) WHERE is_suspicious = true;

COMMENT ON TABLE statement_transactions IS 'Individual bank transactions for analysis';
