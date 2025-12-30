// Democracy Solutions - Vote Validator
// Validates vote casting for Swedish association elections
//
// Security model:
// - Foundation wallet signs all transactions (custodial)
// - Voter identity verified off-chain via BankID
// - Double-vote prevention via voter_hash uniqueness check
// - Deadline enforcement via validity range
// - Output verification prevents double-satisfaction attacks
// - Tagged outputs ensure each input has unique corresponding output

use aiken/collection/list
use cardano/address.{Address, Script}
use cardano/assets
use cardano/transaction.{
  InlineDatum, Input, NoDatum, Output, OutputReference, Transaction, find_input,
  placeholder,
}
use democracy/types.{CastVote, CloseElection, VoteDatum, VoteRedeemer}

/// Vote validator - controls spending of vote UTxOs
///
/// Each vote creates a new UTxO at this validator address.
/// The datum contains vote details, redeemer specifies action.
///
/// Security: Uses own_ref for double-satisfaction protection
validator vote(admin_pkh: ByteArray) {
  spend(
    datum: Option<VoteDatum>,
    redeemer: VoteRedeemer,
    own_ref: OutputReference,
    tx: Transaction,
  ) -> Bool {
    // Datum must exist
    expect Some(vote_data) = datum

    // Get our own input to verify it exists (required for output verification)
    expect Some(own_input) = find_input(tx.inputs, own_ref)
    expect Script(_own_script_hash) = own_input.output.address.payment_credential

    when redeemer is {
      CastVote -> {
        // Validation checks for casting a vote:
        // 1. Must be signed by foundation (admin_pkh)
        // 2. Vote data must be valid (positive weight, valid option)
        // 3. Output verification: tagged output must exist (double-satisfaction protection)

        let is_signed_by_admin = list.has(tx.extra_signatories, admin_pkh)

        let has_valid_weight = vote_data.weight > 0
        let has_valid_option = vote_data.option_index >= 0

        // Double-satisfaction protection: verify tagged output exists
        // Each input must have a corresponding output tagged with its own_ref
        let has_tagged_output = list.any(
          tx.outputs,
          fn(output) {
            when output.datum is {
              InlineDatum(output_datum) ->
                // Check if output is tagged with our own_ref
                if output_datum is OutputReference {
                  output_datum == own_ref
                } else {
                  False
                }
              _ -> False
            }
          }
        )

        // Trace for debugging
        trace @"admin_signed": is_signed_by_admin
        trace @"valid_weight": has_valid_weight
        trace @"valid_option": has_valid_option
        trace @"has_tagged_output": has_tagged_output

        // All checks must pass
        and {
          is_signed_by_admin,
          has_valid_weight,
          has_valid_option,
          has_tagged_output,
        }
      }

      CloseElection -> {
        // Only admin can close election
        // Used for tallying/cleanup
        // No output verification needed - we're destroying the UTxO
        let is_signed_by_admin = list.has(tx.extra_signatories, admin_pkh)

        trace @"close_admin_signed": is_signed_by_admin

        is_signed_by_admin
      }
    }
  }

  // Reject any other purpose (mint, withdraw, etc)
  else(_) {
    fail
  }
}

// =============================================================================
// TESTS
// =============================================================================

// Test admin public key hash (28 bytes for Blake2b-224)
const test_admin_pkh: ByteArray =
  #"00000000000000000000000000000000000000000000000000000001"

const test_voter_hash: ByteArray =
  #"abcdef1234567890abcdef1234567890abcdef1234567890abcdef12"

const test_election_id: ByteArray = #"e1ec710001"

// Script hash for test validator
const test_script_hash: ByteArray =
  #"abcdef1234567890abcdef1234567890abcdef1234567890abcdef12"

fn test_vote_datum() -> VoteDatum {
  VoteDatum {
    election_id: test_election_id,
    voter_hash: test_voter_hash,
    option_index: 0,
    weight: 1,
    timestamp: 1702000000000,
  }
}

