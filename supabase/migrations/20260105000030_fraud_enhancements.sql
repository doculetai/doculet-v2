-- ============================================================================
-- Fraud Detection Enhancements Migration
-- Phase 4: Enhanced fraud scoring, duplicate detection, velocity tracking
-- ============================================================================

-- Document hashes for duplicate detection
CREATE TABLE IF NOT EXISTS document_hashes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id),
  exact_hash VARCHAR(64),
  perceptual_hash VARCHAR(64),
  document_type VARCHAR(50),
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(exact_hash)
);

CREATE INDEX IF NOT EXISTS idx_document_hashes_perceptual ON document_hashes(perceptual_hash);
CREATE INDEX IF NOT EXISTS idx_document_hashes_user ON document_hashes(user_id);
CREATE INDEX IF NOT EXISTS idx_document_hashes_document ON document_hashes(document_id);
CREATE INDEX IF NOT EXISTS idx_document_hashes_type ON document_hashes(document_type);

-- Velocity tracking for rate limiting and fraud detection
CREATE TABLE IF NOT EXISTS velocity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  document_type VARCHAR(50),
  ip_address INET,
  user_agent TEXT,
  action_type VARCHAR(50) NOT NULL DEFAULT 'document_submission',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_velocity_logs_user_time ON velocity_logs(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_velocity_logs_ip_time ON velocity_logs(ip_address, created_at);
CREATE INDEX IF NOT EXISTS idx_velocity_logs_action_time ON velocity_logs(action_type, created_at);

-- Rule configurations for admin-managed fraud detection rules
CREATE TABLE IF NOT EXISTS fraud_rule_configs (
  rule_name VARCHAR(100) PRIMARY KEY,
  enabled BOOLEAN DEFAULT true,
  weight DECIMAL(3,2) DEFAULT 1.0 CHECK (weight >= 0.1 AND weight <= 3.0),
  thresholds JSONB DEFAULT '{}',
  description TEXT,
  category VARCHAR(50) DEFAULT 'general',
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES profiles(id)
);

-- Insert default fraud rule configurations
INSERT INTO fraud_rule_configs (rule_name, enabled, weight, description, category, thresholds) VALUES
  ('image_manipulation', true, 1.5, 'Detects edited or manipulated document images', 'document', '{"compression_threshold": 0.7, "noise_threshold": 0.3}'),
  ('template_matching', true, 1.0, 'Matches documents against known fake templates', 'document', '{"similarity_threshold": 0.85}'),
  ('ocr_confidence', true, 0.8, 'Flags documents with low OCR confidence', 'document', '{"min_confidence": 0.75}'),
  ('duplicate_detection', true, 2.0, 'Detects duplicate document submissions', 'document', '{"exact_match_score": 100, "perceptual_threshold": 0.9}'),
  ('perceptual_hash', true, 1.5, 'Detects visually similar documents across users', 'document', '{"hamming_distance": 5}'),
  ('velocity_check', true, 1.2, 'Detects rapid submission patterns', 'behavioral', '{"max_submissions_per_hour": 5, "max_submissions_per_day": 20}'),
  ('geographic_anomaly', true, 0.9, 'Detects unusual geographic patterns', 'behavioral', '{"max_distance_km": 500, "time_window_hours": 24}'),
  ('cross_field_validation', true, 1.3, 'Validates consistency across document fields', 'validation', '{"name_match_threshold": 0.85, "date_tolerance_days": 365}'),
  ('date_consistency', true, 1.0, 'Checks for logical date inconsistencies', 'validation', '{"future_date_allowed": false, "max_age_years": 100}'),
  ('metadata_analysis', true, 0.7, 'Analyzes document metadata for anomalies', 'document', '{"check_creation_date": true, "check_software": true}'),
  ('behavioral_pattern', true, 1.1, 'Detects unusual user behavior patterns', 'behavioral', '{"session_duration_min": 60, "click_rate_threshold": 0.5}')
ON CONFLICT (rule_name) DO NOTHING;

-- Fraud detection results table for audit trail
CREATE TABLE IF NOT EXISTS fraud_detection_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_id UUID REFERENCES verifications(id) ON DELETE CASCADE,
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id),
  total_score DECIMAL(5,2) NOT NULL CHECK (total_score >= 0 AND total_score <= 100),
  risk_level VARCHAR(20) NOT NULL CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  signals JSONB NOT NULL DEFAULT '[]',
  rule_results JSONB NOT NULL DEFAULT '{}',
  confidence_lower DECIMAL(5,2),
  confidence_upper DECIMAL(5,2),
  requires_review BOOLEAN DEFAULT false,
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES profiles(id),
  review_decision VARCHAR(20) CHECK (review_decision IN ('cleared', 'blocked', 'escalated')),
  review_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fraud_results_verification ON fraud_detection_results(verification_id);
