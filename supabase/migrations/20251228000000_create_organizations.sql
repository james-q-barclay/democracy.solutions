-- Migration: Create organizations table
-- Description: Organizations (Föreningar) that host meetings and elections

-- Create organizations table
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  org_number TEXT UNIQUE,  -- Swedish organizational number (e.g., 802000-1234)
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add updated_at trigger
CREATE TRIGGER update_organizations_updated_at
  BEFORE UPDATE ON organizations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert default organization
INSERT INTO organizations (id, name, description)
VALUES (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Demo Association',
  'Default organization for development and testing'
);

-- Add foreign key constraint to memberships
ALTER TABLE memberships
  ADD CONSTRAINT fk_memberships_organization
  FOREIGN KEY (organization_id)
  REFERENCES organizations(id)
  ON DELETE RESTRICT;

-- Add foreign key constraint to elections
ALTER TABLE elections
  ADD CONSTRAINT fk_elections_organization
  FOREIGN KEY (organization_id)
  REFERENCES organizations(id)
  ON DELETE RESTRICT;

-- Update existing records to use default org
UPDATE memberships SET organization_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
WHERE organization_id != 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

UPDATE elections SET organization_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
WHERE organization_id != 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- Indexes
CREATE INDEX idx_organizations_org_number ON organizations(org_number);

-- Comments
COMMENT ON TABLE organizations IS 'Organizations (Föreningar) that host meetings and elections';
COMMENT ON COLUMN organizations.org_number IS 'Swedish organizational number (802xxx-xxxx)';
