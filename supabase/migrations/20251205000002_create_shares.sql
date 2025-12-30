-- Migration: Create shares table
-- Description: Company board shares (1 share = 1 vote weight model)

CREATE TABLE shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL,  -- For MVP: fixed UUID, future: organizations table
  share_count INTEGER NOT NULL DEFAULT 1 CHECK (share_count > 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Prevent duplicate share records for same org
CREATE UNIQUE INDEX idx_shares_member_org ON shares(member_id, organization_id);
CREATE INDEX idx_shares_org ON shares(organization_id);

-- Add updated_at trigger
CREATE TRIGGER update_shares_updated_at
  BEFORE UPDATE ON shares
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Comments
COMMENT ON TABLE shares IS 'Company board shares - 1 share = 1 vote weight';
COMMENT ON COLUMN shares.share_count IS 'Number of shares (vote weight)';
