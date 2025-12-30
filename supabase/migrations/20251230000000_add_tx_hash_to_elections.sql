-- Migration: Add tx_hash to elections
-- Description: Store blockchain transaction hash when election is created on-chain
-- Date: 2025-12-30

-- Add tx_hash column (nullable for existing elections)
ALTER TABLE elections
  ADD COLUMN IF NOT EXISTS tx_hash TEXT;

-- Index for tx_hash lookups (if not exists)
CREATE INDEX IF NOT EXISTS idx_elections_tx_hash ON elections(tx_hash);

-- Comment
COMMENT ON COLUMN elections.tx_hash IS 'Blockchain transaction hash from election creation';
