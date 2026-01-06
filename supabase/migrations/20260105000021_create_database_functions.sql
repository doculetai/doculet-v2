-- Migration: Create database functions for business logic
-- Wallet operations, reference generation, statistics, and cleanup
-- Depends on: 20260105000002_create_core_tables.sql

-- ============================================================================
-- 1. WALLET OPERATIONS
-- ============================================================================

-- Get wallet balance for a user (creates wallet if doesn't exist)
CREATE OR REPLACE FUNCTION doculet_v2.get_or_create_wallet(p_user_id UUID)
RETURNS doculet_v2.wallets AS $$
DECLARE
  v_wallet doculet_v2.wallets;
BEGIN
  SELECT * INTO v_wallet FROM doculet_v2.wallets WHERE user_id = p_user_id;

  IF NOT FOUND THEN
    INSERT INTO doculet_v2.wallets (user_id)
    VALUES (p_user_id)
    RETURNING * INTO v_wallet;
  END IF;

  RETURN v_wallet;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Reset free verification quotas (called monthly by cron)
CREATE OR REPLACE FUNCTION doculet_v2.reset_free_verification_quotas()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE doculet_v2.wallets
  SET
    free_verifications_used = 0,
    quota_period_start = date_trunc('month', NOW()),
    quota_period_end = date_trunc('month', NOW()) + INTERVAL '1 month',
    updated_at = NOW()
  WHERE quota_period_end <= NOW();

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add credits to wallet
CREATE OR REPLACE FUNCTION doculet_v2.add_wallet_credits(
  p_user_id UUID,
  p_amount_kobo BIGINT,
  p_reference TEXT DEFAULT NULL
)
RETURNS doculet_v2.wallets AS $$
DECLARE
  v_wallet doculet_v2.wallets;
BEGIN
  UPDATE doculet_v2.wallets
  SET
    balance_kobo = balance_kobo + p_amount_kobo,
    updated_at = NOW()
  WHERE user_id = p_user_id
  RETURNING * INTO v_wallet;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet not found for user %', p_user_id;
  END IF;

  -- Log the transaction
  INSERT INTO doculet_v2.transactions (
    user_id,
    wallet_id,
    transaction_type,
    amount_kobo,
    currency,
    status,
    reference,
    description
  ) VALUES (
    p_user_id,
    v_wallet.id,
    'credit',
    p_amount_kobo,
    v_wallet.currency,
    'completed',
    COALESCE(p_reference, doculet_v2.generate_transaction_reference('CRD')),
    'Credit added to wallet'
  );

  RETURN v_wallet;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Deduct credits from wallet
CREATE OR REPLACE FUNCTION doculet_v2.deduct_wallet_credits(
  p_user_id UUID,
  p_amount_kobo BIGINT,
  p_reference TEXT DEFAULT NULL,
  p_description TEXT DEFAULT 'Service charge'
)
RETURNS doculet_v2.wallets AS $$
DECLARE
  v_wallet doculet_v2.wallets;
  v_available BIGINT;
BEGIN
  SELECT * INTO v_wallet FROM doculet_v2.wallets WHERE user_id = p_user_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet not found for user %', p_user_id;
  END IF;

  v_available := v_wallet.balance_kobo - v_wallet.reserved_balance_kobo;

  IF v_available < p_amount_kobo THEN
    RAISE EXCEPTION 'Insufficient funds. Available: %, Required: %', v_available, p_amount_kobo;
  END IF;

  UPDATE doculet_v2.wallets
  SET
    balance_kobo = balance_kobo - p_amount_kobo,
    updated_at = NOW()
  WHERE id = v_wallet.id
  RETURNING * INTO v_wallet;

  -- Log the transaction
  INSERT INTO doculet_v2.transactions (
    user_id,
    wallet_id,
    transaction_type,
    amount_kobo,
    currency,
    status,
    reference,
    description
  ) VALUES (
    p_user_id,
    v_wallet.id,
    'debit',
    p_amount_kobo,
    v_wallet.currency,
    'completed',
    COALESCE(p_reference, doculet_v2.generate_transaction_reference('DBT')),
    p_description
  );

  RETURN v_wallet;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 2. REFERENCE GENERATION
-- ============================================================================

-- Generate unique transaction reference
CREATE OR REPLACE FUNCTION doculet_v2.generate_transaction_reference(p_prefix TEXT DEFAULT 'TXN')
RETURNS TEXT AS $$
DECLARE
  v_ref TEXT;
  v_exists BOOLEAN;
BEGIN
  LOOP
    v_ref := p_prefix || '_' || to_char(NOW(), 'YYYYMMDD') || '_' ||
             upper(substring(md5(random()::text) from 1 for 8));

    SELECT EXISTS(SELECT 1 FROM doculet_v2.transactions WHERE reference = v_ref) INTO v_exists;

    EXIT WHEN NOT v_exists;
  END LOOP;

  RETURN v_ref;
END;
$$ LANGUAGE plpgsql;

-- Generate application number
CREATE OR REPLACE FUNCTION doculet_v2.generate_application_number(p_university_id UUID, p_year INTEGER DEFAULT NULL)
RETURNS TEXT AS $$
DECLARE
  v_year INTEGER;
  v_seq INTEGER;
  v_prefix TEXT;
BEGIN
  v_year := COALESCE(p_year, EXTRACT(YEAR FROM NOW())::INTEGER);

  -- Get university code (first 3 chars of university name or 'UNI')
  SELECT COALESCE(
    upper(substring(university_data->>'institutionName' from 1 for 3)),
    'UNI'
  ) INTO v_prefix
  FROM doculet_v2.profiles
  WHERE id = p_university_id;

  -- Get next sequence for this university and year
  SELECT COALESCE(MAX(
    NULLIF(regexp_replace(application_number, '[^0-9]', '', 'g'), '')::INTEGER
  ), 0) + 1 INTO v_seq
  FROM doculet_v2.applications
  WHERE university_id = p_university_id
    AND EXTRACT(YEAR FROM created_at) = v_year;

  RETURN v_prefix || '-' || v_year || '-' || lpad(v_seq::TEXT, 5, '0');
END;
$$ LANGUAGE plpgsql;

-- Generate share link token
CREATE OR REPLACE FUNCTION doculet_v2.generate_share_link_token()
RETURNS TEXT AS $$
DECLARE
  v_token TEXT;
  v_exists BOOLEAN;
BEGIN
  LOOP
    v_token := encode(gen_random_bytes(24), 'base64');
    -- Make URL-safe
    v_token := replace(replace(replace(v_token, '+', '-'), '/', '_'), '=', '');

    SELECT EXISTS(SELECT 1 FROM doculet_v2.share_links WHERE token = v_token) INTO v_exists;

    EXIT WHEN NOT v_exists;
  END LOOP;

  RETURN v_token;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 3. NOTIFICATION HELPERS
-- ============================================================================

-- Get unread notification count for a user
CREATE OR REPLACE FUNCTION doculet_v2.get_unread_notification_count(p_user_id UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)::INTEGER
    FROM doculet_v2.notifications
    WHERE user_id = p_user_id
      AND notification_type = 'in_app'
      AND read = false
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Create notification
CREATE OR REPLACE FUNCTION doculet_v2.create_notification(
  p_user_id UUID,
  p_title TEXT,
  p_body TEXT,
  p_type TEXT DEFAULT 'in_app',
  p_category TEXT DEFAULT 'info',
  p_action_url TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'
)
RETURNS doculet_v2.notifications AS $$
DECLARE
  v_notification doculet_v2.notifications;
BEGIN
  INSERT INTO doculet_v2.notifications (
    user_id,
    title,
    body,
    notification_type,
    category,
    action_url,
    metadata
  ) VALUES (
    p_user_id,
    p_title,
    p_body,
    p_type,
    p_category,
    p_action_url,
    p_metadata
  )
  RETURNING * INTO v_notification;

  RETURN v_notification;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 4. STATISTICS FUNCTIONS
-- ============================================================================

-- Get user verification statistics
CREATE OR REPLACE FUNCTION doculet_v2.get_user_verification_stats(p_user_id UUID)
RETURNS TABLE(
  total_documents INTEGER,
  verified_documents INTEGER,
  pending_verifications INTEGER,
  average_trust_score NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(DISTINCT d.id)::INTEGER as total_documents,
    COUNT(DISTINCT d.id) FILTER (WHERE d.status = 'verified')::INTEGER as verified_documents,
    COUNT(DISTINCT v.id) FILTER (WHERE v.status IN ('pending', 'in_progress'))::INTEGER as pending_verifications,
    COALESCE(AVG(v.trust_score), 0)::NUMERIC as average_trust_score
  FROM doculet_v2.documents d
  LEFT JOIN doculet_v2.verifications v ON v.document_id = d.id
  WHERE d.user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Get wallet transaction summary
CREATE OR REPLACE FUNCTION doculet_v2.get_wallet_transaction_summary(
  p_user_id UUID,
  p_days INTEGER DEFAULT 30
)
RETURNS TABLE(
  total_credits_kobo BIGINT,
  total_debits_kobo BIGINT,
  transaction_count INTEGER,
  net_change_kobo BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COALESCE(SUM(amount_kobo) FILTER (WHERE transaction_type = 'credit' AND status = 'completed'), 0)::BIGINT,
    COALESCE(SUM(amount_kobo) FILTER (WHERE transaction_type = 'debit' AND status = 'completed'), 0)::BIGINT,
    COUNT(*)::INTEGER,
    (COALESCE(SUM(amount_kobo) FILTER (WHERE transaction_type = 'credit' AND status = 'completed'), 0) -
     COALESCE(SUM(amount_kobo) FILTER (WHERE transaction_type = 'debit' AND status = 'completed'), 0))::BIGINT
  FROM doculet_v2.transactions
  WHERE user_id = p_user_id
    AND created_at >= NOW() - (p_days || ' days')::INTERVAL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Get sponsorship summary for a sponsor
CREATE OR REPLACE FUNCTION doculet_v2.get_sponsor_summary(p_sponsor_id UUID)
RETURNS TABLE(
  total_sponsorships INTEGER,
  active_sponsorships INTEGER,
  total_committed_kobo BIGINT,
  total_disbursed_kobo BIGINT,
  students_count INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::INTEGER,
    COUNT(*) FILTER (WHERE s.status = 'active')::INTEGER,
    COALESCE(SUM(s.committed_amount_kobo), 0)::BIGINT,
    COALESCE(SUM(s.total_disbursed_kobo), 0)::BIGINT,
    COUNT(DISTINCT s.student_id)::INTEGER
  FROM doculet_v2.sponsorships s
  WHERE s.sponsor_id = p_sponsor_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================================================
-- 5. CLEANUP FUNCTIONS (for cron jobs)
-- ============================================================================

-- Expire pending transactions
CREATE OR REPLACE FUNCTION doculet_v2.expire_pending_transactions()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE doculet_v2.transactions
  SET
    status = 'failed',
    failure_reason = 'Transaction expired',
    failed_at = NOW(),
    updated_at = NOW()
  WHERE status = 'pending'
    AND expires_at IS NOT NULL
    AND expires_at < NOW();

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Cancel expired credit reservations
CREATE OR REPLACE FUNCTION doculet_v2.cancel_expired_reservations()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  -- Update reservation status
  UPDATE doculet_v2.credit_reservations
  SET
    status = 'expired',
    cancelled_at = NOW(),
    cancellation_reason = 'Reservation expired'
  WHERE status = 'active'
    AND expires_at < NOW();

  GET DIAGNOSTICS v_count = ROW_COUNT;

  -- Release reserved balance back to available
  UPDATE doculet_v2.wallets w
  SET
    reserved_balance_kobo = reserved_balance_kobo - (
      SELECT COALESCE(SUM(amount_kobo), 0)
      FROM doculet_v2.credit_reservations cr
      WHERE cr.wallet_id = w.id
        AND cr.status = 'expired'
        AND cr.cancelled_at >= NOW() - INTERVAL '1 minute'
    ),
    updated_at = NOW();

  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Expire share links
CREATE OR REPLACE FUNCTION doculet_v2.expire_share_links()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE doculet_v2.share_links
  SET status = 'expired'
  WHERE status = 'active'
    AND expires_at IS NOT NULL
    AND expires_at < NOW();

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Expire document shares
CREATE OR REPLACE FUNCTION doculet_v2.expire_document_shares()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE doculet_v2.document_shares
  SET status = 'expired'
  WHERE status = 'active'
    AND expires_at IS NOT NULL
    AND expires_at < NOW();

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Expire magic links
CREATE OR REPLACE FUNCTION doculet_v2.expire_magic_links()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE doculet_v2.magic_links
  SET status = 'expired'
  WHERE status = 'pending'
    AND expires_at < NOW();

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Cleanup old sessions
CREATE OR REPLACE FUNCTION doculet_v2.cleanup_expired_sessions()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  DELETE FROM doculet_v2.auth_sessions
  WHERE expires_at < NOW();

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 6. DOCUMENT VERIFICATION HELPERS
-- ============================================================================

-- Check if user can verify document (has credits or free quota)
CREATE OR REPLACE FUNCTION doculet_v2.can_verify_document(p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_wallet doculet_v2.wallets;
  v_verification_cost BIGINT := 50000; -- 500 NGN in kobo
BEGIN
  SELECT * INTO v_wallet FROM doculet_v2.wallets WHERE user_id = p_user_id;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- Check free quota first
  IF v_wallet.free_verifications_used < v_wallet.free_verifications_limit THEN
    RETURN true;
  END IF;

  -- Check wallet balance
  RETURN (v_wallet.balance_kobo - v_wallet.reserved_balance_kobo) >= v_verification_cost;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Use verification credit (free quota or deduct from wallet)
CREATE OR REPLACE FUNCTION doculet_v2.use_verification_credit(p_user_id UUID)
RETURNS TEXT AS $$ -- Returns 'free' or 'paid' or raises exception
DECLARE
  v_wallet doculet_v2.wallets;
  v_verification_cost BIGINT := 50000; -- 500 NGN in kobo
BEGIN
  SELECT * INTO v_wallet FROM doculet_v2.wallets WHERE user_id = p_user_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet not found for user %', p_user_id;
  END IF;

  -- Try free quota first
  IF v_wallet.free_verifications_used < v_wallet.free_verifications_limit THEN
    UPDATE doculet_v2.wallets
    SET free_verifications_used = free_verifications_used + 1, updated_at = NOW()
    WHERE id = v_wallet.id;
    RETURN 'free';
  END IF;

  -- Deduct from wallet
  IF (v_wallet.balance_kobo - v_wallet.reserved_balance_kobo) < v_verification_cost THEN
    RAISE EXCEPTION 'Insufficient credits for verification';
  END IF;

  PERFORM doculet_v2.deduct_wallet_credits(
    p_user_id,
    v_verification_cost,
    NULL,
    'Document verification fee'
  );

  RETURN 'paid';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON FUNCTION doculet_v2.get_or_create_wallet IS 'Gets or creates a wallet for a user';
COMMENT ON FUNCTION doculet_v2.add_wallet_credits IS 'Adds credits to user wallet and logs transaction';
COMMENT ON FUNCTION doculet_v2.deduct_wallet_credits IS 'Deducts credits from user wallet with balance check';
COMMENT ON FUNCTION doculet_v2.generate_transaction_reference IS 'Generates a unique transaction reference';
COMMENT ON FUNCTION doculet_v2.generate_application_number IS 'Generates a university application number';
COMMENT ON FUNCTION doculet_v2.generate_share_link_token IS 'Generates a unique URL-safe share link token';
COMMENT ON FUNCTION doculet_v2.get_unread_notification_count IS 'Returns count of unread in-app notifications';
COMMENT ON FUNCTION doculet_v2.create_notification IS 'Creates a new notification for a user';
COMMENT ON FUNCTION doculet_v2.get_user_verification_stats IS 'Returns verification statistics for a user';
COMMENT ON FUNCTION doculet_v2.get_wallet_transaction_summary IS 'Returns transaction summary for user wallet';
COMMENT ON FUNCTION doculet_v2.get_sponsor_summary IS 'Returns sponsorship summary for a sponsor';
COMMENT ON FUNCTION doculet_v2.expire_pending_transactions IS 'Expires transactions past their deadline (run via cron)';
COMMENT ON FUNCTION doculet_v2.cancel_expired_reservations IS 'Cancels expired credit reservations (run via cron)';
COMMENT ON FUNCTION doculet_v2.expire_share_links IS 'Expires share links past their deadline (run via cron)';
COMMENT ON FUNCTION doculet_v2.expire_document_shares IS 'Expires document shares past their deadline (run via cron)';
COMMENT ON FUNCTION doculet_v2.expire_magic_links IS 'Expires magic links past their deadline (run via cron)';
COMMENT ON FUNCTION doculet_v2.cleanup_expired_sessions IS 'Removes expired auth sessions (run via cron)';
COMMENT ON FUNCTION doculet_v2.can_verify_document IS 'Checks if user has credits/quota for verification';
COMMENT ON FUNCTION doculet_v2.use_verification_credit IS 'Uses verification credit (free quota or paid)';