CREATE INDEX IF NOT EXISTS idx_fraud_results_document ON fraud_detection_results(document_id);
CREATE INDEX IF NOT EXISTS idx_fraud_results_user ON fraud_detection_results(user_id);
CREATE INDEX IF NOT EXISTS idx_fraud_results_risk_level ON fraud_detection_results(risk_level);
CREATE INDEX IF NOT EXISTS idx_fraud_results_review ON fraud_detection_results(requires_review, reviewed_at);
CREATE INDEX IF NOT EXISTS idx_fraud_results_created ON fraud_detection_results(created_at);

-- Fraud analytics aggregation table (materialized for performance)
CREATE TABLE IF NOT EXISTS fraud_analytics_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  rule_name VARCHAR(100) NOT NULL,
  trigger_count INTEGER DEFAULT 0,
  avg_score DECIMAL(5,2),
  true_positives INTEGER DEFAULT 0,
  false_positives INTEGER DEFAULT 0,
  total_detections INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(date, rule_name)
);

CREATE INDEX IF NOT EXISTS idx_fraud_analytics_date ON fraud_analytics_daily(date);
CREATE INDEX IF NOT EXISTS idx_fraud_analytics_rule ON fraud_analytics_daily(rule_name);

-- User fraud history for user-level risk assessment
CREATE TABLE IF NOT EXISTS user_fraud_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  previous_flags INTEGER DEFAULT 0,
  last_flag_date TIMESTAMPTZ,
  total_detections INTEGER DEFAULT 0,
  blocked_count INTEGER DEFAULT 0,
  cleared_count INTEGER DEFAULT 0,
  risk_multiplier DECIMAL(3,2) DEFAULT 1.0 CHECK (risk_multiplier >= 0.5 AND risk_multiplier <= 3.0),
  notes TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_fraud_history_user ON user_fraud_history(user_id);
CREATE INDEX IF NOT EXISTS idx_user_fraud_history_multiplier ON user_fraud_history(risk_multiplier);

-- ============================================================================
-- Row Level Security Policies
-- ============================================================================

ALTER TABLE document_hashes ENABLE ROW LEVEL SECURITY;
ALTER TABLE velocity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE fraud_rule_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE fraud_detection_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE fraud_analytics_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_fraud_history ENABLE ROW LEVEL SECURITY;

-- Document hashes: Admins can manage, users can see their own
CREATE POLICY "Admins can manage document_hashes" ON document_hashes
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
    OR user_id = auth.uid()
  );

-- Velocity logs: Admins only
CREATE POLICY "Admins can manage velocity_logs" ON velocity_logs
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Fraud rule configs: Admins only
CREATE POLICY "Admins can manage fraud_rule_configs" ON fraud_rule_configs
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Fraud detection results: Admins can manage, users can see their own
CREATE POLICY "fraud_detection_results_policy" ON fraud_detection_results
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
    OR user_id = auth.uid()
  );

-- Fraud analytics: Admins only
CREATE POLICY "Admins can view fraud_analytics_daily" ON fraud_analytics_daily
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can manage fraud_analytics_daily" ON fraud_analytics_daily
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- User fraud history: Admins can manage, users can see their own
CREATE POLICY "user_fraud_history_policy" ON user_fraud_history
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
    OR user_id = auth.uid()
  );

-- ============================================================================
-- Triggers for automatic timestamp updates
-- ============================================================================

CREATE OR REPLACE FUNCTION update_fraud_rule_configs_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_fraud_rule_configs_timestamp
  BEFORE UPDATE ON fraud_rule_configs
  FOR EACH ROW
  EXECUTE FUNCTION update_fraud_rule_configs_timestamp();

CREATE OR REPLACE FUNCTION update_fraud_detection_results_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_fraud_detection_results_timestamp
  BEFORE UPDATE ON fraud_detection_results
  FOR EACH ROW
  EXECUTE FUNCTION update_fraud_detection_results_timestamp();

CREATE OR REPLACE FUNCTION update_user_fraud_history_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_user_fraud_history_timestamp
  BEFORE UPDATE ON user_fraud_history
  FOR EACH ROW
  EXECUTE FUNCTION update_user_fraud_history_timestamp();

-- ============================================================================
-- Helper functions for fraud detection
-- ============================================================================

