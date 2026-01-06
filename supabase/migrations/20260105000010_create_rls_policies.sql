-- Migration: Create all RLS policies
-- Full relationship-based access control for all 36 tables
-- Depends on: 20260105000007_enable_rls_all_tables.sql, 20260105000008_create_rls_helper_functions.sql

-- ============================================================================
-- PROFILES POLICIES
-- ============================================================================

-- Users see own profile, admins see all, universities see applicants, sponsors see sponsored students
CREATE POLICY profiles_select ON doculet_v2.profiles
  FOR SELECT USING (
    id = auth.uid() OR
    doculet_v2.is_admin() OR
    (doculet_v2.is_university() AND doculet_v2.university_has_applicant(id)) OR
    (doculet_v2.is_sponsor() AND doculet_v2.sponsor_has_relationship_with_fast(id))
  );

CREATE POLICY profiles_update_own ON doculet_v2.profiles
  FOR UPDATE USING (id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY profiles_insert_service ON doculet_v2.profiles
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

CREATE POLICY profiles_delete_admin ON doculet_v2.profiles
  FOR DELETE USING (doculet_v2.is_admin());

-- ============================================================================
-- DOCUMENTS POLICIES
-- ============================================================================

CREATE POLICY documents_select ON doculet_v2.documents
  FOR SELECT USING (
    user_id = auth.uid() OR
    doculet_v2.is_admin() OR
    (doculet_v2.is_sponsor() AND doculet_v2.sponsor_can_access_document_fast(id)) OR
    (doculet_v2.is_university() AND doculet_v2.university_can_access_document_fast(id))
  );

CREATE POLICY documents_insert_own ON doculet_v2.documents
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY documents_update ON doculet_v2.documents
  FOR UPDATE USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY documents_delete ON doculet_v2.documents
  FOR DELETE USING (
    user_id = auth.uid() AND status IN ('uploaded', 'rejected', 'archived')
  );

CREATE POLICY documents_service ON doculet_v2.documents
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- DOCUMENT VERSIONS POLICIES
-- ============================================================================

CREATE POLICY document_versions_select ON doculet_v2.document_versions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.documents d
      WHERE d.id = document_id AND (
        d.user_id = auth.uid() OR
        doculet_v2.is_admin() OR
        (doculet_v2.is_sponsor() AND doculet_v2.sponsor_can_access_document_fast(d.id)) OR
        (doculet_v2.is_university() AND doculet_v2.university_can_access_document_fast(d.id))
      )
    )
  );

CREATE POLICY document_versions_insert ON doculet_v2.document_versions
  FOR INSERT WITH CHECK (doculet_v2.owns_document(document_id));

CREATE POLICY document_versions_service ON doculet_v2.document_versions
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- DOCUMENT EXTRACTED DATA POLICIES
-- ============================================================================

CREATE POLICY document_extracted_data_select ON doculet_v2.document_extracted_data
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.documents d
      WHERE d.id = document_id AND (
        d.user_id = auth.uid() OR
        doculet_v2.is_admin() OR
        (doculet_v2.is_sponsor() AND doculet_v2.sponsor_can_access_document_fast(d.id)) OR
        (doculet_v2.is_university() AND doculet_v2.university_can_access_document_fast(d.id))
      )
    )
  );

CREATE POLICY document_extracted_data_service ON doculet_v2.document_extracted_data
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- DOCUMENT SHARES POLICIES
-- ============================================================================

CREATE POLICY document_shares_select ON doculet_v2.document_shares
  FOR SELECT USING (
    owner_id = auth.uid() OR
    shared_with_id = auth.uid() OR
    doculet_v2.is_admin()
  );

CREATE POLICY document_shares_insert ON doculet_v2.document_shares
  FOR INSERT WITH CHECK (
    owner_id = auth.uid() AND doculet_v2.owns_document(document_id)
  );

CREATE POLICY document_shares_update ON doculet_v2.document_shares
  FOR UPDATE USING (owner_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY document_shares_delete ON doculet_v2.document_shares
  FOR DELETE USING (owner_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY document_shares_service ON doculet_v2.document_shares
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- SHARE LINKS POLICIES (URL-based sharing, anon access for viewing)
-- ============================================================================

CREATE POLICY share_links_select ON doculet_v2.share_links
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.documents d
      WHERE d.id = document_id AND d.user_id = auth.uid()
    ) OR doculet_v2.is_admin()
  );

-- Anon users can check if a token exists (for share link access)
CREATE POLICY share_links_anon_check ON doculet_v2.share_links
  FOR SELECT TO anon USING (status = 'active');

