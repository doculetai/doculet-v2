-- Migration: Create public.profiles view for PostgREST access
-- Purpose: Expose doculet_v2.profiles table via public schema view for API access
-- Safe: Creates a view, does not modify existing tables

-- Drop view if it exists (for idempotency)
DROP VIEW IF EXISTS public.profiles;

-- Create view that exposes doculet_v2.profiles
CREATE VIEW public.profiles AS
SELECT 
  id,
  email,
  phone,
  role,
  status,
  first_name,
  last_name,
  date_of_birth,
  nationality,
  address,
  avatar,
  timezone,
  language,
  preferences,
  onboarding,
  student_data,
  sponsor_data,
  university_data,
  last_login_at,
  suspended_until,
  suspension_reason,
  deleted_at,
  deletion_reason,
  version,
  created_at,
  updated_at,
  created_by,
  updated_by
FROM doculet_v2.profiles;

-- Grant permissions to authenticated and anon roles
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.profiles TO anon;

-- Add comment
COMMENT ON VIEW public.profiles IS 'Public view of doculet_v2.profiles for PostgREST API access';

