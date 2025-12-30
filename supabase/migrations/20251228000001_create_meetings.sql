-- Migration: Create meetings table
-- Description: Meetings (Årsmöten) that contain multiple elections

CREATE TABLE meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT,
  scheduled_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'voting', 'closed')),
  created_by UUID REFERENCES members(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  closed_at TIMESTAMPTZ
);

-- Add updated_at trigger
CREATE TRIGGER update_meetings_updated_at
  BEFORE UPDATE ON meetings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Indexes
CREATE INDEX idx_meetings_org_status ON meetings(organization_id, status);
CREATE INDEX idx_meetings_scheduled_date ON meetings(scheduled_date);
CREATE INDEX idx_meetings_created_by ON meetings(created_by);

-- Comments
COMMENT ON TABLE meetings IS 'Meetings (Årsmöten) containing multiple elections';
COMMENT ON COLUMN meetings.status IS 'Meeting status: draft (setup), active (open), voting (in progress), closed (finished)';
COMMENT ON COLUMN meetings.scheduled_date IS 'Date of the scheduled meeting';
COMMENT ON COLUMN meetings.closed_at IS 'Timestamp when meeting was closed and final votes submitted';