CREATE POLICY share_links_insert ON doculet_v2.share_links
  FOR INSERT WITH CHECK (doculet_v2.owns_document(document_id));

CREATE POLICY share_links_update ON doculet_v2.share_links
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.documents d
      WHERE d.id = document_id AND d.user_id = auth.uid()
    ) OR doculet_v2.is_admin()
  );

CREATE POLICY share_links_service ON doculet_v2.share_links
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- SHARE LINK ACCESSES POLICIES
-- ============================================================================

CREATE POLICY share_link_accesses_select ON doculet_v2.share_link_accesses
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.share_links sl
      JOIN doculet_v2.documents d ON d.id = sl.document_id
      WHERE sl.id = share_link_id AND d.user_id = auth.uid()
    ) OR doculet_v2.is_admin()
  );

CREATE POLICY share_link_accesses_insert_anon ON doculet_v2.share_link_accesses
  FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY share_link_accesses_insert_auth ON doculet_v2.share_link_accesses
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY share_link_accesses_service ON doculet_v2.share_link_accesses
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- VERIFICATIONS POLICIES
-- ============================================================================

CREATE POLICY verifications_select ON doculet_v2.verifications
  FOR SELECT USING (
    user_id = auth.uid() OR
    doculet_v2.is_admin() OR
    (doculet_v2.is_sponsor() AND doculet_v2.sponsor_can_access_document_fast(document_id)) OR
    (doculet_v2.is_university() AND doculet_v2.university_can_access_verification(id))
  );

CREATE POLICY verifications_service ON doculet_v2.verifications
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- VERIFICATION RESULTS POLICIES
-- ============================================================================

CREATE POLICY verification_results_select ON doculet_v2.verification_results
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.verifications v
      WHERE v.id = verification_id AND (
        v.user_id = auth.uid() OR
        doculet_v2.is_admin() OR
        (doculet_v2.is_sponsor() AND doculet_v2.sponsor_can_access_document_fast(v.document_id)) OR
        (doculet_v2.is_university() AND doculet_v2.university_can_access_verification(v.id))
      )
    )
  );

CREATE POLICY verification_results_service ON doculet_v2.verification_results
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- FRAUD SIGNALS POLICIES (admin only)
-- ============================================================================

CREATE POLICY fraud_signals_select ON doculet_v2.fraud_signals
  FOR SELECT USING (doculet_v2.is_admin());

CREATE POLICY fraud_signals_update ON doculet_v2.fraud_signals
  FOR UPDATE USING (doculet_v2.is_admin());

CREATE POLICY fraud_signals_service ON doculet_v2.fraud_signals
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- IDENTITY VERIFICATIONS POLICIES
-- ============================================================================

CREATE POLICY identity_verifications_select ON doculet_v2.identity_verifications
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY identity_verifications_service ON doculet_v2.identity_verifications
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- SPONSORSHIPS POLICIES
-- ============================================================================

CREATE POLICY sponsorships_select ON doculet_v2.sponsorships
  FOR SELECT USING (
    student_id = auth.uid() OR
    sponsor_id = auth.uid() OR
    doculet_v2.is_admin() OR
    (doculet_v2.is_university() AND doculet_v2.university_has_applicant(student_id))
  );

CREATE POLICY sponsorships_insert ON doculet_v2.sponsorships
  FOR INSERT WITH CHECK (
    (doculet_v2.is_sponsor() AND sponsor_id = auth.uid()) OR
    auth.role() = 'service_role'
  );

CREATE POLICY sponsorships_update ON doculet_v2.sponsorships
  FOR UPDATE USING (
    sponsor_id = auth.uid() OR
    student_id = auth.uid() OR
    doculet_v2.is_admin()
  );

CREATE POLICY sponsorships_service ON doculet_v2.sponsorships
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- SPONSOR INVITATIONS POLICIES
-- ============================================================================

