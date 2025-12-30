-- Migration: Setup Row Level Security (RLS)
-- Description: Security policies for all tables

-- ============================================
-- Helper function to check admin status
-- Uses SECURITY DEFINER to avoid infinite recursion
-- ============================================

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM members
    WHERE auth_id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- Enable RLS on all tables
-- ============================================

ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE elections ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_receipts ENABLE ROW LEVEL SECURITY;

-- ============================================
-- Members policies
-- ============================================

-- Users can view their own profile OR if they are admin
CREATE POLICY "Users view own profile or admin"
  ON members FOR SELECT
  USING (auth.uid() = auth_id OR is_admin());

-- ============================================
-- Memberships policies
-- ============================================

-- Users can view their own memberships
CREATE POLICY "Users view own memberships"
  ON memberships FOR SELECT
  USING (
    member_id IN (
      SELECT id FROM members WHERE auth_id = auth.uid()
    )
  );

-- Admins can manage memberships
CREATE POLICY "Admins manage memberships"
  ON memberships FOR ALL
  USING (is_admin());

-- ============================================
-- Shares policies
-- ============================================

-- Users can view their own shares
CREATE POLICY "Users view own shares"
  ON shares FOR SELECT
  USING (
    member_id IN (
      SELECT id FROM members WHERE auth_id = auth.uid()
    )
  );

-- Admins can manage shares
CREATE POLICY "Admins manage shares"
  ON shares FOR ALL
  USING (is_admin());

-- ============================================
-- Elections policies
-- ============================================

-- Anyone can view elections (public info)
CREATE POLICY "Anyone can view elections"
  ON elections FOR SELECT
  USING (true);

-- Admins can create elections
CREATE POLICY "Admins create elections"
  ON elections FOR INSERT
  WITH CHECK (is_admin());

-- Admins can update elections
CREATE POLICY "Admins update elections"
  ON elections FOR UPDATE
  USING (is_admin());

-- ============================================
-- Vote receipts policies
-- ============================================

-- Users can view their own vote receipts
CREATE POLICY "Users view own receipts"
  ON vote_receipts FOR SELECT
  USING (
    member_id IN (
      SELECT id FROM members WHERE auth_id = auth.uid()
    )
  );

-- Service role inserts vote receipts (Edge Functions)
-- Note: INSERT is restricted to service_role (default with RLS)
-- Edge Functions use service_role key to insert

-- ============================================
-- Comments
-- ============================================

COMMENT ON POLICY "Users view own profile or admin" ON members IS 'Users can only see their own profile, admins see all';
COMMENT ON POLICY "Anyone can view elections" ON elections IS 'Election info is public';
COMMENT ON POLICY "Users view own receipts" ON vote_receipts IS 'Users can only see their own vote receipts';
