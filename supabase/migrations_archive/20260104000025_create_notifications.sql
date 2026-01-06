-- Notifications table (Notification context)
-- User notifications across channels

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  -- Notification type
  notification_type TEXT NOT NULL CHECK (notification_type IN (
    'email',
    'sms',
    'in_app',
    'push'
  )),

  -- Template and category
  template_id TEXT,
  category TEXT NOT NULL CHECK (category IN (
    'verification',
    'document',
    'payment',
    'sponsorship',
    'application',
    'security',
    'marketing',
    'system'
  )),

  -- Content
  subject TEXT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  html_body TEXT, -- For email

  -- Recipient (for email/sms)
  recipient_email TEXT,
  recipient_phone TEXT,

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending',
    'queued',
    'sending',
    'sent',
    'delivered',
    'failed',
    'bounced'
  )),

  -- Delivery tracking
  sent_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  failure_reason TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  next_retry_at TIMESTAMPTZ,

  -- Read tracking (for in_app)
  read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,

  -- Provider info
  provider TEXT, -- 'resend', 'twilio', etc.
  provider_message_id TEXT,

  -- Action link
  action_url TEXT,
  action_label TEXT,

  -- Metadata
  metadata JSONB DEFAULT '{}',

  -- Priority
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_type ON notifications(notification_type);
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_notifications_category ON notifications(category);
CREATE INDEX idx_notifications_unread ON notifications(user_id, read) WHERE read = false AND notification_type = 'in_app';
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);
CREATE INDEX idx_notifications_retry ON notifications(next_retry_at) WHERE status = 'failed' AND retry_count < 3;

CREATE TRIGGER update_notifications_updated_at
  BEFORE UPDATE ON notifications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE notifications IS 'Multi-channel notifications with delivery tracking';
