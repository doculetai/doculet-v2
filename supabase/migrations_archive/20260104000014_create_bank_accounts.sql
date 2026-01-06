-- Bank accounts table (Banking context)
-- Linked bank accounts via Mono

CREATE TABLE IF NOT EXISTS bank_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  -- Bank details
  bank_name TEXT NOT NULL,
  bank_code TEXT,
  account_name TEXT NOT NULL,
  account_number_last4 TEXT NOT NULL, -- Only store last 4 digits
  account_number_hash TEXT NOT NULL, -- Full hash for verification
  account_type TEXT CHECK (account_type IN ('savings', 'current', 'other')),
  currency TEXT NOT NULL DEFAULT 'NGN',

  -- Mono integration
  mono_account_id TEXT UNIQUE,
  mono_code TEXT, -- OAuth code (temporary)
  access_token_encrypted TEXT, -- Encrypted access token

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending',
    'linked',
    'active',
    'stale',
    'disconnected',
    'error'
  )),

  -- Balance (cached)
  cached_balance_kobo BIGINT,
  balance_updated_at TIMESTAMPTZ,

  -- Sync tracking
  last_sync_at TIMESTAMPTZ,
  next_sync_at TIMESTAMPTZ,
  sync_error TEXT,
  consecutive_failures INTEGER NOT NULL DEFAULT 0,

  -- Verification
  ownership_verified BOOLEAN NOT NULL DEFAULT false,
  ownership_verified_at TIMESTAMPTZ,
  ownership_match_score INTEGER,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_bank_accounts_user ON bank_accounts(user_id);
CREATE INDEX idx_bank_accounts_mono ON bank_accounts(mono_account_id) WHERE mono_account_id IS NOT NULL;
CREATE INDEX idx_bank_accounts_status ON bank_accounts(status);
-- Index for finding accounts due for sync (comparison done at query time)
CREATE INDEX idx_bank_accounts_sync_due ON bank_accounts(next_sync_at) WHERE status = 'active';

CREATE TRIGGER update_bank_accounts_updated_at
  BEFORE UPDATE ON bank_accounts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE bank_accounts IS 'Linked bank accounts via Mono for statement verification';
