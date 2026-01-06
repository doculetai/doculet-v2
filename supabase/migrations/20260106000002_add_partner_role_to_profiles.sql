-- Migration: Add 'partner' role to profiles table check constraint
-- This allows partner users to be created in the profiles table

-- Drop the existing check constraint
ALTER TABLE doculet_v2.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

-- Recreate the constraint with 'partner' included
ALTER TABLE doculet_v2.profiles
  ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('student', 'sponsor', 'university', 'admin', 'partner'));

