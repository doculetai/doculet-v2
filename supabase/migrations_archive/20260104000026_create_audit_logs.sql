-- Audit logs table (Audit context)
-- Immutable audit trail of all actions

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Actor
  actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('user', 'system', 'admin', 'api', 'webhook')),
  actor_email TEXT,
  actor_ip INET,
  actor_user_agent TEXT,

  -- Action
  action TEXT NOT NULL CHECK (action IN (
    'create',
    'read',
    'update',
    'delete',
    'login',
    'logout',
    'export',
    'import',
    'verify',
    'reject',
    'approve',
    'suspend',
    'reactivate',
    'share',
    'revoke'
  )),

  -- Target resource
  resource_type TEXT NOT NULL,
  resource_id UUID,
  resource_name TEXT,

  -- Change details
  previous_state JSONB,
  new_state JSONB,
  changed_fields TEXT[],

  -- Context
  description TEXT,
  reason TEXT,
  metadata JSONB DEFAULT '{}',

  -- Request context
  request_id TEXT,
  session_id TEXT,

  -- Severity
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),

  -- Immutable timestamp (cannot be updated)
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_severity ON audit_logs(severity) WHERE severity IN ('warning', 'critical');

-- Partitioning by month for better performance (optional, for high-volume)
-- This is a comment for future implementation:
-- Consider: CREATE TABLE audit_logs_YYYY_MM PARTITION OF audit_logs FOR VALUES FROM ('YYYY-MM-01') TO ('YYYY-MM+1-01')

-- Prevent updates and deletes on audit logs (immutable)
CREATE OR REPLACE FUNCTION prevent_audit_log_modification()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit logs are immutable and cannot be modified or deleted';
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_audit_log_update
  BEFORE UPDATE ON audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_log_modification();

CREATE TRIGGER prevent_audit_log_delete
  BEFORE DELETE ON audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_log_modification();

COMMENT ON TABLE audit_logs IS 'Immutable audit trail of all system actions';
