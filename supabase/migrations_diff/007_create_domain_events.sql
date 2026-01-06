-- Migration: Create domain_events table for event store
-- This table persists all domain events for audit trail and event sourcing

-- ============================================================================
-- Domain Events Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.domain_events (
  -- Primary key (auto-generated)
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Event identification
  event_id UUID NOT NULL UNIQUE,
  event_type TEXT NOT NULL,

  -- Aggregate information
  aggregate_id UUID NOT NULL,
  aggregate_type TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,

  -- Event correlation (for tracing event chains)
  correlation_id UUID,
  causation_id UUID,

  -- Event payload (domain-specific data)
  payload JSONB NOT NULL DEFAULT '{}',

  -- Timestamps
  occurred_at TIMESTAMPTZ NOT NULL,
  stored_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Indexes for Common Query Patterns
-- ============================================================================

-- Primary query: Get events for an aggregate (event sourcing/replay)
CREATE INDEX IF NOT EXISTS idx_domain_events_aggregate
  ON doculet_v2.domain_events(aggregate_id, version ASC);

-- Query events by type (useful for event handlers and projections)
CREATE INDEX IF NOT EXISTS idx_domain_events_type
  ON doculet_v2.domain_events(event_type, occurred_at DESC);

-- Query by time range (audit and debugging)
CREATE INDEX IF NOT EXISTS idx_domain_events_occurred_at
  ON doculet_v2.domain_events(occurred_at DESC);

-- Correlation tracing (track event chains)
CREATE INDEX IF NOT EXISTS idx_domain_events_correlation
  ON doculet_v2.domain_events(correlation_id)
  WHERE correlation_id IS NOT NULL;

-- Causation tracing (find child events)
CREATE INDEX IF NOT EXISTS idx_domain_events_causation
  ON doculet_v2.domain_events(causation_id)
  WHERE causation_id IS NOT NULL;

-- ============================================================================
-- Immutability Protection
-- ============================================================================

-- Prevent modification of stored events (immutable event log)
CREATE OR REPLACE FUNCTION doculet_v2.prevent_domain_event_modification()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Domain events are immutable and cannot be modified or deleted';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER domain_events_immutable
  BEFORE UPDATE OR DELETE ON doculet_v2.domain_events
  FOR EACH ROW EXECUTE FUNCTION doculet_v2.prevent_domain_event_modification();

-- ============================================================================
-- RLS Policies
-- ============================================================================

ALTER TABLE doculet_v2.domain_events ENABLE ROW LEVEL SECURITY;

-- Only service role can insert events (events come through application layer)
CREATE POLICY domain_events_insert_service ON doculet_v2.domain_events
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- Admins can read all events for debugging
CREATE POLICY domain_events_select_admin ON doculet_v2.domain_events
  FOR SELECT USING (doculet_v2.is_admin());

-- Service role can read all events
CREATE POLICY domain_events_select_service ON doculet_v2.domain_events
  FOR SELECT USING (auth.role() = 'service_role');

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE doculet_v2.domain_events IS 'Immutable log of all domain events for audit trail and event sourcing';
COMMENT ON COLUMN doculet_v2.domain_events.event_id IS 'Unique identifier for this event instance';
COMMENT ON COLUMN doculet_v2.domain_events.event_type IS 'Type of domain event (e.g., user.registered, document.verified)';
COMMENT ON COLUMN doculet_v2.domain_events.aggregate_id IS 'ID of the aggregate that produced this event';
COMMENT ON COLUMN doculet_v2.domain_events.aggregate_type IS 'Type of aggregate (e.g., User, Document, Verification)';
COMMENT ON COLUMN doculet_v2.domain_events.version IS 'Version number for optimistic concurrency';
COMMENT ON COLUMN doculet_v2.domain_events.correlation_id IS 'Correlation ID for tracing related events across services';
COMMENT ON COLUMN doculet_v2.domain_events.causation_id IS 'ID of the event that caused this event';
COMMENT ON COLUMN doculet_v2.domain_events.payload IS 'Domain-specific event data in JSON format';
COMMENT ON COLUMN doculet_v2.domain_events.occurred_at IS 'When the event occurred in the domain';
COMMENT ON COLUMN doculet_v2.domain_events.stored_at IS 'When the event was persisted to the store';
