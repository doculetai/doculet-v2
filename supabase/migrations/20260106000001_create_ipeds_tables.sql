-- Migration: Create IPEDS Data Tables
-- Creates tables for storing NCES IPEDS institutional data, programs, and import tracking
-- Depends on: doculet_v2 schema exists

-- ============================================================================
-- 1. IPEDS Institutions Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.ipeds_institutions (
  -- Primary identifier
  unitid TEXT NOT NULL, -- IPEDS UNITID (e.g., "166027")
  
  -- Basic information
  name TEXT NOT NULL,
  alias TEXT, -- Common alias/abbreviation
  city TEXT,
  state TEXT, -- 2-letter state code
  zip TEXT,
  website TEXT,
  
  -- Classification
  sector TEXT CHECK (sector IN ('public', 'private-nonprofit', 'private-forprofit')),
  level TEXT CHECK (level IN ('4-year', '2-year', 'less-than-2-year')),
  control TEXT CHECK (control IN ('public', 'private-nonprofit', 'private-forprofit')),
  
  -- Location
  latitude DECIMAL(10, 7),
  longitude DECIMAL(10, 7),
  
  -- Enrollment (most recent year)
  enrollment_total INTEGER,
  enrollment_undergrad INTEGER,
  enrollment_graduate INTEGER,
  enrollment_international INTEGER,
  enrollment_international_pct DECIMAL(5, 2),
  
  -- Tuition and fees (most recent year, in USD cents)
  tuition_in_state_cents BIGINT,
  tuition_out_state_cents BIGINT,
  fees_in_state_cents BIGINT,
  fees_out_state_cents BIGINT,
  room_board_cents BIGINT,
  books_supplies_cents BIGINT,
  
  -- Admissions data (JSONB for flexibility)
  admissions_data JSONB DEFAULT '{}',
  -- Structure: { applications, admissions, enrolled, acceptance_rate, sat_scores, act_scores }
  
  -- Additional metadata
  metadata JSONB DEFAULT '{}',
  -- Structure: { sevis_code, accreditation, carnegie_classification, etc. }
  
  -- Data tracking
  data_year INTEGER NOT NULL, -- Year of IPEDS data (e.g., 2024)
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Primary key: unitid + data_year (institutions can have data for multiple years)
  PRIMARY KEY (unitid, data_year),
  
  -- Search optimization
  search_vector TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('english', 
      COALESCE(name, '') || ' ' || 
      COALESCE(alias, '') || ' ' || 
      COALESCE(city, '') || ' ' || 
      COALESCE(state, '')
    )
  ) STORED
);

-- Indexes for performance
CREATE INDEX idx_ipeds_institutions_state ON doculet_v2.ipeds_institutions(state);
CREATE INDEX idx_ipeds_institutions_sector ON doculet_v2.ipeds_institutions(sector);
CREATE INDEX idx_ipeds_institutions_level ON doculet_v2.ipeds_institutions(level);
CREATE INDEX idx_ipeds_institutions_data_year ON doculet_v2.ipeds_institutions(data_year);
CREATE INDEX idx_ipeds_institutions_search ON doculet_v2.ipeds_institutions USING GIN(search_vector);
CREATE INDEX idx_ipeds_institutions_name_trgm ON doculet_v2.ipeds_institutions USING GIN(name gin_trgm_ops);

-- Enable trigram extension for fuzzy search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

COMMENT ON TABLE doculet_v2.ipeds_institutions IS 'NCES IPEDS institutional data - 4,300+ US colleges and universities';
COMMENT ON COLUMN doculet_v2.ipeds_institutions.unitid IS 'IPEDS UNITID - unique identifier for each institution';
COMMENT ON COLUMN doculet_v2.ipeds_institutions.data_year IS 'Academic year of the data (e.g., 2024 for 2023-2024 academic year)';

-- ============================================================================
-- 2. IPEDS Programs Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.ipeds_programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Institution reference
  unitid TEXT NOT NULL REFERENCES doculet_v2.ipeds_institutions(unitid) ON DELETE CASCADE,
  
  -- Program information
  cip_code TEXT NOT NULL, -- Classification of Instructional Programs code (e.g., "11.0101")
  cip_title TEXT NOT NULL, -- Program title
  cip_category TEXT, -- Category name
  
  -- Award level
  award_level TEXT CHECK (award_level IN (
    'certificate', 'associates', 'bachelors', 'masters', 'doctorate', 'professional'
  )),
  level_code TEXT, -- IPEDS level code
  
  -- Completions
  completions INTEGER, -- Number of degrees awarded
  completions_male INTEGER,
  completions_female INTEGER,
  
  -- Data tracking
  data_year INTEGER NOT NULL,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Unique constraint: one program per institution per CIP code per year
  UNIQUE(unitid, cip_code, award_level, data_year)
);

