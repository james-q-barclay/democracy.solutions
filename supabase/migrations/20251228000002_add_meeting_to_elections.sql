-- Migration: Add meeting_id and required_majority to elections
-- Description: Link elections to meetings and add majority requirement

-- Add meeting_id column (nullable for backwards compatibility)
ALTER TABLE elections
  ADD COLUMN meeting_id UUID REFERENCES meetings(id) ON DELETE SET NULL;

-- Add required majority type for Swedish AGM requirements
-- simple = >50%, two_thirds = >66.67%, ninety_percent = >90%
ALTER TABLE elections
  ADD COLUMN required_majority TEXT NOT NULL DEFAULT 'simple'
    CHECK (required_majority IN ('simple', 'two_thirds', 'ninety_percent'));

-- Index for meeting lookups
CREATE INDEX idx_elections_meeting_id ON elections(meeting_id);

-- Comments
COMMENT ON COLUMN elections.meeting_id IS 'Optional: links election to a meeting (null for standalone elections)';
COMMENT ON COLUMN elections.required_majority IS 'Required majority: simple (>50%), two_thirds (>66.67%), ninety_percent (>90%)';
