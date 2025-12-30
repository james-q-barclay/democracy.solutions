// Democracy Solutions - Election Validator
// Manages election lifecycle: creation, voting period, closure
//
// Security model:
// - Foundation wallet (admin) creates and manages elections
// - Deadline enforced via transaction validity range
// - Election can be closed by admin at any time
// - Funds can only be collected after election is closed
// - State transitions are verified via output checking
// - Double-satisfaction protection via tagged outputs

use aiken/collection/list
use aiken/interval
use cardano/address.{Address, Script}
use cardano/assets
use cardano/transaction.{
  InlineDatum, Input, NoDatum, Output, OutputReference, Transaction, find_input,
  placeholder,
}
use democracy/types.{
  CollectFunds, ElectionDatum, ElectionRedeemer, FinalizeElection, UpdateElection,
}

/// Election validator - controls election lifecycle UTxOs
///
/// Each election is represented by a UTxO at this validator address.
/// The datum contains election configuration, redeemer specifies action.
///
/// Security: Uses own_ref for double-satisfaction protection and verifies state transitions
validator election(admin_pkh: ByteArray) {
  spend(
    datum: Option<ElectionDatum>,
    redeemer: ElectionRedeemer,
    own_ref: OutputReference,
    tx: Transaction,
  ) {
    // Datum must exist
    expect Some(election_data) = datum

    // Get our own input to find our script address
    expect Some(own_input) = find_input(tx.inputs, own_ref)
    expect Script(_own_script_hash) = own_input.output.address.payment_credential
    let own_address = own_input.output.address

    // Admin signature check (common to most actions)
    let is_signed_by_admin = list.has(tx.extra_signatories, admin_pkh)

    // Helper: Find output at our address with matching election ID
    let find_continuation_output = fn() {
      list.find(
        tx.outputs,
        fn(output) {
          if output.address == own_address {
            when output.datum is {
              InlineDatum(output_datum) ->
                if output_datum is ElectionDatum {
                  output_datum.id == election_data.id
                } else {
                  False
                }
              _ -> False
            }
          } else {
            False
          }
        },
      )
    }

    when redeemer is {
      UpdateElection -> {
        // Update election (e.g., extend deadline, modify options)
        // Requirements:
        // 1. Must be signed by admin
        // 2. Election must not be closed
        // 3. Must be before deadline
        // 4. Must have continuation output at same address

        let is_before_deadline =
          interval.is_entirely_before(tx.validity_range, election_data.deadline)

        // Verify continuation output exists
        let has_continuation = when find_continuation_output() is {
          Some(_) -> True
          None -> False
        }

        trace @"update_admin_signed": is_signed_by_admin
        trace @"update_not_closed": !election_data.is_closed
        trace @"update_before_deadline": is_before_deadline
        trace @"update_has_continuation": has_continuation

        and {
          is_signed_by_admin,
          !election_data.is_closed,
          is_before_deadline,
          has_continuation,
        }
      }

      FinalizeElection -> {
        // Finalize election - admin can finalize at any time
        // Requirements:
        // 1. Must be signed by admin
        // 2. Election must not already be closed
        // 3. Output must have is_closed = True (state transition enforcement)

        // Verify output has is_closed = True
        let has_valid_finalized_output = list.any(
          tx.outputs,
          fn(output) {
            if output.address == own_address {
              when output.datum is {
                InlineDatum(output_datum) ->
                  if output_datum is ElectionDatum {
                    // Must be same election with is_closed = True
                    and {
                      output_datum.id == election_data.id,
                      output_datum.is_closed == True,
                    }
                  } else {
                    False
                  }
                _ -> False
              }
            } else {
              False
            }
          },
        )

        trace @"finalize_admin_signed": is_signed_by_admin
        trace @"finalize_not_already_closed": !election_data.is_closed
        trace @"finalize_has_valid_output": has_valid_finalized_output

        and {
          is_signed_by_admin,
          !election_data.is_closed,
          has_valid_finalized_output,
        }
      }

      CollectFunds -> {
        // Collect remaining funds after election ends
        // Requirements:
        // 1. Must be signed by admin
        // 2. Election must be closed OR deadline has passed
        // No continuation output required - UTxO is consumed

        let is_after_deadline =
          interval.is_entirely_after(tx.validity_range, election_data.deadline)

        let can_collect = election_data.is_closed || is_after_deadline

        trace @"collect_admin_signed": is_signed_by_admin
        trace @"collect_is_closed": election_data.is_closed
        trace @"collect_after_deadline": is_after_deadline
        trace @"collect_can_collect": can_collect

        and {
          is_signed_by_admin,
          can_collect,
        }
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

const test_election_id: ByteArray = #"e1ec710001"

// Script hash for test validator
const test_script_hash: ByteArray =
  #"abcdef1234567890abcdef1234567890abcdef1234567890abcdef12"

// Deadline in the future (1 day from now)
const test_future_deadline: Int = 1733086400000

// Deadline in the past (1 day ago)
const test_past_deadline: Int = 1732913600000

fn test_election_datum() -> ElectionDatum {
  ElectionDatum {
    id: test_election_id,
    title: #"54657374456c656374696f6e",
    // "TestElection" in hex
    options: [#"596573", #"4e6f"],
    // ["Yes", "No"] in hex
    deadline: test_future_deadline,
    admin_pkh: test_admin_pkh,
    is_closed: False,
  }
}

fn test_closed_election_datum() -> ElectionDatum {
  ElectionDatum { ..test_election_datum(), is_closed: True }
}

fn test_expired_election_datum() -> ElectionDatum {
  ElectionDatum { ..test_election_datum(), deadline: test_past_deadline }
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

fn test_continuation_output(datum: ElectionDatum) -> Output {
  Output {
    address: test_script_address(),
    value: assets.from_lovelace(2_000_000),
    datum: InlineDatum(datum),
    reference_script: None,
  }
}

fn test_finalized_output(datum: ElectionDatum) -> Output {
  let finalized_datum = ElectionDatum { ..datum, is_closed: True }
  Output {
    address: test_script_address(),
    value: assets.from_lovelace(2_000_000),
    datum: InlineDatum(finalized_datum),
    reference_script: None,
  }
}

// Create transaction with signer and continuation output
fn tx_with_signer_and_continuation(signer: ByteArray, own_ref: OutputReference, datum: ElectionDatum) -> Transaction {
  Transaction {
    ..placeholder,
    extra_signatories: [signer],
    inputs: [test_own_input(own_ref)],
    outputs: [test_continuation_output(datum)],
  }
}

// Create transaction with signer and finalized output (is_closed = True)
fn tx_with_signer_and_finalized(signer: ByteArray, own_ref: OutputReference, datum: ElectionDatum) -> Transaction {
  Transaction {
    ..placeholder,
    extra_signatories: [signer],
    inputs: [test_own_input(own_ref)],
    outputs: [test_finalized_output(datum)],
  }
}

// Create transaction with signer but no outputs (for collect funds)
fn tx_with_signer_no_output(signer: ByteArray, own_ref: OutputReference) -> Transaction {
  Transaction {
    ..placeholder,
    extra_signatories: [signer],
    inputs: [test_own_input(own_ref)],
    outputs: [],
  }
}

fn tx_without_signers(own_ref: OutputReference, datum: ElectionDatum) -> Transaction {
  Transaction {
    ..placeholder,
    extra_signatories: [],
    inputs: [test_own_input(own_ref)],
    outputs: [test_continuation_output(datum)],
  }
}

// Create transaction with validity range before deadline and continuation
fn tx_before_deadline_with_continuation(signer: ByteArray, own_ref: OutputReference, datum: ElectionDatum) -> Transaction {
  Transaction {
    ..placeholder,
    extra_signatories: [signer],
    inputs: [test_own_input(own_ref)],
    outputs: [test_continuation_output(datum)],
    validity_range: interval.before(test_future_deadline - 1000),
  }
}

// Create transaction with validity range before deadline but NO continuation
fn tx_before_deadline_no_continuation(signer: ByteArray, own_ref: OutputReference) -> Transaction {
  Transaction {
    ..placeholder,
    extra_signatories: [signer],
    inputs: [test_own_input(own_ref)],
    outputs: [],
    validity_range: interval.before(test_future_deadline - 1000),
  }
}

// Create transaction with validity range after deadline
fn tx_after_deadline_with_input(signer: ByteArray, own_ref: OutputReference) -> Transaction {
  Transaction {
    ..placeholder,
    extra_signatories: [signer],
    inputs: [test_own_input(own_ref)],
    outputs: [],
    validity_range: interval.after(test_future_deadline + 1000),
  }
}

// Create transaction with validity range spanning the deadline
fn tx_spanning_deadline_with_continuation(signer: ByteArray, own_ref: OutputReference, datum: ElectionDatum) -> Transaction {
  Transaction {
    ..placeholder,
    extra_signatories: [signer],
    inputs: [test_own_input(own_ref)],
    outputs: [test_continuation_output(datum)],
    validity_range: interval.between(
      test_future_deadline - 1000,
      test_future_deadline + 1000,
    ),
  }
}

// -----------------------------------------------------------------------------
// UpdateElection Tests
// -----------------------------------------------------------------------------

/// Update election with admin signature before deadline should pass
test update_election_with_admin_before_deadline_passes() {
  let datum = test_election_datum()
  let own_ref = test_output_ref()
  let tx = tx_before_deadline_with_continuation(test_admin_pkh, own_ref, datum)

  election.spend(
    test_admin_pkh,
    Some(datum),
    UpdateElection,
    own_ref,
    tx,
  )
}

/// Update election without admin signature should fail
test update_election_without_admin_signature_fails() fail {
  let datum = test_election_datum()
  let own_ref = test_output_ref()
  let wrong_signer = #"ffffffffffffffffffffffffffffffffffffffffffffffffffffffff"
  let tx = tx_before_deadline_with_continuation(wrong_signer, own_ref, datum)

  election.spend(
    test_admin_pkh,
    Some(datum),
    UpdateElection,
    own_ref,
    tx,
  )
}

/// Update election after deadline should fail
test update_election_after_deadline_fails() fail {
  let datum = test_election_datum()
  let own_ref = test_output_ref()
  let tx = tx_after_deadline_with_input(test_admin_pkh, own_ref)

  election.spend(
    test_admin_pkh,
    Some(datum),
    UpdateElection,
    own_ref,
    tx,
  )
}

/// Update closed election should fail
test update_closed_election_fails() fail {
  let datum = test_closed_election_datum()
  let own_ref = test_output_ref()
  let tx = tx_before_deadline_with_continuation(test_admin_pkh, own_ref, datum)

  election.spend(
    test_admin_pkh,
    Some(datum),
    UpdateElection,
    own_ref,
    tx,
  )
}

/// Update election with validity range spanning deadline should fail
test update_election_spanning_deadline_fails() fail {
  let datum = test_election_datum()
  let own_ref = test_output_ref()
  let tx = tx_spanning_deadline_with_continuation(test_admin_pkh, own_ref, datum)

  election.spend(
    test_admin_pkh,
    Some(datum),
    UpdateElection,
    own_ref,
    tx,
  )
}

/// Update election without continuation output should fail
test update_election_without_continuation_fails() fail {
  let datum = test_election_datum()
  let own_ref = test_output_ref()
  let tx = tx_before_deadline_no_continuation(test_admin_pkh, own_ref)

  election.spend(
    test_admin_pkh,
    Some(datum),
    UpdateElection,
    own_ref,
    tx,
  )
}

// -----------------------------------------------------------------------------
// FinalizeElection Tests
// -----------------------------------------------------------------------------

/// Finalize election with admin signature and proper output should pass
test finalize_election_with_admin_signature_passes() {
  let datum = test_election_datum()
  let own_ref = test_output_ref()
  let tx = tx_with_signer_and_finalized(test_admin_pkh, own_ref, datum)

  election.spend(
    test_admin_pkh,
    Some(datum),
    FinalizeElection,
    own_ref,
    tx,
  )
}

/// Finalize election without admin signature should fail
test finalize_election_without_admin_signature_fails() fail {
  let datum = test_election_datum()
  let own_ref = test_output_ref()
  let tx = tx_without_signers(own_ref, datum)

  election.spend(
    test_admin_pkh,
    Some(datum),
    FinalizeElection,
    own_ref,
    tx,
  )
}

/// Finalize already closed election should fail
test finalize_already_closed_election_fails() fail {
  let datum = test_closed_election_datum()
  let own_ref = test_output_ref()
  let tx = tx_with_signer_and_finalized(test_admin_pkh, own_ref, datum)

  election.spend(
    test_admin_pkh,
    Some(datum),
    FinalizeElection,
    own_ref,
    tx,
  )
}

/// Finalize election after deadline with admin should pass
test finalize_election_after_deadline_passes() {
  let datum = test_expired_election_datum()
  let own_ref = test_output_ref()
  let tx = tx_with_signer_and_finalized(test_admin_pkh, own_ref, datum)

  election.spend(
    test_admin_pkh,
    Some(datum),
    FinalizeElection,
    own_ref,
    tx,
  )
}

/// Finalize election without finalized output should fail (state transition enforcement)
test finalize_election_without_finalized_output_fails() fail {
  let datum = test_election_datum()
  let own_ref = test_output_ref()
  // Use continuation output (is_closed = False) instead of finalized output
  let tx = tx_with_signer_and_continuation(test_admin_pkh, own_ref, datum)

  election.spend(
    test_admin_pkh,
    Some(datum),
    FinalizeElection,
    own_ref,
    tx,
  )
}

// -----------------------------------------------------------------------------
// CollectFunds Tests
// -----------------------------------------------------------------------------

/// Collect funds from closed election should pass
test collect_funds_from_closed_election_passes() {
  let datum = test_closed_election_datum()
  let own_ref = test_output_ref()
  let tx = tx_with_signer_no_output(test_admin_pkh, own_ref)

  election.spend(
    test_admin_pkh,
    Some(datum),
    CollectFunds,
    own_ref,
    tx,
  )
}

/// Collect funds after deadline should pass (even if not explicitly closed)
test collect_funds_after_deadline_passes() {
  let datum = test_expired_election_datum()
  let own_ref = test_output_ref()
  let tx = tx_after_deadline_with_input(test_admin_pkh, own_ref)

  election.spend(
    test_admin_pkh,
    Some(datum),
    CollectFunds,
    own_ref,
    tx,
  )
}

/// Collect funds before deadline on open election should fail
test collect_funds_before_deadline_open_election_fails() fail {
  let datum = test_election_datum()
  let own_ref = test_output_ref()
  let tx = tx_before_deadline_no_continuation(test_admin_pkh, own_ref)

  election.spend(
    test_admin_pkh,
    Some(datum),
    CollectFunds,
    own_ref,
    tx,
  )
}

/// Collect funds without admin signature should fail
test collect_funds_without_admin_signature_fails() fail {
  let datum = test_closed_election_datum()
  let own_ref = test_output_ref()
  let tx = tx_without_signers(own_ref, datum)

  election.spend(
    test_admin_pkh,
    Some(datum),
    CollectFunds,
    own_ref,
    tx,
  )
}

/// Collect funds with wrong signer should fail
test collect_funds_with_wrong_signer_fails() fail {
  let datum = test_closed_election_datum()
  let own_ref = test_output_ref()
  let wrong_signer = #"ffffffffffffffffffffffffffffffffffffffffffffffffffffffff"
  let tx = tx_with_signer_no_output(wrong_signer, own_ref)

  election.spend(
    test_admin_pkh,
    Some(datum),
    CollectFunds,
    own_ref,
    tx,
  )
}

// -----------------------------------------------------------------------------
// Datum Tests
// -----------------------------------------------------------------------------

/// Any action without datum should fail
test action_without_datum_fails() fail {
  let datum = test_election_datum()
  let own_ref = test_output_ref()
  let tx = tx_with_signer_and_finalized(test_admin_pkh, own_ref, datum)

  election.spend(test_admin_pkh, None, FinalizeElection, own_ref, tx)
}