-- Function to check velocity limits
CREATE OR REPLACE FUNCTION check_velocity_limit(
  p_user_id UUID,
  p_action_type VARCHAR(50),
  p_max_per_hour INTEGER,
  p_max_per_day INTEGER
) RETURNS JSONB AS $$
DECLARE
  v_hourly_count INTEGER;
  v_daily_count INTEGER;
  v_result JSONB;
BEGIN
  -- Count submissions in last hour
  SELECT COUNT(*) INTO v_hourly_count
  FROM velocity_logs
  WHERE user_id = p_user_id
    AND action_type = p_action_type
    AND created_at > NOW() - INTERVAL '1 hour';

  -- Count submissions in last 24 hours
  SELECT COUNT(*) INTO v_daily_count
  FROM velocity_logs
  WHERE user_id = p_user_id
    AND action_type = p_action_type
    AND created_at > NOW() - INTERVAL '24 hours';

  v_result = jsonb_build_object(
    'hourly_count', v_hourly_count,
    'daily_count', v_daily_count,
    'hourly_exceeded', v_hourly_count >= p_max_per_hour,
    'daily_exceeded', v_daily_count >= p_max_per_day,
    'velocity_score', LEAST(100, (v_hourly_count::DECIMAL / p_max_per_hour * 50) + (v_daily_count::DECIMAL / p_max_per_day * 50))
  );

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to find similar document hashes
CREATE OR REPLACE FUNCTION find_similar_documents(
  p_exact_hash VARCHAR(64),
  p_perceptual_hash VARCHAR(64),
  p_user_id UUID
) RETURNS JSONB AS $$
DECLARE
  v_exact_matches INTEGER;
  v_similar_matches INTEGER;
  v_cross_user_matches INTEGER;
  v_result JSONB;
BEGIN
  -- Check for exact hash matches
  SELECT COUNT(*) INTO v_exact_matches
  FROM document_hashes
  WHERE exact_hash = p_exact_hash
    AND user_id != p_user_id;

  -- Check for perceptual hash matches (simplified - in production, use proper hamming distance)
  SELECT COUNT(*) INTO v_similar_matches
  FROM document_hashes
  WHERE perceptual_hash = p_perceptual_hash
    AND user_id != p_user_id;

  -- Check for cross-user submissions
  SELECT COUNT(*) INTO v_cross_user_matches
  FROM document_hashes
  WHERE (exact_hash = p_exact_hash OR perceptual_hash = p_perceptual_hash)
    AND user_id != p_user_id;

  v_result = jsonb_build_object(
    'exact_matches', v_exact_matches,
    'similar_matches', v_similar_matches,
    'cross_user_matches', v_cross_user_matches,
    'duplicate_detected', v_exact_matches > 0 OR v_similar_matches > 0,
    'duplicate_score', CASE
      WHEN v_exact_matches > 0 THEN 100
      WHEN v_similar_matches > 0 THEN 80
      ELSE 0
    END
  );

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user fraud history factor
CREATE OR REPLACE FUNCTION get_user_risk_multiplier(p_user_id UUID)
RETURNS DECIMAL AS $$
DECLARE
  v_multiplier DECIMAL;
BEGIN
  SELECT COALESCE(risk_multiplier, 1.0) INTO v_multiplier
  FROM user_fraud_history
  WHERE user_id = p_user_id;

  RETURN COALESCE(v_multiplier, 1.0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update daily analytics
CREATE OR REPLACE FUNCTION update_fraud_analytics(
  p_rule_name VARCHAR(100),
  p_score DECIMAL,
  p_is_true_positive BOOLEAN DEFAULT NULL
) RETURNS VOID AS $$
BEGIN
  INSERT INTO fraud_analytics_daily (date, rule_name, trigger_count, avg_score, total_detections)
  VALUES (CURRENT_DATE, p_rule_name, 1, p_score, 1)
  ON CONFLICT (date, rule_name) DO UPDATE SET
    trigger_count = fraud_analytics_daily.trigger_count + 1,
    avg_score = (fraud_analytics_daily.avg_score * fraud_analytics_daily.trigger_count + p_score) / (fraud_analytics_daily.trigger_count + 1),
    total_detections = fraud_analytics_daily.total_detections + 1,
    true_positives = CASE
      WHEN p_is_true_positive = true THEN fraud_analytics_daily.true_positives + 1
      ELSE fraud_analytics_daily.true_positives
    END,
    false_positives = CASE
      WHEN p_is_true_positive = false THEN fraud_analytics_daily.false_positives + 1
      ELSE fraud_analytics_daily.false_positives
    END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION check_velocity_limit TO authenticated;
GRANT EXECUTE ON FUNCTION find_similar_documents TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_risk_multiplier TO authenticated;
GRANT EXECUTE ON FUNCTION update_fraud_analytics TO authenticated;
