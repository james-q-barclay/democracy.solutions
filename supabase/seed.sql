-- Democracy Solutions - Development Seed Data
-- Run with: supabase db reset (applies migrations then seed)

-- Note: This seed data is for LOCAL DEVELOPMENT ONLY
-- Never use real personnummer - these are fake test values

-- ============================================
-- Test Members (with fake hashed personnummer)
-- ============================================

-- Hash is SHA-256 of fake personnummer (e.g., '199001011234')
-- In production, this comes from BankID via Signicat

INSERT INTO members (id, personnummer_hash, display_name, role) VALUES
  ('11111111-1111-1111-1111-111111111111', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'Test Admin', 'admin'),
  ('22222222-2222-2222-2222-222222222222', 'a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e', 'Test Member 1', 'member'),
  ('33333333-3333-3333-3333-333333333333', '4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce', 'Test Member 2', 'member'),
  ('44444444-4444-4444-4444-444444444444', '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a', 'Test Member 3', 'member');

-- ============================================
-- Test Organizations
-- ============================================

-- Note: Default org 'Demo Association' created in migration
-- Add a second org for testing weighted (company) voting

INSERT INTO organizations (id, name, org_number, description) VALUES
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Test Company AB', '556123-4567', 'Test company for weighted voting');

-- ============================================
-- Test Memberships (1 member = 1 vote, association model)
-- ============================================

INSERT INTO memberships (member_id, organization_id, status, valid_until) VALUES
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'active', NULL),
  ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'active', '2025-12-31'),
  ('33333333-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'active', '2025-12-31'),
  ('44444444-4444-4444-4444-444444444444', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'expired', '2024-12-31');

-- ============================================
-- Test Shares (Company board - weighted voting)
-- ============================================

INSERT INTO shares (member_id, organization_id, share_count) VALUES
  ('22222222-2222-2222-2222-222222222222', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 100),
  ('33333333-3333-3333-3333-333333333333', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 50),
  ('44444444-4444-4444-4444-444444444444', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 25);

-- ============================================
-- Test Meeting (AGM)
-- ============================================

INSERT INTO meetings (id, organization_id, title, description, scheduled_date, status, created_by) VALUES
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'Årsmöte 2025',
    'Annual General Meeting for Demo Association',
    '2025-03-15',
    'active',
    '11111111-1111-1111-1111-111111111111'
  );

-- ============================================
-- Test Elections (linked to meeting)
-- ============================================

INSERT INTO elections (id, chain_id, organization_id, meeting_id, title, options, deadline, script_address, status, required_majority) VALUES
  (
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    'election-budget-2025',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'Approve Budget 2025',
    '[{"index": 0, "label": "Yes"}, {"index": 1, "label": "No"}, {"index": 2, "label": "Abstain"}]'::jsonb,
    '2025-03-15 23:59:59+00',
    'addr_test1qz...placeholder',
    'active',
    'simple'
  ),
  (
    'ffffffff-ffff-ffff-ffff-ffffffffffff',
    'election-board-2025',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'Board Chair Election',
    '[{"index": 0, "label": "Alice Andersson"}, {"index": 1, "label": "Bob Bengtsson"}, {"index": 2, "label": "Carol Carlsson"}]'::jsonb,
    '2025-03-15 23:59:59+00',
    'addr_test1qz...placeholder',
    'active',
    'simple'
  ),
  (
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'election-bylaws-2025',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'Bylaw Amendment: Remote Voting',
    '[{"index": 0, "label": "Approve"}, {"index": 1, "label": "Reject"}]'::jsonb,
    '2025-03-15 23:59:59+00',
    'addr_test1qz...placeholder',
    'active',
    'two_thirds'
  );

-- ============================================
-- Notes for Development
-- ============================================

-- To reset database: supabase db reset
-- To add migration: supabase migration new <name>
-- To view data: http://localhost:54323 (Supabase Studio)

-- IMPORTANT: Never commit real personnummer or wallet keys!