CREATE POLICY sponsor_invitations_select ON doculet_v2.sponsor_invitations
  FOR SELECT USING (student_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY sponsor_invitations_insert ON doculet_v2.sponsor_invitations
  FOR INSERT WITH CHECK (student_id = auth.uid());

CREATE POLICY sponsor_invitations_update ON doculet_v2.sponsor_invitations
  FOR UPDATE USING (student_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY sponsor_invitations_service ON doculet_v2.sponsor_invitations
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- ATTESTATIONS POLICIES
-- ============================================================================

CREATE POLICY attestations_select ON doculet_v2.attestations
  FOR SELECT USING (
    student_id = auth.uid() OR
    sponsor_id = auth.uid() OR
    doculet_v2.is_admin() OR
    (doculet_v2.is_university() AND doculet_v2.university_can_access_attestation(id))
  );

CREATE POLICY attestations_insert ON doculet_v2.attestations
  FOR INSERT WITH CHECK (
    sponsor_id = auth.uid() OR auth.role() = 'service_role'
  );

CREATE POLICY attestations_update ON doculet_v2.attestations
  FOR UPDATE USING (sponsor_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY attestations_service ON doculet_v2.attestations
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- BANK ACCOUNTS POLICIES (sensitive - owner only)
-- ============================================================================

CREATE POLICY bank_accounts_select ON doculet_v2.bank_accounts
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY bank_accounts_insert ON doculet_v2.bank_accounts
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY bank_accounts_update ON doculet_v2.bank_accounts
  FOR UPDATE USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY bank_accounts_delete ON doculet_v2.bank_accounts
  FOR DELETE USING (user_id = auth.uid());

CREATE POLICY bank_accounts_service ON doculet_v2.bank_accounts
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- BANK STATEMENTS POLICIES
-- ============================================================================

CREATE POLICY bank_statements_select ON doculet_v2.bank_statements
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY bank_statements_service ON doculet_v2.bank_statements
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- STATEMENT TRANSACTIONS POLICIES
-- ============================================================================

CREATE POLICY statement_transactions_select ON doculet_v2.statement_transactions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.bank_accounts ba
      WHERE ba.id = bank_account_id AND ba.user_id = auth.uid()
    ) OR doculet_v2.is_admin()
  );

CREATE POLICY statement_transactions_service ON doculet_v2.statement_transactions
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- PROGRAMS POLICIES (published programs visible to all including anon)
-- ============================================================================

CREATE POLICY programs_select ON doculet_v2.programs
  FOR SELECT USING (
    status = 'published' OR
    university_id = auth.uid() OR
    doculet_v2.is_admin()
  );

-- Anon can view published programs
CREATE POLICY programs_select_anon ON doculet_v2.programs
  FOR SELECT TO anon USING (status = 'published');

CREATE POLICY programs_insert ON doculet_v2.programs
  FOR INSERT WITH CHECK (university_id = auth.uid() AND doculet_v2.is_university());

CREATE POLICY programs_update ON doculet_v2.programs
  FOR UPDATE USING (university_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY programs_delete ON doculet_v2.programs
  FOR DELETE USING (
    (university_id = auth.uid() AND status = 'draft') OR doculet_v2.is_admin()
  );

CREATE POLICY programs_service ON doculet_v2.programs
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- APPLICATIONS POLICIES
-- ============================================================================

CREATE POLICY applications_select ON doculet_v2.applications
  FOR SELECT USING (
    student_id = auth.uid() OR
    university_id = auth.uid() OR
    doculet_v2.is_admin() OR
    (doculet_v2.is_sponsor() AND doculet_v2.sponsor_has_relationship_with_fast(student_id))
  );

CREATE POLICY applications_insert ON doculet_v2.applications
  FOR INSERT WITH CHECK (student_id = auth.uid());

CREATE POLICY applications_update ON doculet_v2.applications
  FOR UPDATE USING (
    (student_id = auth.uid() AND status IN ('draft')) OR
    university_id = auth.uid() OR
    doculet_v2.is_admin()
  );

CREATE POLICY applications_service ON doculet_v2.applications
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- APPLICATION NOTES POLICIES
-- ============================================================================

CREATE POLICY application_notes_select ON doculet_v2.application_notes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.applications a
      WHERE a.id = application_id AND (
        a.university_id = auth.uid() OR
        (a.student_id = auth.uid() AND NOT is_internal)
      )
    ) OR doculet_v2.is_admin()
  );

CREATE POLICY application_notes_insert ON doculet_v2.application_notes
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM doculet_v2.applications a
      WHERE a.id = application_id AND a.university_id = auth.uid()
    ) OR doculet_v2.is_admin()
  );

CREATE POLICY application_notes_update ON doculet_v2.application_notes
  FOR UPDATE USING (author_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY application_notes_service ON doculet_v2.application_notes
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- ENROLLMENTS POLICIES
-- ============================================================================

CREATE POLICY enrollments_select ON doculet_v2.enrollments
  FOR SELECT USING (
    student_id = auth.uid() OR
    university_id = auth.uid() OR
    doculet_v2.is_admin()
  );

CREATE POLICY enrollments_service ON doculet_v2.enrollments
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- WALLETS POLICIES
-- ============================================================================

CREATE POLICY wallets_select ON doculet_v2.wallets
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY wallets_service ON doculet_v2.wallets
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- CREDIT RESERVATIONS POLICIES
-- ============================================================================

CREATE POLICY credit_reservations_select ON doculet_v2.credit_reservations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM doculet_v2.wallets w
      WHERE w.id = wallet_id AND w.user_id = auth.uid()
    ) OR doculet_v2.is_admin()
  );

