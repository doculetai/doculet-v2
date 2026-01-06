-- Migration: Create test tables for Playwright test dashboard
-- Purpose: Store test run results, suites, test cases, artifacts, and flakiness tracking
-- Depends on: 20260105000001_create_doculet_v2_schema.sql

-- ============================================================================
-- 1. Test Runs Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.test_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id TEXT NOT NULL UNIQUE, -- Playwright run ID
  status TEXT NOT NULL CHECK (status IN ('passed', 'failed', 'skipped', 'timedout', 'interrupted')),
  total_tests INTEGER NOT NULL,
  passed INTEGER NOT NULL DEFAULT 0,
  failed INTEGER NOT NULL DEFAULT 0,
  skipped INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  triggered_by TEXT, -- 'manual', 'ci', 'scheduled', 'webhook'
  branch TEXT,
  commit_sha TEXT,
  environment TEXT, -- 'local', 'ci', 'staging', 'production'
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_test_runs_status ON doculet_v2.test_runs(status);
CREATE INDEX idx_test_runs_started_at ON doculet_v2.test_runs(started_at DESC);
CREATE INDEX idx_test_runs_environment ON doculet_v2.test_runs(environment);
CREATE INDEX idx_test_runs_run_id ON doculet_v2.test_runs(run_id);

COMMENT ON TABLE doculet_v2.test_runs IS 'Main test run records from Playwright test execution';

-- ============================================================================
-- 2. Test Suites Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.test_suites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES doculet_v2.test_runs(id) ON DELETE CASCADE,
  suite_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('passed', 'failed', 'skipped')),
  total_tests INTEGER NOT NULL,
  passed INTEGER NOT NULL DEFAULT 0,
  failed INTEGER NOT NULL DEFAULT 0,
  skipped INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_test_suites_run_id ON doculet_v2.test_suites(run_id);
CREATE INDEX idx_test_suites_file_path ON doculet_v2.test_suites(file_path);
CREATE INDEX idx_test_suites_status ON doculet_v2.test_suites(status);

COMMENT ON TABLE doculet_v2.test_suites IS 'Test suite groupings within a test run';

-- ============================================================================
-- 3. Test Cases Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.test_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  suite_id UUID NOT NULL REFERENCES doculet_v2.test_suites(id) ON DELETE CASCADE,
  test_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('passed', 'failed', 'skipped', 'timedout')),
  duration_ms INTEGER NOT NULL,
  error_message TEXT,
  error_stack TEXT,
  retry_count INTEGER DEFAULT 0,
  browser TEXT, -- 'chromium', 'firefox', 'webkit'
  project_name TEXT,
  tags TEXT[], -- Array of test tags
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_test_cases_suite_id ON doculet_v2.test_cases(suite_id);
CREATE INDEX idx_test_cases_status ON doculet_v2.test_cases(status);
CREATE INDEX idx_test_cases_test_name ON doculet_v2.test_cases(test_name);
CREATE INDEX idx_test_cases_browser ON doculet_v2.test_cases(browser);

COMMENT ON TABLE doculet_v2.test_cases IS 'Individual test case results within a suite';

-- ============================================================================
-- 4. Test Artifacts Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.test_artifacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_case_id UUID NOT NULL REFERENCES doculet_v2.test_cases(id) ON DELETE CASCADE,
  artifact_type TEXT NOT NULL CHECK (artifact_type IN ('screenshot', 'video', 'trace', 'har', 'console', 'network')),
  file_path TEXT NOT NULL,
  file_size_bytes INTEGER,
  storage_url TEXT, -- URL if stored in S3/cloud storage
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_test_artifacts_test_case_id ON doculet_v2.test_artifacts(test_case_id);
CREATE INDEX idx_test_artifacts_type ON doculet_v2.test_artifacts(artifact_type);

COMMENT ON TABLE doculet_v2.test_artifacts IS 'Test artifacts (screenshots, videos, traces) linked to test cases';

-- ============================================================================
-- 5. Test Flakiness Tracking Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.test_flakiness (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  total_runs INTEGER NOT NULL DEFAULT 0,
  passed_runs INTEGER NOT NULL DEFAULT 0,
  failed_runs INTEGER NOT NULL DEFAULT 0,
  flakiness_score DECIMAL(5,4) NOT NULL DEFAULT 0 CHECK (flakiness_score >= 0 AND flakiness_score <= 1),
  last_failed_at TIMESTAMPTZ,
  last_passed_at TIMESTAMPTZ,
  common_errors TEXT[],
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(test_name, file_path)
);

CREATE INDEX idx_test_flakiness_score ON doculet_v2.test_flakiness(flakiness_score DESC);
CREATE INDEX idx_test_flakiness_test_name ON doculet_v2.test_flakiness(test_name);
CREATE INDEX idx_test_flakiness_file_path ON doculet_v2.test_flakiness(file_path);

COMMENT ON TABLE doculet_v2.test_flakiness IS 'Flakiness tracking for tests across multiple runs';

-- ============================================================================
-- Enable Row Level Security
-- ============================================================================

ALTER TABLE doculet_v2.test_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.test_suites ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.test_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.test_artifacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE doculet_v2.test_flakiness ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- RLS Policies (Admin Only Access)
-- ============================================================================

-- Test Runs: Admin can read all, service role can insert/update
CREATE POLICY test_runs_select_admin ON doculet_v2.test_runs
  FOR SELECT USING (doculet_v2.is_admin() OR auth.role() = 'service_role');

CREATE POLICY test_runs_insert_service ON doculet_v2.test_runs
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

CREATE POLICY test_runs_update_service ON doculet_v2.test_runs
  FOR UPDATE USING (auth.role() = 'service_role');

-- Test Suites: Admin can read all, service role can insert/update
CREATE POLICY test_suites_select_admin ON doculet_v2.test_suites
  FOR SELECT USING (doculet_v2.is_admin() OR auth.role() = 'service_role');

CREATE POLICY test_suites_insert_service ON doculet_v2.test_suites
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

CREATE POLICY test_suites_update_service ON doculet_v2.test_suites
  FOR UPDATE USING (auth.role() = 'service_role');

-- Test Cases: Admin can read all, service role can insert/update
CREATE POLICY test_cases_select_admin ON doculet_v2.test_cases
  FOR SELECT USING (doculet_v2.is_admin() OR auth.role() = 'service_role');

CREATE POLICY test_cases_insert_service ON doculet_v2.test_cases
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

CREATE POLICY test_cases_update_service ON doculet_v2.test_cases
  FOR UPDATE USING (auth.role() = 'service_role');

-- Test Artifacts: Admin can read all, service role can insert/update
CREATE POLICY test_artifacts_select_admin ON doculet_v2.test_artifacts
  FOR SELECT USING (doculet_v2.is_admin() OR auth.role() = 'service_role');

CREATE POLICY test_artifacts_insert_service ON doculet_v2.test_artifacts
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

CREATE POLICY test_artifacts_update_service ON doculet_v2.test_artifacts
  FOR UPDATE USING (auth.role() = 'service_role');

-- Test Flakiness: Admin can read all, service role can insert/update
CREATE POLICY test_flakiness_select_admin ON doculet_v2.test_flakiness
  FOR SELECT USING (doculet_v2.is_admin() OR auth.role() = 'service_role');

CREATE POLICY test_flakiness_insert_service ON doculet_v2.test_flakiness
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

CREATE POLICY test_flakiness_update_service ON doculet_v2.test_flakiness
  FOR UPDATE USING (auth.role() = 'service_role');

