-- Migration: RLS policies for new tables
-- Description: Row Level Security for organizations, meetings, and pending_votes

-- ============================================
-- Enable RLS on new tables
-- ============================================

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE pending_votes ENABLE ROW LEVEL SECURITY;

-- ============================================
-- Organizations policies
-- ============================================

-- Anyone can view organizations (public info)
CREATE POLICY "Anyone can view organizations"
  ON organizations FOR SELECT
  USING (true);

-- Admins can manage organizations
CREATE POLICY "Admins manage organizations"
  ON organizations FOR ALL
  USING (is_admin());

-- ============================================
-- Meetings policies
-- ============================================

-- Anyone can view active/voting/closed meetings
-- Draft meetings only visible to admins (handled by policy below)
CREATE POLICY "Members view non-draft meetings"
  ON meetings FOR SELECT
  USING (
    status != 'draft'
    OR is_admin()
  );

-- Admins can create meetings
CREATE POLICY "Admins create meetings"
  ON meetings FOR INSERT
  WITH CHECK (is_admin());

-- Admins can update meetings
CREATE POLICY "Admins update meetings"
  ON meetings FOR UPDATE
  USING (is_admin());

-- Admins can delete draft meetings only
CREATE POLICY "Admins delete draft meetings"
  ON meetings FOR DELETE
  USING (is_admin() AND status = 'draft');

-- ============================================
-- Pending votes policies
-- ============================================

-- Users can view their own pending votes
CREATE POLICY "Users view own pending votes"
  ON pending_votes FOR SELECT
  USING (
    member_id IN (
      SELECT id FROM members WHERE auth_id = auth.uid()
    )
  );

-- Authenticated users can insert their own votes
-- (Additional validation happens in Edge Function)
CREATE POLICY "Members can insert votes"
  ON pending_votes FOR INSERT
  WITH CHECK (
    member_id IN (
      SELECT id FROM members WHERE auth_id = auth.uid()
    )
  );

-- Only service role can update votes (batch processing)
-- This is enforced by not creating an UPDATE policy for anon/authenticated roles

-- Admins can view all pending votes (for monitoring)
CREATE POLICY "Admins view all pending votes"
  ON pending_votes FOR SELECT
  USING (is_admin());

-- ============================================
-- Comments
-- ============================================

COMMENT ON POLICY "Anyone can view organizations" ON organizations IS 'Organization info is public';
COMMENT ON POLICY "Members view non-draft meetings" ON meetings IS 'Draft meetings hidden from non-admins';
COMMENT ON POLICY "Users view own pending votes" ON pending_votes IS 'Users can only see their own pending votes';
COMMENT ON POLICY "Members can insert votes" ON pending_votes IS 'Members can submit votes (validated by Edge Function)';
