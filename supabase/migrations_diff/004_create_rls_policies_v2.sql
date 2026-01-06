-- Migration: Create RLS policies for doculet_v2 schema
-- Implements multi-tenant isolation and role-based access

-- ============================================================================
-- Helper functions for RLS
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

-- Check if user is admin
CREATE OR REPLACE FUNCTION doculet_v2.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN doculet_v2.get_user_role() = 'admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if user is university
CREATE OR REPLACE FUNCTION doculet_v2.is_university()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN doculet_v2.get_user_role() = 'university';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================================================
-- Profiles Policies
-- ============================================================================

CREATE POLICY v2_profiles_select_own ON doculet_v2.profiles
  FOR SELECT USING (id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY v2_profiles_update_own ON doculet_v2.profiles
  FOR UPDATE USING (id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY v2_profiles_insert_service ON doculet_v2.profiles
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- ============================================================================
-- Documents Policies
-- ============================================================================

CREATE POLICY v2_documents_select_own ON doculet_v2.documents
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY v2_documents_insert_own ON doculet_v2.documents
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY v2_documents_update_own ON doculet_v2.documents
  FOR UPDATE USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY v2_documents_delete_own ON doculet_v2.documents
  FOR DELETE USING (user_id = auth.uid() AND status IN ('uploaded', 'rejected', 'archived'));

-- ============================================================================
-- Document Versions Policies
-- ============================================================================

CREATE POLICY v2_document_versions_select ON doculet_v2.document_versions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.documents d
      WHERE d.id = document_id AND d.user_id = auth.uid()
    ) OR doculet_v2.is_admin()
  );

CREATE POLICY v2_document_versions_insert ON doculet_v2.document_versions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM doculet_v2.documents d
      WHERE d.id = document_id AND d.user_id = auth.uid()
    )
  );

-- ============================================================================
-- Document Extracted Data Policies
-- ============================================================================

CREATE POLICY v2_document_extracted_data_select ON doculet_v2.document_extracted_data
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.documents d
      WHERE d.id = document_id AND d.user_id = auth.uid()
    ) OR doculet_v2.is_admin()
  );

-- ============================================================================
-- Share Links Policies
-- ============================================================================

CREATE POLICY v2_share_links_select ON doculet_v2.share_links
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.documents d
      WHERE d.id = document_id AND d.user_id = auth.uid()
    ) OR doculet_v2.is_admin()
  );

CREATE POLICY v2_share_links_insert ON doculet_v2.share_links
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM doculet_v2.documents d
      WHERE d.id = document_id AND d.user_id = auth.uid()
    )
  );

CREATE POLICY v2_share_links_update ON doculet_v2.share_links
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.documents d
      WHERE d.id = document_id AND d.user_id = auth.uid()
    ) OR doculet_v2.is_admin()
  );

-- ============================================================================
-- Share Link Accesses Policies
-- ============================================================================

CREATE POLICY v2_share_link_accesses_select ON doculet_v2.share_link_accesses
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.share_links sl
      JOIN doculet_v2.documents d ON d.id = sl.document_id
      WHERE sl.id = share_link_id AND d.user_id = auth.uid()
    ) OR doculet_v2.is_admin()
  );

-- ============================================================================
-- Verifications Policies
-- ============================================================================

CREATE POLICY v2_verifications_select_own ON doculet_v2.verifications
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY v2_verifications_service ON doculet_v2.verifications
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- Verification Results Policies
-- ============================================================================

CREATE POLICY v2_verification_results_select ON doculet_v2.verification_results
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.verifications v
      WHERE v.id = verification_id AND v.user_id = auth.uid()
    ) OR doculet_v2.is_admin()
  );

-- ============================================================================
-- Fraud Signals Policies
-- ============================================================================

CREATE POLICY v2_fraud_signals_select ON doculet_v2.fraud_signals
  FOR SELECT USING (doculet_v2.is_admin());

-- ============================================================================
-- Identity Verifications Policies
-- ============================================================================

CREATE POLICY v2_identity_verifications_select ON doculet_v2.identity_verifications
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

-- ============================================================================
-- Sponsorships Policies
-- ============================================================================

CREATE POLICY v2_sponsorships_select ON doculet_v2.sponsorships
  FOR SELECT USING (
    student_id = auth.uid() OR
    sponsor_id = auth.uid() OR
    doculet_v2.is_admin()
  );

-- ============================================================================
-- Sponsor Invitations Policies
-- ============================================================================

