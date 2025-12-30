-- Migration: Create members table
-- Description: User profiles linked to BankID authentication

CREATE TABLE members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  personnummer_hash TEXT NOT NULL UNIQUE,  -- SHA-256, never raw personnummer
  display_name TEXT,
  role TEXT DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster auth lookups
CREATE INDEX idx_members_auth_id ON members(auth_id);
CREATE INDEX idx_members_personnummer_hash ON members(personnummer_hash);

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_members_updated_at
  BEFORE UPDATE ON members
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Comments
COMMENT ON TABLE members IS 'User profiles linked to BankID authentication';
COMMENT ON COLUMN members.personnummer_hash IS 'SHA-256 hash of Swedish personnummer - NEVER store raw';
COMMENT ON COLUMN members.role IS 'User role: member (default) or admin';
