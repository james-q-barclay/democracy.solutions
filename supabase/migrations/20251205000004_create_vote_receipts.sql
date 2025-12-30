-- Migration: Create vote_receipts table
-- Description: Transaction IDs for verification and double-vote prevention

CREATE TABLE vote_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  election_id UUID NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  tx_hash TEXT NOT NULL,  -- Cardano transaction hash
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- CRITICAL: One vote per election per member (double-vote prevention at DB level)
CREATE UNIQUE INDEX idx_vote_receipts_member_election ON vote_receipts(member_id, election_id);
CREATE INDEX idx_vote_receipts_election ON vote_receipts(election_id);
CREATE INDEX idx_vote_receipts_tx_hash ON vote_receipts(tx_hash);

-- Comments
COMMENT ON TABLE vote_receipts IS 'Transaction IDs for vote verification';
COMMENT ON COLUMN vote_receipts.tx_hash IS 'Cardano transaction hash for blockchain verification';
