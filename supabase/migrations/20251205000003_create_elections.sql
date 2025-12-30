-- Migration: Create elections table
-- Description: Election metadata (cached from blockchain)

CREATE TABLE elections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chain_id TEXT NOT NULL UNIQUE,  -- Blockchain identifier
  organization_id UUID NOT NULL,  -- For MVP: fixed UUID, future: organizations table
  title TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]',  -- [{index: 0, label: "Yes"}, ...]
  deadline TIMESTAMPTZ NOT NULL,
  script_address TEXT NOT NULL,  -- Cardano script address
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_elections_chain_id ON elections(chain_id);
CREATE INDEX idx_elections_org_status ON elections(organization_id, status);
CREATE INDEX idx_elections_deadline ON elections(deadline);

-- Add updated_at trigger
CREATE TRIGGER update_elections_updated_at
  BEFORE UPDATE ON elections
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Comments
COMMENT ON TABLE elections IS 'Election metadata cached from blockchain';
COMMENT ON COLUMN elections.chain_id IS 'Unique blockchain identifier for this election';
COMMENT ON COLUMN elections.options IS 'JSONB array of voting options with index and label';
COMMENT ON COLUMN elections.script_address IS 'Cardano validator script address';