CREATE POLICY credit_reservations_service ON doculet_v2.credit_reservations
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- TRANSACTIONS POLICIES
-- ============================================================================

CREATE POLICY transactions_select ON doculet_v2.transactions
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY transactions_service ON doculet_v2.transactions
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- SUBSCRIPTIONS POLICIES
-- ============================================================================

CREATE POLICY subscriptions_select ON doculet_v2.subscriptions
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY subscriptions_service ON doculet_v2.subscriptions
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- DISBURSEMENTS POLICIES
-- ============================================================================

CREATE POLICY disbursements_select ON doculet_v2.disbursements
  FOR SELECT USING (
    sponsor_id = auth.uid() OR
    recipient_id = auth.uid() OR
    doculet_v2.is_admin()
  );

CREATE POLICY disbursements_insert ON doculet_v2.disbursements
  FOR INSERT WITH CHECK (sponsor_id = auth.uid() OR auth.role() = 'service_role');

CREATE POLICY disbursements_update ON doculet_v2.disbursements
  FOR UPDATE USING (sponsor_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY disbursements_service ON doculet_v2.disbursements
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- FUND ALLOCATIONS POLICIES
-- ============================================================================

CREATE POLICY fund_allocations_select ON doculet_v2.fund_allocations
  FOR SELECT USING (sponsor_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY fund_allocations_insert ON doculet_v2.fund_allocations
  FOR INSERT WITH CHECK (sponsor_id = auth.uid());

CREATE POLICY fund_allocations_update ON doculet_v2.fund_allocations
  FOR UPDATE USING (sponsor_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY fund_allocations_service ON doculet_v2.fund_allocations
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- NOTIFICATIONS POLICIES
-- ============================================================================

CREATE POLICY notifications_select ON doculet_v2.notifications
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY notifications_update ON doculet_v2.notifications
  FOR UPDATE USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY notifications_service ON doculet_v2.notifications
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- AUDIT LOGS POLICIES (admin only for viewing)
-- ============================================================================

CREATE POLICY audit_logs_select ON doculet_v2.audit_logs
  FOR SELECT USING (doculet_v2.is_admin());

CREATE POLICY audit_logs_insert ON doculet_v2.audit_logs
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- ============================================================================
-- DOMAIN EVENTS POLICIES
-- ============================================================================

CREATE POLICY domain_events_select ON doculet_v2.domain_events
  FOR SELECT USING (doculet_v2.is_admin() OR auth.role() = 'service_role');

CREATE POLICY domain_events_insert ON doculet_v2.domain_events
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- ============================================================================
-- AUTH SESSION POLICIES
-- ============================================================================

CREATE POLICY auth_sessions_select ON doculet_v2.auth_sessions
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY auth_sessions_delete ON doculet_v2.auth_sessions
  FOR DELETE USING (user_id = auth.uid());

CREATE POLICY auth_sessions_service ON doculet_v2.auth_sessions
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- LOGIN ATTEMPTS POLICIES
-- ============================================================================

CREATE POLICY login_attempts_select ON doculet_v2.login_attempts
  FOR SELECT USING (user_id = auth.uid() OR doculet_v2.is_admin());

CREATE POLICY login_attempts_service ON doculet_v2.login_attempts
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- TOTP SECRETS POLICIES
-- ============================================================================

CREATE POLICY totp_secrets_select ON doculet_v2.totp_secrets
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY totp_secrets_all ON doculet_v2.totp_secrets
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY totp_secrets_service ON doculet_v2.totp_secrets
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- MAGIC LINKS POLICIES
-- ============================================================================

CREATE POLICY magic_links_service ON doculet_v2.magic_links
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- USER SETTINGS POLICIES
-- ============================================================================

CREATE POLICY user_settings_select ON doculet_v2.user_settings
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY user_settings_all ON doculet_v2.user_settings
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY user_settings_service ON doculet_v2.user_settings
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- PUSH SUBSCRIPTIONS POLICIES
-- ============================================================================

CREATE POLICY push_subscriptions_select ON doculet_v2.push_subscriptions
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY push_subscriptions_all ON doculet_v2.push_subscriptions
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY push_subscriptions_service ON doculet_v2.push_subscriptions
  FOR ALL USING (auth.role() = 'service_role');
