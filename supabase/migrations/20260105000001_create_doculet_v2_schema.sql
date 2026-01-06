-- Migration: Create doculet_v2 schema
-- Purpose: Isolate v2 tables from v1 (public schema) to allow both apps to coexist
-- Safe: Does not modify any existing tables in public schema

-- ============================================================================
-- SCHEMA CREATION
-- ============================================================================

-- Create the v2 schema
CREATE SCHEMA IF NOT EXISTS doculet_v2;

-- Add comment for documentation
COMMENT ON SCHEMA doculet_v2 IS 'Doculet v2 DDD schema - separate from v1 public schema. Both schemas coexist during transition period.';

-- ============================================================================
-- GRANTS FOR SUPABASE ROLES
-- ============================================================================

-- Grant usage to all Supabase roles
GRANT USAGE ON SCHEMA doculet_v2 TO authenticated;
GRANT USAGE ON SCHEMA doculet_v2 TO anon;
GRANT USAGE ON SCHEMA doculet_v2 TO service_role;

-- ============================================================================
-- DEFAULT PRIVILEGES FOR FUTURE TABLES
-- ============================================================================

-- Authenticated users: full CRUD on tables they have RLS access to
ALTER DEFAULT PRIVILEGES IN SCHEMA doculet_v2
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;

-- Anon users: read-only for public data (share links, published programs)
ALTER DEFAULT PRIVILEGES IN SCHEMA doculet_v2
GRANT SELECT ON TABLES TO anon;

-- Service role: full access (bypasses RLS)
ALTER DEFAULT PRIVILEGES IN SCHEMA doculet_v2
GRANT ALL ON TABLES TO service_role;

-- Grant sequence usage for auto-increment columns
ALTER DEFAULT PRIVILEGES IN SCHEMA doculet_v2
GRANT USAGE, SELECT ON SEQUENCES TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA doculet_v2
GRANT ALL ON SEQUENCES TO service_role;

-- Grant function execution
ALTER DEFAULT PRIVILEGES IN SCHEMA doculet_v2
GRANT EXECUTE ON FUNCTIONS TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA doculet_v2
GRANT EXECUTE ON FUNCTIONS TO anon;

ALTER DEFAULT PRIVILEGES IN SCHEMA doculet_v2
GRANT EXECUTE ON FUNCTIONS TO service_role;

-- ============================================================================
-- UTILITY FUNCTION: update_updated_at_column
-- ============================================================================

CREATE OR REPLACE FUNCTION doculet_v2.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION doculet_v2.update_updated_at_column() IS 'Trigger function to automatically update updated_at timestamp';
