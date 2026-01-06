-- Enable RLS and create policies for auth-related tables

-- Auth Sessions
ALTER TABLE auth_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sessions" ON auth_sessions
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can delete own sessions" ON auth_sessions
  FOR DELETE USING (user_id = auth.uid());

-- Service role can manage all sessions
CREATE POLICY "Service role can manage sessions" ON auth_sessions
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- Login Attempts (read-only for users, full access for service)
ALTER TABLE login_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own login attempts" ON login_attempts
  FOR SELECT USING (user_id = auth.uid() OR email = auth.jwt() ->> 'email');

CREATE POLICY "Service role can manage login attempts" ON login_attempts
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- TOTP Secrets
ALTER TABLE totp_secrets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own TOTP secret" ON totp_secrets
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can manage own TOTP secret" ON totp_secrets
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Service role can manage TOTP secrets" ON totp_secrets
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- Magic Links (service role only)
ALTER TABLE magic_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage magic links" ON magic_links
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- User Settings
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own settings" ON user_settings
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own settings" ON user_settings
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can insert own settings" ON user_settings
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Service role can manage settings" ON user_settings
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- Push Subscriptions
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own push subscriptions" ON push_subscriptions
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can manage own push subscriptions" ON push_subscriptions
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Service role can manage push subscriptions" ON push_subscriptions
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

COMMENT ON POLICY "Users can view own sessions" ON auth_sessions IS 'Allow users to see their active sessions';
COMMENT ON POLICY "Users can delete own sessions" ON auth_sessions IS 'Allow users to revoke their sessions';
