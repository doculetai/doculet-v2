-- Status Page Enhancement Migration
-- Phase 6: Service health monitoring, incidents, and status subscribers

-- Service health cache
CREATE TABLE IF NOT EXISTS service_health (
  service_name TEXT PRIMARY KEY,
  status TEXT CHECK (status IN ('operational', 'degraded', 'down', 'maintenance')) DEFAULT 'operational',
  description TEXT,
  last_checked_at TIMESTAMPTZ DEFAULT NOW(),
  response_time_ms INTEGER
);

-- Insert default services
INSERT INTO service_health (service_name, status, description) VALUES
  ('api', 'operational', 'Core API services'),
  ('document_processing', 'operational', 'Document upload and processing'),
  ('bank_integration', 'operational', 'Bank statement verification (Mono)'),
  ('identity_verification', 'operational', 'BVN/NIN verification (Dojah)'),
  ('payment_processing', 'operational', 'Payment gateway (Paystack)'),
  ('email_service', 'operational', 'Email notifications (Resend)')
ON CONFLICT (service_name) DO NOTHING;

-- Incidents
CREATE TABLE IF NOT EXISTS incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  status TEXT CHECK (status IN ('investigating', 'identified', 'monitoring', 'resolved')) DEFAULT 'investigating',
  impact TEXT CHECK (impact IN ('none', 'minor', 'major', 'critical')) DEFAULT 'minor',
  affected_services TEXT[] DEFAULT '{}',
  started_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Incident updates
CREATE TABLE IF NOT EXISTS incident_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id)
);

CREATE INDEX idx_incident_updates_incident ON incident_updates(incident_id);
CREATE INDEX idx_incidents_status ON incidents(status);
CREATE INDEX idx_incidents_started_at ON incidents(started_at DESC);

-- Status subscribers
CREATE TABLE IF NOT EXISTS status_subscribers (
  email TEXT PRIMARY KEY,
  verified BOOLEAN DEFAULT false,
  verification_token TEXT,
  unsubscribe_token TEXT DEFAULT gen_random_uuid()::text,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Uptime history (90 days)
CREATE TABLE IF NOT EXISTS uptime_history (
  service_name TEXT,
  date DATE,
  uptime_percentage DECIMAL(5,2) DEFAULT 100.00,
  total_checks INTEGER DEFAULT 0,
  successful_checks INTEGER DEFAULT 0,
  PRIMARY KEY (service_name, date)
);

CREATE INDEX idx_uptime_history_service_date ON uptime_history(service_name, date DESC);

-- RLS
ALTER TABLE service_health ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE incident_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE status_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE uptime_history ENABLE ROW LEVEL SECURITY;

-- Public read access for status
CREATE POLICY "Public read service_health" ON service_health FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read incidents" ON incidents FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read incident_updates" ON incident_updates FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read uptime_history" ON uptime_history FOR SELECT TO anon, authenticated USING (true);

-- Admin write access
CREATE POLICY "Admins manage service_health" ON service_health FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins manage incidents" ON incidents FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins manage incident_updates" ON incident_updates FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Service role has full access for cron jobs
CREATE POLICY "Service role full access service_health" ON service_health FOR ALL TO service_role USING (true);
CREATE POLICY "Service role full access uptime_history" ON uptime_history FOR ALL TO service_role USING (true);

-- Function to update uptime history
CREATE OR REPLACE FUNCTION update_uptime_history(
  p_service_name TEXT,
  p_success BOOLEAN
) RETURNS void AS $$
DECLARE
  v_today DATE := CURRENT_DATE;
BEGIN
  INSERT INTO uptime_history (service_name, date, total_checks, successful_checks, uptime_percentage)
  VALUES (p_service_name, v_today, 1, CASE WHEN p_success THEN 1 ELSE 0 END, CASE WHEN p_success THEN 100.00 ELSE 0.00 END)
  ON CONFLICT (service_name, date) DO UPDATE SET
    total_checks = uptime_history.total_checks + 1,
    successful_checks = uptime_history.successful_checks + CASE WHEN p_success THEN 1 ELSE 0 END,
    uptime_percentage = ROUND(
      ((uptime_history.successful_checks + CASE WHEN p_success THEN 1 ELSE 0 END)::DECIMAL /
       (uptime_history.total_checks + 1)::DECIMAL) * 100, 2
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean old uptime history (keep 90 days)
CREATE OR REPLACE FUNCTION cleanup_old_uptime_history() RETURNS void AS $$
BEGIN
  DELETE FROM uptime_history WHERE date < CURRENT_DATE - INTERVAL '90 days';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Updated_at trigger for incidents
CREATE OR REPLACE FUNCTION update_incidents_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER incidents_updated_at
  BEFORE UPDATE ON incidents
  FOR EACH ROW
  EXECUTE FUNCTION update_incidents_updated_at();
