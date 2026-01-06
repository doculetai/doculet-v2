-- Migration: Create automatic triggers
-- Auto wallet creation, audit logging, and materialized view refresh
-- Depends on: 20260105000002_create_core_tables.sql, 20260105000009_create_materialized_views.sql

-- ============================================================================
-- 1. AUTO WALLET CREATION
-- Creates a wallet when a new profile is inserted
-- ============================================================================

CREATE OR REPLACE FUNCTION doculet_v2.create_wallet_for_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO doculet_v2.wallets (
    user_id,
    total_balance_kobo,
    reserved_balance_kobo,
    free_verifications_used,
    free_verifications_max,
    quota_period_start,
    quota_period_end
  ) VALUES (
    NEW.id,
    0,
    0,
    0,
    3, -- Default 3 free verifications per month
    date_trunc('month', NOW()),
    date_trunc('month', NOW()) + INTERVAL '1 month'
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_create_wallet_on_profile
  AFTER INSERT ON doculet_v2.profiles
  FOR EACH ROW EXECUTE FUNCTION doculet_v2.create_wallet_for_user();

COMMENT ON FUNCTION doculet_v2.create_wallet_for_user() IS 'Auto-creates wallet when profile is created';

-- ============================================================================
-- 2. AUDIT LOG TRIGGER FUNCTION
-- Generic function for audit logging sensitive table changes
-- ============================================================================

CREATE OR REPLACE FUNCTION doculet_v2.audit_log_trigger()
RETURNS TRIGGER AS $$
DECLARE
  v_old_data JSONB;
  v_new_data JSONB;
  v_changed_fields TEXT[];
  v_action TEXT;
  v_actor_id UUID;
BEGIN
  v_actor_id := auth.uid();

  IF TG_OP = 'INSERT' THEN
    v_action := 'create';
    v_old_data := NULL;
    v_new_data := to_jsonb(NEW);
    v_changed_fields := NULL;
  ELSIF TG_OP = 'UPDATE' THEN
    v_action := 'update';
    v_old_data := to_jsonb(OLD);
    v_new_data := to_jsonb(NEW);
    -- Compute changed fields as text array
    SELECT array_agg(key) INTO v_changed_fields
    FROM (
      SELECT key
      FROM jsonb_each(v_new_data)
      WHERE NOT v_old_data ? key OR v_old_data->key IS DISTINCT FROM v_new_data->key
    ) changes;
  ELSIF TG_OP = 'DELETE' THEN
    v_action := 'delete';
    v_old_data := to_jsonb(OLD);
    v_new_data := NULL;
    v_changed_fields := NULL;
  END IF;

  INSERT INTO doculet_v2.audit_logs (
    actor_id,
    actor_type,
    action,
    resource_type,
    resource_id,
    previous_state,
    new_state,
    changed_fields
  ) VALUES (
    v_actor_id,
    'user',
    v_action,
    TG_TABLE_NAME,
    CASE
      WHEN TG_OP = 'DELETE' THEN (OLD).id
      ELSE (NEW).id
    END,
    v_old_data,
    v_new_data,
    v_changed_fields
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION doculet_v2.audit_log_trigger() IS 'Generic audit logging trigger function';

-- ============================================================================
-- 3. AUDIT LOG TRIGGERS FOR SENSITIVE TABLES
-- ============================================================================

-- Profiles
CREATE TRIGGER audit_profiles
  AFTER INSERT OR UPDATE OR DELETE ON doculet_v2.profiles
  FOR EACH ROW EXECUTE FUNCTION doculet_v2.audit_log_trigger();

-- Documents
CREATE TRIGGER audit_documents
  AFTER INSERT OR UPDATE OR DELETE ON doculet_v2.documents
  FOR EACH ROW EXECUTE FUNCTION doculet_v2.audit_log_trigger();

-- Verifications
CREATE TRIGGER audit_verifications
  AFTER INSERT OR UPDATE OR DELETE ON doculet_v2.verifications
  FOR EACH ROW EXECUTE FUNCTION doculet_v2.audit_log_trigger();

-- Sponsorships
CREATE TRIGGER audit_sponsorships
  AFTER INSERT OR UPDATE OR DELETE ON doculet_v2.sponsorships
  FOR EACH ROW EXECUTE FUNCTION doculet_v2.audit_log_trigger();

-- Attestations
CREATE TRIGGER audit_attestations
  AFTER INSERT OR UPDATE OR DELETE ON doculet_v2.attestations
  FOR EACH ROW EXECUTE FUNCTION doculet_v2.audit_log_trigger();

-- Applications
CREATE TRIGGER audit_applications
  AFTER INSERT OR UPDATE OR DELETE ON doculet_v2.applications
  FOR EACH ROW EXECUTE FUNCTION doculet_v2.audit_log_trigger();

-- Wallets
CREATE TRIGGER audit_wallets
  AFTER UPDATE ON doculet_v2.wallets
  FOR EACH ROW EXECUTE FUNCTION doculet_v2.audit_log_trigger();

-- Transactions
CREATE TRIGGER audit_transactions
  AFTER INSERT OR UPDATE ON doculet_v2.transactions
  FOR EACH ROW EXECUTE FUNCTION doculet_v2.audit_log_trigger();

-- Subscriptions
CREATE TRIGGER audit_subscriptions
  AFTER INSERT OR UPDATE OR DELETE ON doculet_v2.subscriptions
  FOR EACH ROW EXECUTE FUNCTION doculet_v2.audit_log_trigger();

-- Disbursements
CREATE TRIGGER audit_disbursements
  AFTER INSERT OR UPDATE ON doculet_v2.disbursements
  FOR EACH ROW EXECUTE FUNCTION doculet_v2.audit_log_trigger();

-- ============================================================================
-- 4. MATERIALIZED VIEW REFRESH TRIGGERS
-- Refresh sponsor/university document access views when source data changes
-- ============================================================================

-- Function to refresh sponsor document access view
CREATE OR REPLACE FUNCTION doculet_v2.refresh_sponsor_document_access()
RETURNS TRIGGER AS $$
BEGIN
  -- Use CONCURRENTLY to avoid locking
  REFRESH MATERIALIZED VIEW CONCURRENTLY doculet_v2.mv_sponsor_document_access;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to refresh university document access view
CREATE OR REPLACE FUNCTION doculet_v2.refresh_university_document_access()
RETURNS TRIGGER AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY doculet_v2.mv_university_document_access;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to refresh active sponsorships view
CREATE OR REPLACE FUNCTION doculet_v2.refresh_active_sponsorships()
RETURNS TRIGGER AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY doculet_v2.mv_active_sponsorships;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Refresh triggers (using statement-level triggers to batch refreshes)

-- On sponsorship changes
CREATE TRIGGER refresh_mv_on_sponsorship_change
  AFTER INSERT OR UPDATE OR DELETE ON doculet_v2.sponsorships
  FOR EACH STATEMENT EXECUTE FUNCTION doculet_v2.refresh_sponsor_document_access();

CREATE TRIGGER refresh_mv_active_sponsorships
  AFTER INSERT OR UPDATE OR DELETE ON doculet_v2.sponsorships
  FOR EACH STATEMENT EXECUTE FUNCTION doculet_v2.refresh_active_sponsorships();

-- On document share changes
CREATE TRIGGER refresh_mv_on_share_change
  AFTER INSERT OR UPDATE OR DELETE ON doculet_v2.document_shares
  FOR EACH STATEMENT EXECUTE FUNCTION doculet_v2.refresh_sponsor_document_access();

-- On application changes
CREATE TRIGGER refresh_mv_on_application_change
  AFTER INSERT OR UPDATE OR DELETE ON doculet_v2.applications
  FOR EACH STATEMENT EXECUTE FUNCTION doculet_v2.refresh_university_document_access();

-- ============================================================================
-- 5. UPDATED_AT TRIGGER FUNCTION
-- Automatically updates updated_at timestamp
-- ============================================================================

CREATE OR REPLACE FUNCTION doculet_v2.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION doculet_v2.update_updated_at_column() IS 'Auto-updates updated_at timestamp on row changes';

-- Apply to all tables with updated_at column
CREATE TRIGGER set_updated_at_profiles BEFORE UPDATE ON doculet_v2.profiles FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_documents BEFORE UPDATE ON doculet_v2.documents FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_document_versions BEFORE UPDATE ON doculet_v2.document_versions FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_verifications BEFORE UPDATE ON doculet_v2.verifications FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_sponsorships BEFORE UPDATE ON doculet_v2.sponsorships FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_attestations BEFORE UPDATE ON doculet_v2.attestations FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_programs BEFORE UPDATE ON doculet_v2.programs FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_applications BEFORE UPDATE ON doculet_v2.applications FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_enrollments BEFORE UPDATE ON doculet_v2.enrollments FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_wallets BEFORE UPDATE ON doculet_v2.wallets FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_transactions BEFORE UPDATE ON doculet_v2.transactions FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_subscriptions BEFORE UPDATE ON doculet_v2.subscriptions FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_bank_accounts BEFORE UPDATE ON doculet_v2.bank_accounts FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_share_links BEFORE UPDATE ON doculet_v2.share_links FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_document_shares BEFORE UPDATE ON doculet_v2.document_shares FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_disbursements BEFORE UPDATE ON doculet_v2.disbursements FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();
CREATE TRIGGER set_updated_at_user_settings BEFORE UPDATE ON doculet_v2.user_settings FOR EACH ROW EXECUTE FUNCTION doculet_v2.update_updated_at_column();

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TRIGGER trigger_create_wallet_on_profile ON doculet_v2.profiles IS 'Auto-creates wallet when user profile is created';
COMMENT ON TRIGGER audit_profiles ON doculet_v2.profiles IS 'Logs changes to profiles for audit trail';
COMMENT ON TRIGGER audit_documents ON doculet_v2.documents IS 'Logs changes to documents for audit trail';
COMMENT ON TRIGGER refresh_mv_on_sponsorship_change ON doculet_v2.sponsorships IS 'Refreshes sponsor document access view on sponsorship changes';
COMMENT ON TRIGGER refresh_mv_on_application_change ON doculet_v2.applications IS 'Refreshes university document access view on application changes';
