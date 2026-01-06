-- Migration: Create dead letter queue table for failed events
-- This stores events that failed processing after all retries
-- Depends on: 20260107000001_create_outbox_table.sql

-- ============================================================================
-- Dead Letter Queue Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.event_dead_letter_queue (
  -- Primary key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Original outbox reference
  outbox_id UUID NOT NULL REFERENCES doculet_v2.event_outbox(id) ON DELETE CASCADE,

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

  -- Failure information
  failure_reason TEXT NOT NULL,
  failure_details JSONB,
  attempts INTEGER NOT NULL,
  last_error TEXT NOT NULL,
  last_attempted_at TIMESTAMPTZ NOT NULL,

  -- Resolution status
  resolved BOOLEAN NOT NULL DEFAULT false,
  resolved_at TIMESTAMPTZ,
  resolved_by UUID,
  resolution_notes TEXT,

  -- Timestamps
  occurred_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Indexes
-- ============================================================================

-- Primary query: Get unresolved failed events
CREATE INDEX idx_v2_event_dlq_unresolved
  ON doculet_v2.event_dead_letter_queue(resolved, created_at DESC)
  WHERE resolved = false;

-- Query by event type
CREATE INDEX idx_v2_event_dlq_type
  ON doculet_v2.event_dead_letter_queue(event_type, resolved);

-- Query by aggregate
CREATE INDEX idx_v2_event_dlq_aggregate
  ON doculet_v2.event_dead_letter_queue(aggregate_id, aggregate_type);

-- ============================================================================
-- Triggers
-- ============================================================================

-- Update updated_at timestamp
CREATE TRIGGER update_v2_event_dlq_updated_at
  BEFORE UPDATE ON doculet_v2.event_dead_letter_queue
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE doculet_v2.event_dead_letter_queue IS 'Dead letter queue for events that failed processing after all retries';
COMMENT ON COLUMN doculet_v2.event_dead_letter_queue.resolved IS 'Whether the failure has been manually resolved';
COMMENT ON COLUMN doculet_v2.event_dead_letter_queue.failure_reason IS 'Reason for failure (e.g., handler_error, timeout, validation_error)';

