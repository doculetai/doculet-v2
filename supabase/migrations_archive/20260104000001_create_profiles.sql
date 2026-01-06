-- Profiles table (User aggregate)
-- Stores user profile data, preferences, and role-specific information

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Core identity
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  role TEXT NOT NULL CHECK (role IN ('student', 'sponsor', 'university', 'admin')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'onboarding', 'active', 'suspended', 'deactivated', 'deleted')),

  -- Profile information (JSONB for flexibility)
  first_name TEXT,
  last_name TEXT,
  date_of_birth DATE,
  nationality TEXT,
  address JSONB DEFAULT '{}',
  avatar TEXT,
  timezone TEXT DEFAULT 'Africa/Lagos',
  language TEXT DEFAULT 'en',

  -- Preferences
  preferences JSONB NOT NULL DEFAULT '{
    "emailNotifications": true,
    "smsNotifications": false,
    "marketingEmails": true,
    "twoFactorEnabled": false
  }',

  -- Onboarding progress
  onboarding JSONB NOT NULL DEFAULT '{
    "emailVerified": false,
    "profileCompleted": false,
    "phoneVerified": false,
    "identityVerified": false,
    "roleSpecificCompleted": false
  }',

  -- Role-specific data (polymorphic storage)
  student_data JSONB,
  sponsor_data JSONB,
  university_data JSONB,

  -- Account status
  last_login_at TIMESTAMPTZ,
  suspended_until TIMESTAMPTZ,
  suspension_reason TEXT,
  deleted_at TIMESTAMPTZ,
  deletion_reason TEXT,

  -- Aggregate metadata
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID,
  updated_by UUID
);

-- Indexes
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_status ON profiles(status);
CREATE INDEX idx_profiles_created_at ON profiles(created_at DESC);

-- Full text search on names
CREATE INDEX idx_profiles_name_search ON profiles USING gin(
  to_tsvector('english', COALESCE(first_name, '') || ' ' || COALESCE(last_name, ''))
);

-- Updated at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE profiles IS 'User profiles with role-specific data (Student, Sponsor, University, Admin)';
