-- Migration: Create memberships table
-- Description: Association membership (1 member = 1 vote model)

CREATE TABLE memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL,  -- For MVP: fixed UUID, future: organizations table
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'suspended')),
  valid_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Prevent duplicate memberships for same org
CREATE UNIQUE INDEX idx_memberships_member_org ON memberships(member_id, organization_id);
CREATE INDEX idx_memberships_org_status ON memberships(organization_id, status);

-- Add updated_at trigger
CREATE TRIGGER update_memberships_updated_at
  BEFORE UPDATE ON memberships
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Comments
COMMENT ON TABLE memberships IS 'Association memberships - 1 member = 1 vote model';
COMMENT ON COLUMN memberships.organization_id IS 'Organization UUID (single-tenant for MVP)';
COMMENT ON COLUMN memberships.status IS 'Membership status: active, expired, or suspended';
