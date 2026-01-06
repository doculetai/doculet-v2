-- Migration: Create materialized views for RLS performance
-- These views cache relationship data to speed up RLS policy checks
-- Depends on: 20260105000002_create_core_tables.sql, 20260105000005_create_document_shares_table.sql

-- ============================================================================
-- 1. Sponsor Document Access View
-- Caches which documents each sponsor can access
-- ============================================================================

CREATE MATERIALIZED VIEW doculet_v2.mv_sponsor_document_access AS
SELECT DISTINCT
  s.sponsor_id,
  d.id AS document_id,
  'sponsorship' AS access_type,
  s.student_id
FROM doculet_v2.sponsorships s
JOIN doculet_v2.documents d ON d.user_id = s.student_id
WHERE s.status = 'active'

UNION

SELECT DISTINCT
  ds.shared_with_id AS sponsor_id,
  ds.document_id,
  'share' AS access_type,
  ds.owner_id AS student_id
FROM doculet_v2.document_shares ds
WHERE ds.status = 'active'
  AND (ds.expires_at IS NULL OR ds.expires_at > NOW());

-- Index for fast lookups
CREATE UNIQUE INDEX idx_mv_sponsor_doc_access_pk
  ON doculet_v2.mv_sponsor_document_access(sponsor_id, document_id);

CREATE INDEX idx_mv_sponsor_doc_access_sponsor
  ON doculet_v2.mv_sponsor_document_access(sponsor_id);

CREATE INDEX idx_mv_sponsor_doc_access_document
  ON doculet_v2.mv_sponsor_document_access(document_id);

COMMENT ON MATERIALIZED VIEW doculet_v2.mv_sponsor_document_access IS 'Cached sponsor document access for RLS performance';

-- ============================================================================
-- 2. University Document Access View
-- Caches which documents each university can access via applications
-- ============================================================================

CREATE MATERIALIZED VIEW doculet_v2.mv_university_document_access AS
SELECT DISTINCT
  a.university_id,
  unnest(a.submitted_documents) AS document_id,
  a.id AS application_id,
  a.student_id
FROM doculet_v2.applications a
WHERE a.status NOT IN ('draft', 'withdrawn', 'expired')
  AND a.submitted_documents IS NOT NULL
  AND array_length(a.submitted_documents, 1) > 0;

-- Index for fast lookups
CREATE UNIQUE INDEX idx_mv_univ_doc_access_pk
  ON doculet_v2.mv_university_document_access(university_id, document_id);

CREATE INDEX idx_mv_univ_doc_access_university
  ON doculet_v2.mv_university_document_access(university_id);

CREATE INDEX idx_mv_univ_doc_access_document
  ON doculet_v2.mv_university_document_access(document_id);

CREATE INDEX idx_mv_univ_doc_access_application
  ON doculet_v2.mv_university_document_access(application_id);

COMMENT ON MATERIALIZED VIEW doculet_v2.mv_university_document_access IS 'Cached university document access via applications for RLS performance';

-- ============================================================================
-- 3. Sponsorship Relationship View
-- Caches active sponsorship relationships
-- ============================================================================

CREATE MATERIALIZED VIEW doculet_v2.mv_active_sponsorships AS
SELECT
  s.id AS sponsorship_id,
  s.sponsor_id,
  s.student_id,
  s.relationship,
  s.status,
  s.committed_amount_kobo,
  s.currency
FROM doculet_v2.sponsorships s
WHERE s.status IN ('pending', 'active');

-- Index for fast lookups
CREATE UNIQUE INDEX idx_mv_active_sponsorships_pk
  ON doculet_v2.mv_active_sponsorships(sponsorship_id);

CREATE INDEX idx_mv_active_sponsorships_sponsor
  ON doculet_v2.mv_active_sponsorships(sponsor_id);

CREATE INDEX idx_mv_active_sponsorships_student
  ON doculet_v2.mv_active_sponsorships(student_id);

CREATE UNIQUE INDEX idx_mv_active_sponsorships_pair
  ON doculet_v2.mv_active_sponsorships(sponsor_id, student_id);

COMMENT ON MATERIALIZED VIEW doculet_v2.mv_active_sponsorships IS 'Cached active sponsorship relationships for RLS performance';

-- ============================================================================
-- Helper functions using materialized views (faster than table scans)
-- ============================================================================

-- Fast check if sponsor can access document using materialized view
CREATE OR REPLACE FUNCTION doculet_v2.sponsor_can_access_document_fast(p_document_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM doculet_v2.mv_sponsor_document_access
    WHERE sponsor_id = auth.uid() AND document_id = p_document_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Fast check if university can access document using materialized view
CREATE OR REPLACE FUNCTION doculet_v2.university_can_access_document_fast(p_document_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM doculet_v2.mv_university_document_access
    WHERE university_id = auth.uid() AND document_id = p_document_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Fast check if sponsor has relationship with student
CREATE OR REPLACE FUNCTION doculet_v2.sponsor_has_relationship_with_fast(p_student_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM doculet_v2.mv_active_sponsorships
    WHERE sponsor_id = auth.uid() AND student_id = p_student_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================================================
-- Refresh function (call this when source data changes)
-- ============================================================================

CREATE OR REPLACE FUNCTION doculet_v2.refresh_rls_materialized_views()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY doculet_v2.mv_sponsor_document_access;
  REFRESH MATERIALIZED VIEW CONCURRENTLY doculet_v2.mv_university_document_access;
  REFRESH MATERIALIZED VIEW CONCURRENTLY doculet_v2.mv_active_sponsorships;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION doculet_v2.refresh_rls_materialized_views() IS 'Refresh all RLS materialized views - call after bulk data changes';
