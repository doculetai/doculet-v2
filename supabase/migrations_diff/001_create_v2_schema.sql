-- Migration: Create doculet_v2 schema
-- Purpose: Isolate v2 tables from v1 (public schema) to allow both apps to coexist
-- Safe: Does not modify any existing tables in public schema

-- Create the v2 schema
CREATE SCHEMA IF NOT EXISTS doculet_v2;

-- Add comment for documentation
COMMENT ON SCHEMA doculet_v2 IS 'Doculet v2 DDD schema - separate from v1 public schema. Both schemas coexist during transition period.';

-- Grant usage to authenticated users
GRANT USAGE ON SCHEMA doculet_v2 TO authenticated;
GRANT USAGE ON SCHEMA doculet_v2 TO anon;
GRANT USAGE ON SCHEMA doculet_v2 TO service_role;

-- Grant all privileges on future tables in this schema
ALTER DEFAULT PRIVILEGES IN SCHEMA doculet_v2
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA doculet_v2
GRANT SELECT ON TABLES TO anon;

ALTER DEFAULT PRIVILEGES IN SCHEMA doculet_v2
GRANT ALL ON TABLES TO service_role;

-- Grant sequence usage for auto-increment columns
ALTER DEFAULT PRIVILEGES IN SCHEMA doculet_v2
GRANT USAGE, SELECT ON SEQUENCES TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA doculet_v2
GRANT ALL ON SEQUENCES TO service_role;
