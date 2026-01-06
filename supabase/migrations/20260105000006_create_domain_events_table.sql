-- Migration: Create domain_events table for event store
-- This table persists all domain events for audit trail and event sourcing
-- Depends on: 20260105000001_create_doculet_v2_schema.sql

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

  -- Actor information
  actor_id UUID,
  actor_type TEXT CHECK (actor_type IN ('user', 'system', 'admin', 'api', 'webhook')),

  -- Event correlation (for tracing event chains)
  correlation_id UUID,
  causation_id UUID,

  -- Event payload (domain-specific data)
  payload JSONB NOT NULL DEFAULT '{}',

  -- Processing status (for event handlers)
  processed BOOLEAN NOT NULL DEFAULT false,
  processed_at TIMESTAMPTZ,
  processing_error TEXT,

  -- Timestamps
  occurred_at TIMESTAMPTZ NOT NULL,
  stored_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Indexes for Common Query Patterns
-- ============================================================================

-- Primary query: Get events for an aggregate (event sourcing/replay)
CREATE INDEX idx_v2_domain_events_aggregate
  ON doculet_v2.domain_events(aggregate_id, version ASC);

-- Query events by type (useful for event handlers and projections)
CREATE INDEX idx_v2_domain_events_type
  ON doculet_v2.domain_events(event_type, occurred_at DESC);

-- Query by time range (audit and debugging)
CREATE INDEX idx_v2_domain_events_occurred_at
  ON doculet_v2.domain_events(occurred_at DESC);

-- Query unprocessed events (for event handlers)
CREATE INDEX idx_v2_domain_events_unprocessed
  ON doculet_v2.domain_events(event_type, stored_at ASC)
  WHERE processed = false;

-- Correlation tracing (track event chains)
CREATE INDEX idx_v2_domain_events_correlation
  ON doculet_v2.domain_events(correlation_id)
  WHERE correlation_id IS NOT NULL;

-- Causation tracing (find child events)
CREATE INDEX idx_v2_domain_events_causation
  ON doculet_v2.domain_events(causation_id)
  WHERE causation_id IS NOT NULL;

-- Actor-based queries
CREATE INDEX idx_v2_domain_events_actor
  ON doculet_v2.domain_events(actor_id)
  WHERE actor_id IS NOT NULL;

-- ============================================================================
-- Immutability Protection
-- ============================================================================

-- Prevent modification of stored events (immutable event log)
-- Exception: allow updating processed status
CREATE OR REPLACE FUNCTION doculet_v2.prevent_domain_event_modification()
RETURNS TRIGGER AS $$
BEGIN
  -- Allow updating only processed, processed_at, processing_error fields
  IF TG_OP = 'UPDATE' THEN
    IF (
      OLD.id = NEW.id AND
      OLD.event_id = NEW.event_id AND
      OLD.event_type = NEW.event_type AND
      OLD.aggregate_id = NEW.aggregate_id AND
      OLD.aggregate_type = NEW.aggregate_type AND
      OLD.version = NEW.version AND
      OLD.payload = NEW.payload AND
      OLD.occurred_at = NEW.occurred_at AND
      OLD.stored_at = NEW.stored_at
    ) THEN
      -- Only processing fields changed, allow it
      RETURN NEW;
    END IF;
  END IF;

  RAISE EXCEPTION 'Domain events are immutable. Only processed status can be updated.';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER domain_events_immutable
  BEFORE UPDATE ON doculet_v2.domain_events
  FOR EACH ROW EXECUTE FUNCTION doculet_v2.prevent_domain_event_modification();

-- Prevent deletion entirely
CREATE OR REPLACE FUNCTION doculet_v2.prevent_domain_event_deletion()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Domain events cannot be deleted';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER domain_events_no_delete
  BEFORE DELETE ON doculet_v2.domain_events
  FOR EACH ROW EXECUTE FUNCTION doculet_v2.prevent_domain_event_deletion();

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
