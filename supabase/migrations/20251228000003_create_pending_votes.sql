-- Migration: Create pending_votes table
-- Description: Staging table for votes before batch blockchain submission

CREATE TABLE pending_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  election_id UUID NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  option_index INTEGER NOT NULL CHECK (option_index >= 0),
  weight INTEGER NOT NULL DEFAULT 1 CHECK (weight > 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'submitted', 'confirmed', 'failed')),
  batch_id UUID,  -- Groups votes submitted together
  tx_hash TEXT,   -- Blockchain transaction hash when submitted
  error_message TEXT,  -- Error details if failed
  created_at TIMESTAMPTZ DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,  -- When sent to blockchain
  confirmed_at TIMESTAMPTZ,  -- When confirmed on-chain

  -- One vote per member per election
  UNIQUE(member_id, election_id)
);

-- Indexes for batch processing
CREATE INDEX idx_pending_votes_status ON pending_votes(status) WHERE status = 'pending';
CREATE INDEX idx_pending_votes_batch_id ON pending_votes(batch_id);
CREATE INDEX idx_pending_votes_election ON pending_votes(election_id, status);
CREATE INDEX idx_pending_votes_member ON pending_votes(member_id);
CREATE INDEX idx_pending_votes_created ON pending_votes(created_at) WHERE status = 'pending';

-- Comments
COMMENT ON TABLE pending_votes IS 'Staging table for votes before batch blockchain submission';
COMMENT ON COLUMN pending_votes.status IS 'Vote status: pending (awaiting batch), submitted (in mempool), confirmed (on-chain), failed (error)';
COMMENT ON COLUMN pending_votes.batch_id IS 'UUID grouping votes submitted in same transaction';
COMMENT ON COLUMN pending_votes.tx_hash IS 'Cardano transaction hash when submitted to blockchain';
COMMENT ON COLUMN pending_votes.weight IS 'Vote weight (1 for associations, shares for companies)';
