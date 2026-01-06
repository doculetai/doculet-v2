-- Migration: Create outbox table for transactional event publishing
-- This implements the Outbox Pattern to guarantee event delivery
-- Depends on: 20260105000001_create_doculet_v2_schema.sql

-- ============================================================================
-- Outbox Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.event_outbox (
  -- Primary key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Event identification
  event_id UUID NOT NULL UNIQUE,
  event_type TEXT NOT NULL,

  -- Aggregate information
  aggregate_id UUID NOT NULL,
  aggregate_type TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,

  -- Event payload
  payload JSONB NOT NULL DEFAULT '{}',

  -- Correlation and causation
  correlation_id UUID,
  causation_id UUID,

  -- Processing status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'processed', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  next_retry_at TIMESTAMPTZ,
  last_error TEXT,
  processed_at TIMESTAMPTZ,

  -- Timestamps
  occurred_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Indexes
-- ============================================================================

-- Primary query: Get pending events for processing
CREATE INDEX idx_v2_event_outbox_pending
  ON doculet_v2.event_outbox(status, created_at ASC)
  WHERE status = 'pending';

-- Query by aggregate (for debugging)
CREATE INDEX idx_v2_event_outbox_aggregate
  ON doculet_v2.event_outbox(aggregate_id, aggregate_type);

-- Query by event type
CREATE INDEX idx_v2_event_outbox_type
  ON doculet_v2.event_outbox(event_type, status);

-- Retry scheduling
CREATE INDEX idx_v2_event_outbox_retry
  ON doculet_v2.event_outbox(next_retry_at, status)
  WHERE status IN ('pending', 'failed') AND next_retry_at IS NOT NULL;

-- ============================================================================
-- Triggers
-- ============================================================================

-- Update updated_at timestamp
CREATE TRIGGER update_v2_event_outbox_updated_at
  BEFORE UPDATE ON doculet_v2.event_outbox
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE doculet_v2.event_outbox IS 'Transactional outbox for domain events - ensures events are published even if application crashes';
COMMENT ON COLUMN doculet_v2.event_outbox.status IS 'Processing status: pending, processing, processed, failed';
COMMENT ON COLUMN doculet_v2.event_outbox.attempts IS 'Number of processing attempts';
COMMENT ON COLUMN doculet_v2.event_outbox.max_attempts IS 'Maximum number of retry attempts before moving to DLQ';
COMMENT ON COLUMN doculet_v2.event_outbox.next_retry_at IS 'When to retry processing (for exponential backoff)';

