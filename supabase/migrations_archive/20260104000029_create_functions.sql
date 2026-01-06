-- Database functions for common operations

-- ============================================================================
-- Wallet Operations
-- ============================================================================

-- Get wallet balance for a user (creates wallet if doesn't exist)
CREATE OR REPLACE FUNCTION get_or_create_wallet(p_user_id UUID)
RETURNS wallets AS $$
DECLARE
  v_wallet wallets;
BEGIN
  SELECT * INTO v_wallet FROM wallets WHERE user_id = p_user_id;

  IF NOT FOUND THEN
    INSERT INTO wallets (user_id)
    VALUES (p_user_id)
    RETURNING * INTO v_wallet;
  END IF;

  RETURN v_wallet;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Reset free verification quotas (called monthly by cron)
CREATE OR REPLACE FUNCTION reset_free_verification_quotas()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE wallets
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

-- ============================================================================
-- Transaction Operations
-- ============================================================================

-- Generate unique transaction reference
CREATE OR REPLACE FUNCTION generate_transaction_reference(p_prefix TEXT DEFAULT 'TXN')
RETURNS TEXT AS $$
DECLARE
  v_ref TEXT;
  v_exists BOOLEAN;
BEGIN
  LOOP
    v_ref := p_prefix || '_' || to_char(NOW(), 'YYYYMMDD') || '_' ||
             upper(substring(md5(random()::text) from 1 for 8));

    SELECT EXISTS(SELECT 1 FROM transactions WHERE reference = v_ref) INTO v_exists;

    EXIT WHEN NOT v_exists;
  END LOOP;

  RETURN v_ref;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- Application Operations
-- ============================================================================

-- Generate application number
CREATE OR REPLACE FUNCTION generate_application_number(p_university_id UUID, p_year INTEGER DEFAULT NULL)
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
  FROM profiles
  WHERE id = p_university_id;

  -- Get next sequence for this university and year
  SELECT COALESCE(MAX(
    NULLIF(regexp_replace(application_number, '[^0-9]', '', 'g'), '')::INTEGER
  ), 0) + 1 INTO v_seq
  FROM applications
  WHERE university_id = p_university_id
    AND EXTRACT(YEAR FROM created_at) = v_year;

  RETURN v_prefix || '-' || v_year || '-' || lpad(v_seq::TEXT, 5, '0');
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- Notification Helpers
-- ============================================================================

-- Get unread notification count for a user
CREATE OR REPLACE FUNCTION get_unread_notification_count(p_user_id UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)::INTEGER
    FROM notifications
    WHERE user_id = p_user_id
      AND notification_type = 'in_app'
      AND read = false
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================================================
-- Statistics Functions
-- ============================================================================

-- Get user verification statistics
CREATE OR REPLACE FUNCTION get_user_verification_stats(p_user_id UUID)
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
  FROM documents d
  LEFT JOIN verifications v ON v.document_id = d.id
  WHERE d.user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Get wallet transaction summary
CREATE OR REPLACE FUNCTION get_wallet_transaction_summary(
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
  FROM transactions
  WHERE user_id = p_user_id
    AND created_at >= NOW() - (p_days || ' days')::INTERVAL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================================================
-- Cleanup Functions
-- ============================================================================

-- Expire pending transactions
CREATE OR REPLACE FUNCTION expire_pending_transactions()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE transactions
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
CREATE OR REPLACE FUNCTION cancel_expired_reservations()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  -- Update reservation status
  UPDATE credit_reservations
  SET
    status = 'expired',
    cancelled_at = NOW(),
    cancellation_reason = 'Reservation expired'
  WHERE status = 'active'
    AND expires_at < NOW();

  GET DIAGNOSTICS v_count = ROW_COUNT;

  -- Release reserved balance back to available
  UPDATE wallets w
  SET
    reserved_balance_kobo = reserved_balance_kobo - (
      SELECT COALESCE(SUM(amount_kobo), 0)
      FROM credit_reservations cr
      WHERE cr.wallet_id = w.id
        AND cr.status = 'expired'
        AND cr.cancelled_at >= NOW() - INTERVAL '1 minute'
    ),
    updated_at = NOW();

  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Expire share links
CREATE OR REPLACE FUNCTION expire_share_links()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE share_links
  SET status = 'expired'
  WHERE status = 'active'
    AND expires_at IS NOT NULL
    AND expires_at < NOW();

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_or_create_wallet IS 'Gets or creates a wallet for a user';
COMMENT ON FUNCTION generate_transaction_reference IS 'Generates a unique transaction reference';
COMMENT ON FUNCTION expire_pending_transactions IS 'Expires transactions past their deadline (run via cron)';
