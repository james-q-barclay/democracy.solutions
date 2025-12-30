// Democracy Solutions - Hello World Tracer Bullet
// Purpose: Prove Aiken toolchain works end-to-end

use cardano/transaction.{OutputReference, Transaction, placeholder}
use democracy/types.{HelloDatum, HelloRedeemer}

/// Hello World validator - accepts if message equals "Hello, World!"
validator hello {
  spend(
    datum: Option<HelloDatum>,
    redeemer: HelloRedeemer,
    _self: OutputReference,
    _tx: Transaction,
  ) -> Bool {
    // Trace the message for debugging
    trace @"redeemer msg": redeemer.msg

    // Check message is correct
    let is_hello = redeemer.msg == "Hello, World!"
    trace @"is_hello": is_hello

    // Datum must exist (good practice)
    expect Some(_d) = datum

    is_hello
  }
}

// ============================================================================
// TESTS
// ============================================================================

/// Test that valid "Hello, World!" message passes
test hello_world_passes() {
  let datum = HelloDatum {
    owner: #"00000000000000000000000000000000000000000000000000000000",
  }

  let redeemer = HelloRedeemer { msg: "Hello, World!" }

  let placeholder_utxo = OutputReference {
    transaction_id: "",
    output_index: 0,
  }

  hello.spend(Some(datum), redeemer, placeholder_utxo, placeholder)
}

/// Test that wrong message fails
test wrong_message_fails() fail {
  let datum = HelloDatum {
    owner: #"00000000000000000000000000000000000000000000000000000000",
  }

  let redeemer = HelloRedeemer { msg: "Wrong message" }

  let placeholder_utxo = OutputReference {
    transaction_id: "",
    output_index: 0,
  }

  hello.spend(Some(datum), redeemer, placeholder_utxo, placeholder)
}

/// Test that missing datum fails
test missing_datum_fails() fail {
  let redeemer = HelloRedeemer { msg: "Hello, World!" }

  let placeholder_utxo = OutputReference {
    transaction_id: "",
    output_index: 0,
  }

  hello.spend(None, redeemer, placeholder_utxo, placeholder)
}