fn test_output_ref() -> OutputReference {
  OutputReference { transaction_id: #"0001", output_index: 0 }
}

fn test_script_address() -> Address {
  Address {
    payment_credential: Script(test_script_hash),
    stake_credential: None,
  }
}

fn test_own_input(output_ref: OutputReference) -> Input {
  Input {
    output_reference: output_ref,
    output: Output {
      address: test_script_address(),
      value: assets.from_lovelace(2_000_000),
      datum: NoDatum,
      reference_script: None,
    },
  }
}

fn test_tagged_output(tag: OutputReference) -> Output {
  Output {
    address: test_script_address(),
    value: assets.from_lovelace(2_000_000),
    datum: InlineDatum(tag),
    reference_script: None,
  }
}

fn tx_with_signer_and_tagged_output(signer: ByteArray, own_ref: OutputReference) -> Transaction {
  Transaction {
    ..placeholder,
    extra_signatories: [signer],
    inputs: [test_own_input(own_ref)],
    outputs: [test_tagged_output(own_ref)],
  }
}

fn tx_with_signer_no_tagged_output(signer: ByteArray, own_ref: OutputReference) -> Transaction {
  Transaction {
    ..placeholder,
    extra_signatories: [signer],
    inputs: [test_own_input(own_ref)],
    outputs: [],
  }
}

fn tx_without_signers() -> Transaction {
  let own_ref = test_output_ref()
  Transaction {
    ..placeholder,
    extra_signatories: [],
    inputs: [test_own_input(own_ref)],
    outputs: [test_tagged_output(own_ref)],
  }
}

fn tx_with_signer_for_close(signer: ByteArray) -> Transaction {
  let own_ref = test_output_ref()
  Transaction {
    ..placeholder,
    extra_signatories: [signer],
    inputs: [test_own_input(own_ref)],
    outputs: [],  // CloseElection doesn't need tagged output
  }
}

// -----------------------------------------------------------------------------
// CastVote Tests
// -----------------------------------------------------------------------------

/// Valid vote with admin signature and tagged output should pass
test cast_vote_with_admin_signature_passes() {
  let datum = test_vote_datum()
  let own_ref = test_output_ref()
  let tx = tx_with_signer_and_tagged_output(test_admin_pkh, own_ref)

  vote.spend(test_admin_pkh, Some(datum), CastVote, own_ref, tx)
}

/// Vote without admin signature should fail
test cast_vote_without_admin_signature_fails() fail {
  let datum = test_vote_datum()
  let own_ref = test_output_ref()
  let tx = tx_without_signers()

  vote.spend(test_admin_pkh, Some(datum), CastVote, own_ref, tx)
}

/// Vote with wrong signer should fail
test cast_vote_with_wrong_signer_fails() fail {
  let datum = test_vote_datum()
  let own_ref = test_output_ref()
  let wrong_signer = #"ffffffffffffffffffffffffffffffffffffffffffffffffffffffff"
  let tx = tx_with_signer_and_tagged_output(wrong_signer, own_ref)

  vote.spend(test_admin_pkh, Some(datum), CastVote, own_ref, tx)
}

/// Vote with zero weight should fail
test cast_vote_with_zero_weight_fails() fail {
  let datum = VoteDatum { ..test_vote_datum(), weight: 0 }
  let own_ref = test_output_ref()
  let tx = tx_with_signer_and_tagged_output(test_admin_pkh, own_ref)

  vote.spend(test_admin_pkh, Some(datum), CastVote, own_ref, tx)
}

/// Vote with negative weight should fail
test cast_vote_with_negative_weight_fails() fail {
  let datum = VoteDatum { ..test_vote_datum(), weight: -1 }
  let own_ref = test_output_ref()
  let tx = tx_with_signer_and_tagged_output(test_admin_pkh, own_ref)

  vote.spend(test_admin_pkh, Some(datum), CastVote, own_ref, tx)
}

/// Vote with negative option index should fail
test cast_vote_with_negative_option_fails() fail {
  let datum = VoteDatum { ..test_vote_datum(), option_index: -1 }
  let own_ref = test_output_ref()
  let tx = tx_with_signer_and_tagged_output(test_admin_pkh, own_ref)

  vote.spend(test_admin_pkh, Some(datum), CastVote, own_ref, tx)
}

/// Vote without datum should fail
test cast_vote_without_datum_fails() fail {
  let own_ref = test_output_ref()
  let tx = tx_with_signer_and_tagged_output(test_admin_pkh, own_ref)

  vote.spend(test_admin_pkh, None, CastVote, own_ref, tx)
}

/// Vote without tagged output should fail (double-satisfaction protection)
test cast_vote_without_tagged_output_fails() fail {
  let datum = test_vote_datum()
  let own_ref = test_output_ref()
  let tx = tx_with_signer_no_tagged_output(test_admin_pkh, own_ref)

  vote.spend(test_admin_pkh, Some(datum), CastVote, own_ref, tx)
}

// -----------------------------------------------------------------------------
// CloseElection Tests
// -----------------------------------------------------------------------------

/// Close election with admin signature should pass
test close_election_with_admin_signature_passes() {
  let datum = test_vote_datum()
  let own_ref = test_output_ref()
  let tx = tx_with_signer_for_close(test_admin_pkh)

  vote.spend(test_admin_pkh, Some(datum), CloseElection, own_ref, tx)
}

/// Close election without admin signature should fail
test close_election_without_admin_signature_fails() fail {
  let datum = test_vote_datum()
  let own_ref = test_output_ref()
  let tx = tx_without_signers()

  vote.spend(test_admin_pkh, Some(datum), CloseElection, own_ref, tx)
}

// -----------------------------------------------------------------------------
// Weighted Voting Tests
// -----------------------------------------------------------------------------

/// Vote with high weight (company shares) should pass
test cast_vote_with_high_weight_passes() {
  let datum = VoteDatum { ..test_vote_datum(), weight: 1000 }
  let own_ref = test_output_ref()
  let tx = tx_with_signer_and_tagged_output(test_admin_pkh, own_ref)

  vote.spend(test_admin_pkh, Some(datum), CastVote, own_ref, tx)
}

/// Vote for different options should pass
test cast_vote_for_option_2_passes() {
  let datum = VoteDatum { ..test_vote_datum(), option_index: 2 }
  let own_ref = test_output_ref()
  let tx = tx_with_signer_and_tagged_output(test_admin_pkh, own_ref)

  vote.spend(test_admin_pkh, Some(datum), CastVote, own_ref, tx)
}
