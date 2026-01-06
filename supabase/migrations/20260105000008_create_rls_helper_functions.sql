-- Migration: Create RLS helper functions
-- These functions are used by RLS policies for role and relationship checks
-- Depends on: 20260105000002_create_core_tables.sql

-- ============================================================================
-- Core Role Helper Functions
-- ============================================================================

-- Get current user's role
CREATE OR REPLACE FUNCTION doculet_v2.get_user_role()
RETURNS TEXT AS $$
BEGIN
  RETURN (
    SELECT role FROM doculet_v2.profiles
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if current user is admin
CREATE OR REPLACE FUNCTION doculet_v2.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN doculet_v2.get_user_role() = 'admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if current user is university
CREATE OR REPLACE FUNCTION doculet_v2.is_university()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN doculet_v2.get_user_role() = 'university';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if current user is sponsor
CREATE OR REPLACE FUNCTION doculet_v2.is_sponsor()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN doculet_v2.get_user_role() = 'sponsor';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if current user is student
CREATE OR REPLACE FUNCTION doculet_v2.is_student()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN doculet_v2.get_user_role() = 'student';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================================================
-- Document Ownership Functions
-- ============================================================================

-- Check if user owns a document
CREATE OR REPLACE FUNCTION doculet_v2.owns_document(p_document_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM doculet_v2.documents
    WHERE id = p_document_id AND user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================================================
-- Sponsorship Relationship Functions
-- ============================================================================

-- Check if sponsor has active/pending relationship with student
CREATE OR REPLACE FUNCTION doculet_v2.sponsor_has_relationship_with(p_student_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM doculet_v2.sponsorships
    WHERE sponsor_id = auth.uid()
      AND student_id = p_student_id
      AND status IN ('pending', 'active')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if student has sponsor relationship
CREATE OR REPLACE FUNCTION doculet_v2.student_has_sponsor(p_sponsor_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM doculet_v2.sponsorships
    WHERE student_id = auth.uid()
      AND sponsor_id = p_sponsor_id
      AND status IN ('pending', 'active')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================================================
-- Document Access Functions (for sponsors)
-- ============================================================================

-- Check if sponsor has access to document via explicit share
CREATE OR REPLACE FUNCTION doculet_v2.sponsor_has_document_share(p_document_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM doculet_v2.document_shares ds
    WHERE ds.document_id = p_document_id
      AND ds.shared_with_id = auth.uid()
      AND ds.status = 'active'
      AND (ds.expires_at IS NULL OR ds.expires_at > NOW())
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if sponsor can access document (via share OR active sponsorship)
CREATE OR REPLACE FUNCTION doculet_v2.sponsor_can_access_document(p_document_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  -- Check direct share first (faster)
  IF EXISTS (
    SELECT 1 FROM doculet_v2.document_shares ds
    WHERE ds.document_id = p_document_id
      AND ds.shared_with_id = auth.uid()
      AND ds.status = 'active'
      AND (ds.expires_at IS NULL OR ds.expires_at > NOW())
  ) THEN
    RETURN true;
  END IF;

  -- Check sponsorship relationship
  RETURN EXISTS (
    SELECT 1 FROM doculet_v2.documents d
    JOIN doculet_v2.sponsorships s ON s.student_id = d.user_id
    WHERE d.id = p_document_id
      AND s.sponsor_id = auth.uid()
      AND s.status = 'active'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================================================
-- University Access Functions
-- ============================================================================

-- Check if university can access document (via submitted application)
CREATE OR REPLACE FUNCTION doculet_v2.university_can_access_document(p_document_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM doculet_v2.applications a
    WHERE a.university_id = auth.uid()
      AND a.status NOT IN ('draft', 'withdrawn', 'expired')
      AND p_document_id = ANY(a.submitted_documents)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if university can access verification (via application with submitted documents)
CREATE OR REPLACE FUNCTION doculet_v2.university_can_access_verification(p_verification_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM doculet_v2.verifications v
    JOIN doculet_v2.applications a ON v.document_id = ANY(a.submitted_documents)
    WHERE v.id = p_verification_id
      AND a.university_id = auth.uid()
      AND a.status NOT IN ('draft', 'withdrawn', 'expired')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if university can access attestation (via application)
CREATE OR REPLACE FUNCTION doculet_v2.university_can_access_attestation(p_attestation_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM doculet_v2.attestations att
    JOIN doculet_v2.applications a ON a.sponsor_attestation_id = att.id
    WHERE att.id = p_attestation_id
      AND a.university_id = auth.uid()
      AND a.status NOT IN ('draft', 'withdrawn', 'expired')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if university has applicant (student with non-draft application)
CREATE OR REPLACE FUNCTION doculet_v2.university_has_applicant(p_student_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM doculet_v2.applications a
    WHERE a.university_id = auth.uid()
      AND a.student_id = p_student_id
      AND a.status NOT IN ('draft', 'withdrawn', 'expired')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON FUNCTION doculet_v2.get_user_role() IS 'Get current authenticated user role';
COMMENT ON FUNCTION doculet_v2.is_admin() IS 'Check if current user is admin';
COMMENT ON FUNCTION doculet_v2.is_university() IS 'Check if current user is university';
COMMENT ON FUNCTION doculet_v2.is_sponsor() IS 'Check if current user is sponsor';
COMMENT ON FUNCTION doculet_v2.is_student() IS 'Check if current user is student';
COMMENT ON FUNCTION doculet_v2.owns_document(UUID) IS 'Check if current user owns the specified document';
COMMENT ON FUNCTION doculet_v2.sponsor_has_relationship_with(UUID) IS 'Check if current sponsor has active/pending sponsorship with student';
COMMENT ON FUNCTION doculet_v2.sponsor_can_access_document(UUID) IS 'Check if sponsor can access document via share or active sponsorship';
COMMENT ON FUNCTION doculet_v2.university_can_access_document(UUID) IS 'Check if university can access document via submitted application';
COMMENT ON FUNCTION doculet_v2.university_can_access_verification(UUID) IS 'Check if university can access verification via application';
COMMENT ON FUNCTION doculet_v2.university_can_access_attestation(UUID) IS 'Check if university can access attestation via application';
COMMENT ON FUNCTION doculet_v2.university_has_applicant(UUID) IS 'Check if university has applicant with non-draft application';
