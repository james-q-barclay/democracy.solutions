// Democracy Solutions - Shared Types
// Core types for voting smart contracts

// =============================================================================
// HELLO WORLD (Tracer Bullet)
// =============================================================================

/// Simple redeemer for hello world validator
pub type HelloRedeemer {
  msg: ByteArray,
}

/// Simple datum for hello world validator
pub type HelloDatum {
  owner: ByteArray,
}

// =============================================================================
// VOTE VALIDATOR TYPES
// =============================================================================

/// Datum stored with each vote UTxO
/// Each vote is a separate UTxO locked at the vote validator address
pub type VoteDatum {
  /// Unique identifier for the election
  election_id: ByteArray,
  /// SHA-256 hash of voter's personnummer (privacy preserving)
  voter_hash: ByteArray,
  /// Index of the chosen option (0-indexed)
  option_index: Int,
  /// Vote weight (1 for associations, share count for companies)
  weight: Int,
  /// POSIX timestamp when vote was cast (milliseconds)
  timestamp: Int,
}

/// Redeemer actions for vote validator
pub type VoteRedeemer {
  /// Cast a new vote - requires foundation signature
  CastVote
  /// Admin action to close/tally election
  CloseElection
}

// =============================================================================
// ELECTION VALIDATOR TYPES
// =============================================================================

/// Datum for election configuration UTxO
pub type ElectionDatum {
  /// Unique election identifier
  id: ByteArray,
  /// Election title
  title: ByteArray,
  /// List of voting options
  options: List<ByteArray>,
  /// Deadline as POSIX timestamp (milliseconds)
  deadline: Int,
  /// Foundation admin public key hash
  admin_pkh: ByteArray,
  /// Whether election is closed
  is_closed: Bool,
}

/// Redeemer actions for election validator
pub type ElectionRedeemer {
  /// Update election state (e.g., close manually before deadline)
  UpdateElection
  /// Finalize election and mark as closed (admin only, can be before or after deadline)
  FinalizeElection
  /// Collect funds after election is finalized (admin only)
  CollectFunds
}