-- Indexes
CREATE INDEX idx_ipeds_programs_unitid ON doculet_v2.ipeds_programs(unitid);
CREATE INDEX idx_ipeds_programs_cip_code ON doculet_v2.ipeds_programs(cip_code);
CREATE INDEX idx_ipeds_programs_award_level ON doculet_v2.ipeds_programs(award_level);
CREATE INDEX idx_ipeds_programs_data_year ON doculet_v2.ipeds_programs(data_year);
CREATE INDEX idx_ipeds_programs_unitid_year ON doculet_v2.ipeds_programs(unitid, data_year);

COMMENT ON TABLE doculet_v2.ipeds_programs IS 'IPEDS programs by CIP code for each institution';
COMMENT ON COLUMN doculet_v2.ipeds_programs.cip_code IS 'CIP code (e.g., 11.0101 for Computer Science)';

-- ============================================================================
-- 3. IPEDS Data Imports Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS doculet_v2.ipeds_data_imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Import metadata
  import_type TEXT NOT NULL CHECK (import_type IN (
    'institutions', 'programs', 'tuition', 'enrollment', 'full'
  )),
  data_year INTEGER NOT NULL,
  source_url TEXT,
  source_file TEXT, -- Filename of downloaded file
  
  -- Status tracking
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'downloading', 'processing', 'importing', 'completed', 'failed'
  )),
  
  -- Results
  records_imported INTEGER DEFAULT 0,
  records_updated INTEGER DEFAULT 0,
  records_failed INTEGER DEFAULT 0,
  errors JSONB DEFAULT '[]',
  warnings JSONB DEFAULT '[]',
  
  -- Timing
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  
  -- Metadata
  metadata JSONB DEFAULT '{}',
  -- Structure: { file_size, checksum, version, etc. }
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_ipeds_imports_type_year ON doculet_v2.ipeds_data_imports(import_type, data_year);
CREATE INDEX idx_ipeds_imports_status ON doculet_v2.ipeds_data_imports(status);
CREATE INDEX idx_ipeds_imports_created ON doculet_v2.ipeds_data_imports(created_at DESC);

COMMENT ON TABLE doculet_v2.ipeds_data_imports IS 'Track IPEDS data import history and status';

-- ============================================================================
-- 4. Update Triggers
-- ============================================================================

CREATE TRIGGER update_ipeds_institutions_updated_at
  BEFORE UPDATE ON doculet_v2.ipeds_institutions
  FOR EACH ROW
  EXECUTE FUNCTION doculet_v2.update_updated_at_column();

-- ============================================================================
-- 5. Helper Functions
-- ============================================================================

-- Function to get latest data year for an institution
CREATE OR REPLACE FUNCTION doculet_v2.get_latest_ipeds_year()
RETURNS INTEGER AS $$
  SELECT MAX(data_year) FROM doculet_v2.ipeds_institutions;
$$ LANGUAGE SQL STABLE;

-- Function to search institutions (full-text search)
CREATE OR REPLACE FUNCTION doculet_v2.search_ipeds_institutions(
  search_query TEXT,
  state_filter TEXT DEFAULT NULL,
  sector_filter TEXT DEFAULT NULL,
  level_filter TEXT DEFAULT NULL,
  limit_count INTEGER DEFAULT 50
)
RETURNS TABLE (
  unitid TEXT,
  name TEXT,
  city TEXT,
  state TEXT,
  sector TEXT,
  level TEXT,
  enrollment_total INTEGER,
  tuition_out_state_cents BIGINT,
  relevance REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    i.unitid,
    i.name,
    i.city,
    i.state,
    i.sector,
    i.level,
    i.enrollment_total,
    i.tuition_out_state_cents,
    ts_rank(i.search_vector, plainto_tsquery('english', search_query)) as relevance
  FROM doculet_v2.ipeds_institutions i
  WHERE 
    i.search_vector @@ plainto_tsquery('english', search_query)
    AND (state_filter IS NULL OR i.state = state_filter)
    AND (sector_filter IS NULL OR i.sector = sector_filter)
    AND (level_filter IS NULL OR i.level = level_filter)
    AND i.data_year = doculet_v2.get_latest_ipeds_year()
  ORDER BY relevance DESC, i.name
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql STABLE;

