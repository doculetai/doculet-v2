-- Row Level Security Policies
-- Implements multi-tenant isolation and role-based access

-- ============================================================================
-- Helper functions
-- ============================================================================

-- Get current user's role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
BEGIN
  RETURN (
    SELECT role FROM profiles
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN get_user_role() = 'admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if user is university
CREATE OR REPLACE FUNCTION is_university()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN get_user_role() = 'university';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================================================
-- Profiles
-- ============================================================================

-- Users can read their own profile
CREATE POLICY profiles_select_own ON profiles
  FOR SELECT USING (id = auth.uid() OR is_admin());

-- Users can update their own profile
CREATE POLICY profiles_update_own ON profiles
  FOR UPDATE USING (id = auth.uid() OR is_admin());

-- Service role can insert (for registration)
CREATE POLICY profiles_insert_service ON profiles
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- ============================================================================
-- Documents
-- ============================================================================

-- Users can read their own documents
CREATE POLICY documents_select_own ON documents
  FOR SELECT USING (user_id = auth.uid() OR is_admin());

-- Users can insert documents for themselves
CREATE POLICY documents_insert_own ON documents
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Users can update their own documents
CREATE POLICY documents_update_own ON documents
  FOR UPDATE USING (user_id = auth.uid() OR is_admin());

-- Users can delete their own documents (if status allows)
CREATE POLICY documents_delete_own ON documents
  FOR DELETE USING (user_id = auth.uid() AND status IN ('uploaded', 'rejected', 'archived'));

-- ============================================================================
-- Document Versions
-- ============================================================================

CREATE POLICY document_versions_select ON document_versions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM documents d
      WHERE d.id = document_id AND d.user_id = auth.uid()
    ) OR is_admin()
  );

CREATE POLICY document_versions_insert ON document_versions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM documents d
      WHERE d.id = document_id AND d.user_id = auth.uid()
    )
  );

-- ============================================================================
-- Share Links
-- ============================================================================

-- Document owners can manage share links
CREATE POLICY share_links_select ON share_links
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM documents d
      WHERE d.id = document_id AND d.user_id = auth.uid()
    ) OR is_admin()
  );

CREATE POLICY share_links_insert ON share_links
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM documents d
      WHERE d.id = document_id AND d.user_id = auth.uid()
    )
  );

CREATE POLICY share_links_update ON share_links
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM documents d
      WHERE d.id = document_id AND d.user_id = auth.uid()
    ) OR is_admin()
  );

-- ============================================================================
-- Verifications
-- ============================================================================

CREATE POLICY verifications_select_own ON verifications
  FOR SELECT USING (user_id = auth.uid() OR is_admin());

-- Service role handles verification creation/updates
CREATE POLICY verifications_service ON verifications
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- Identity Verifications
-- ============================================================================

CREATE POLICY identity_verifications_select ON identity_verifications
  FOR SELECT USING (user_id = auth.uid() OR is_admin());

-- ============================================================================
-- Sponsorships
-- ============================================================================

-- Students and sponsors can see their sponsorships
CREATE POLICY sponsorships_select ON sponsorships
  FOR SELECT USING (
    student_id = auth.uid() OR
    sponsor_id = auth.uid() OR
    is_admin()
  );

-- ============================================================================
-- Sponsor Invitations
-- ============================================================================

-- Students can see their sent invitations
CREATE POLICY sponsor_invitations_select ON sponsor_invitations
  FOR SELECT USING (student_id = auth.uid() OR is_admin());

CREATE POLICY sponsor_invitations_insert ON sponsor_invitations
  FOR INSERT WITH CHECK (student_id = auth.uid());

-- ============================================================================
-- Bank Accounts
-- ============================================================================

CREATE POLICY bank_accounts_select ON bank_accounts
  FOR SELECT USING (user_id = auth.uid() OR is_admin());

CREATE POLICY bank_accounts_insert ON bank_accounts
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY bank_accounts_update ON bank_accounts
  FOR UPDATE USING (user_id = auth.uid() OR is_admin());

CREATE POLICY bank_accounts_delete ON bank_accounts
  FOR DELETE USING (user_id = auth.uid());

-- ============================================================================
-- Bank Statements
-- ============================================================================

CREATE POLICY bank_statements_select ON bank_statements
  FOR SELECT USING (user_id = auth.uid() OR is_admin());

-- ============================================================================
-- Programs (University)
-- ============================================================================

-- Published programs are visible to all authenticated users
CREATE POLICY programs_select_published ON programs
  FOR SELECT USING (status = 'published' OR university_id = auth.uid() OR is_admin());

-- Universities manage their own programs
CREATE POLICY programs_insert ON programs
  FOR INSERT WITH CHECK (university_id = auth.uid() AND is_university());

CREATE POLICY programs_update ON programs
  FOR UPDATE USING (university_id = auth.uid() OR is_admin());

-- ============================================================================
-- Applications
-- ============================================================================

-- Students see their applications, universities see applications to their programs
CREATE POLICY applications_select ON applications
  FOR SELECT USING (
    student_id = auth.uid() OR
    university_id = auth.uid() OR
    is_admin()
  );

CREATE POLICY applications_insert ON applications
  FOR INSERT WITH CHECK (student_id = auth.uid());

CREATE POLICY applications_update ON applications
  FOR UPDATE USING (
    (student_id = auth.uid() AND status IN ('draft')) OR
    university_id = auth.uid() OR
    is_admin()
  );

-- ============================================================================
-- Wallets
-- ============================================================================

CREATE POLICY wallets_select ON wallets
  FOR SELECT USING (user_id = auth.uid() OR is_admin());

-- Wallet creation by service role
CREATE POLICY wallets_service ON wallets
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- Transactions
-- ============================================================================

CREATE POLICY transactions_select ON transactions
  FOR SELECT USING (user_id = auth.uid() OR is_admin());

-- Transactions created by service role
CREATE POLICY transactions_service ON transactions
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- Subscriptions
-- ============================================================================

CREATE POLICY subscriptions_select ON subscriptions
  FOR SELECT USING (user_id = auth.uid() OR is_admin());

CREATE POLICY subscriptions_service ON subscriptions
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- Notifications
-- ============================================================================

CREATE POLICY notifications_select ON notifications
  FOR SELECT USING (user_id = auth.uid() OR is_admin());

-- Users can mark their notifications as read
CREATE POLICY notifications_update_read ON notifications
  FOR UPDATE USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- Audit Logs
-- ============================================================================

-- Only admins can read audit logs
CREATE POLICY audit_logs_admin_only ON audit_logs
  FOR SELECT USING (is_admin());

-- Service role can insert
CREATE POLICY audit_logs_service ON audit_logs
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

COMMENT ON FUNCTION get_user_role() IS 'Helper function to get current user role for RLS policies';