CREATE POLICY v2_sponsor_invitations_select ON doculet_v2.sponsor_invitations
  FOR SELECT USING (student_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY v2_sponsor_invitations_insert ON doculet_v2.sponsor_invitations
  FOR INSERT WITH CHECK (student_id = auth.uid());

-- ============================================================================
-- Attestations Policies
-- ============================================================================

CREATE POLICY v2_attestations_select ON doculet_v2.attestations
  FOR SELECT USING (
    student_id = auth.uid() OR
    sponsor_id = auth.uid() OR
    doculet_v2.is_admin()
  );

-- ============================================================================
-- Bank Accounts Policies
-- ============================================================================

CREATE POLICY v2_bank_accounts_select ON doculet_v2.bank_accounts
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY v2_bank_accounts_insert ON doculet_v2.bank_accounts
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY v2_bank_accounts_update ON doculet_v2.bank_accounts
  FOR UPDATE USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY v2_bank_accounts_delete ON doculet_v2.bank_accounts
  FOR DELETE USING (user_id = auth.uid());

-- ============================================================================
-- Bank Statements Policies
-- ============================================================================

CREATE POLICY v2_bank_statements_select ON doculet_v2.bank_statements
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

-- ============================================================================
-- Statement Transactions Policies
-- ============================================================================

CREATE POLICY v2_statement_transactions_select ON doculet_v2.statement_transactions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.bank_accounts ba
      WHERE ba.id = bank_account_id AND ba.user_id = auth.uid()
    ) OR doculet_v2.is_admin()
  );

-- ============================================================================
-- Programs Policies
-- ============================================================================

CREATE POLICY v2_programs_select_published ON doculet_v2.programs
  FOR SELECT USING (status = 'published' OR university_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY v2_programs_insert ON doculet_v2.programs
  FOR INSERT WITH CHECK (university_id = auth.uid() AND doculet_v2.is_university());

CREATE POLICY v2_programs_update ON doculet_v2.programs
  FOR UPDATE USING (university_id = auth.uid() OR doculet_v2.is_admin());

-- ============================================================================
-- Applications Policies
-- ============================================================================

CREATE POLICY v2_applications_select ON doculet_v2.applications
  FOR SELECT USING (
    student_id = auth.uid() OR
    university_id = auth.uid() OR
    doculet_v2.is_admin()
  );

CREATE POLICY v2_applications_insert ON doculet_v2.applications
  FOR INSERT WITH CHECK (student_id = auth.uid());

CREATE POLICY v2_applications_update ON doculet_v2.applications
  FOR UPDATE USING (
    (student_id = auth.uid() AND status IN ('draft')) OR
    university_id = auth.uid() OR
    doculet_v2.is_admin()
  );

-- ============================================================================
-- Application Notes Policies
-- ============================================================================

CREATE POLICY v2_application_notes_select ON doculet_v2.application_notes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.applications a
      WHERE a.id = application_id AND (
        a.university_id = auth.uid() OR
        (a.student_id = auth.uid() AND NOT is_internal)
      )
    ) OR doculet_v2.is_admin()
  );

-- ============================================================================
-- Enrollments Policies
-- ============================================================================

CREATE POLICY v2_enrollments_select ON doculet_v2.enrollments
  FOR SELECT USING (
    student_id = auth.uid() OR
    university_id = auth.uid() OR
    doculet_v2.is_admin()
  );

-- ============================================================================
-- Wallets Policies
-- ============================================================================

CREATE POLICY v2_wallets_select ON doculet_v2.wallets
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY v2_wallets_service ON doculet_v2.wallets
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- Credit Reservations Policies
-- ============================================================================

CREATE POLICY v2_credit_reservations_select ON doculet_v2.credit_reservations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.wallets w
      WHERE w.id = wallet_id AND w.user_id = auth.uid()
    ) OR doculet_v2.is_admin()
  );

-- ============================================================================
-- Transactions Policies
-- ============================================================================

CREATE POLICY v2_transactions_select ON doculet_v2.transactions
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY v2_transactions_service ON doculet_v2.transactions
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- Subscriptions Policies
-- ============================================================================

CREATE POLICY v2_subscriptions_select ON doculet_v2.subscriptions
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY v2_subscriptions_service ON doculet_v2.subscriptions
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- Notifications Policies
-- ============================================================================

CREATE POLICY v2_notifications_select ON doculet_v2.notifications
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY v2_notifications_update_read ON doculet_v2.notifications
  FOR UPDATE USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- Audit Logs Policies
-- ============================================================================

CREATE POLICY v2_audit_logs_admin_only ON doculet_v2.audit_logs
  FOR SELECT USING (doculet_v2.is_admin());

CREATE POLICY v2_audit_logs_service ON doculet_v2.audit_logs
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON FUNCTION doculet_v2.get_user_role() IS 'Helper function to get current user role for RLS policies';
COMMENT ON FUNCTION doculet_v2.is_admin() IS 'Helper function to check if current user is admin';
COMMENT ON FUNCTION doculet_v2.is_university() IS 'Helper function to check if current user is university';
