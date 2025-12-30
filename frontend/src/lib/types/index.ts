// Democracy Solutions - Type Definitions
// Mirrors Supabase schema from migrations

// ============================================================================
// Database Types (from migrations)
// ============================================================================

export interface Organization {
  id: string;
  name: string;
  org_number: string | null;
  created_at: string;
}

export interface Meeting {
  id: string;
  organization_id: string;
  title: string;
  description: string | null;
  scheduled_date: string;
  status: 'draft' | 'active' | 'voting' | 'closed';
  created_by: string | null;
  created_at: string;
  closed_at: string | null;
}

export interface MeetingWithOrg extends Meeting {
  organization?: Organization;
}

export interface Member {
  id: string;
  auth_id: string;
  personnummer_hash: string;
  display_name: string | null;
  role: 'member' | 'admin';
  created_at: string;
  updated_at: string;
}

export interface Membership {
  id: string;
  member_id: string;
  organization_id: string;
  status: 'active' | 'expired' | 'suspended';
  valid_until: string | null;
  created_at: string;
}

export interface Share {
  id: string;
  member_id: string;
  organization_id: string;
  share_count: number;
  created_at: string;
}

export interface ElectionOption {
  index: number;
  label: string;
}

export interface Election {
  id: string;
  chain_id: string;
  organization_id: string;
  meeting_id: string | null;
  title: string;
  options: ElectionOption[];
  deadline: string;
  script_address: string;
  status: 'active' | 'closed';
  required_majority: 'simple' | 'two_thirds' | 'ninety_percent';
  created_at: string;
  updated_at: string;
}

export interface PendingVote {
  id: string;
  member_id: string;
  election_id: string;
  option_index: number;
  weight: number;
  status: 'pending' | 'submitted' | 'confirmed' | 'failed';
  batch_id: string | null;
  tx_hash: string | null;
  created_at: string;
  confirmed_at: string | null;
}

export interface ElectionResult {
  election: {
    id: string;
    title: string;
    options: ElectionOption[];
    required_majority: string;
    status: string;
  };
  results: {
    option_index: number;
    label: string;
    vote_count: number;
    weight_total: number;
    percentage: number;
  }[];
  total_votes: number;
  total_weight: number;
  winner: {
    option_index: number;
    label: string;
    passed: boolean;
  } | null;
}

export interface MeetingResults {
  meeting: {
    id: string;
    title: string;
    status: string;
    scheduled_date: string;
    closed_at: string | null;
  };
  elections: ElectionResult[];
  summary: {
    total_elections: number;
    total_votes: number;
  };
}

export interface VoteReceipt {
  id: string;
  member_id: string;
  election_id: string;
  tx_hash: string;
  created_at: string;
}

// ============================================================================
// API Response Types
// ============================================================================

export interface VoteResponse {
  success: boolean;
  tx_hash: string;
  message: string;
}

export interface ErrorResponse {
  error: string;
  code?: string;
}

// ============================================================================
// UI State Types
// ============================================================================

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
  duration?: number;
}

export interface ElectionWithVoteStatus extends Election {
  hasVoted: boolean;
  userVoteReceipt?: VoteReceipt;
}

// ============================================================================
// Form Types
// ============================================================================

export interface VoteFormData {
  election_id: string;
  option_index: number;
}

// ============================================================================
// Results Types
// ============================================================================

export interface VoteTally {
  option_index: number;
  label: string;
  count: number;
  percentage: number;
}

export interface ElectionResults {
  election: Election;
  tallies: VoteTally[];
  totalVotes: number;
}
