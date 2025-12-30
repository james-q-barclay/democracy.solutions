// Vote transaction builder
// Creates vote casting transactions using Lucid Evolution

import type { LucidEvolution, Script, TxSignBuilder } from "@lucid-evolution/lucid";
import { applyParamsToScript } from "@lucid-evolution/lucid";
import { Data } from "@lucid-evolution/plutus";
import { validatorToAddress } from "@lucid-evolution/utils";
import {
  VoteDatumSchema,
  VoteDatum,
  createVoteDatum,
  MIN_UTXO_LOVELACE,
} from "../types/cardano.js";

// Vote validator compiled code (from contracts/plutus.json)
// This is parameterized by admin_pkh
const VOTE_VALIDATOR_CODE = "59029b010100229800aba4aba2aba1aba0aab9faab9eaab9dab9a9bae00248888888896600264653001300900198049805000cdc3a400530090024888966002600460126ea800e2653001300e00198071807800cdc3a400091119912cc004c00c0062b3001301037540150028b20228acc004c0200062b3001301037540150028b20228b201c40382b30013001300d37540051332259800980198079baa0018acc004c020c03cdd5180998081baa3013301037546026602860206ea8c04cc040dd5000c4cc8966002600a60226ea8032264b3001330023758600660266ea80280422b30013371090001bad30163017301730173013375400b15980099b8948000dd6980098099baa005899198008009bac30023014375401644b30010018a508acc004c96600266e1d200430153754003133225980080145660026016602e6ea800a264b300100180144c966002003003801c00e0071332259800800c016264b3001001803401a00d132598009811001c4cdd7804009c01d01f1bad0018032044301f00140746eb8004c07800901f180e000a034301837540050014059001800c00600280e8c064c058dd50008a508a5040506006602a6ea8c060006294626600400460320028099016452820228a50404514a080888c058c05cc05c0062660026eb0c008c048dd5004807a02023014301530153015301530153015301530150012232330010010032259800800c528456600266e3cdd7180b800801c528c4cc008008c060005012202a8b201c8b201c3011300e375400464660020026eb0c048c03cdd5003112cc004006298103d87a80008992cc004cdd7980a18089baa001006899ba548000cc04c0052f5c11330030033015002403c6026002808a2c8060c034dd50040c028dd5001c590080c024004c010dd5005452689b2b200401";

/**
 * Network type for Cardano
 */
export type Network = "Mainnet" | "Preprod" | "Preview" | "Custom";

/**
 * Input parameters for casting a vote
 */
export interface CastVoteParams {
  /** Lucid instance with wallet selected */
  lucid: LucidEvolution;
  /** Hex-encoded election ID */
  electionId: string;
  /** SHA-256 hash of voter's personnummer (hex) */
  voterHash: string;
  /** Index of chosen option (0-indexed) */
  optionIndex: number;
  /** Vote weight (1 for associations, share count for companies) */
  weight: number;
  /** Admin public key hash (hex) for parameterizing validator */
  adminPkh: string;
  /** Network (defaults to Preprod) */
  network?: Network;
}

/**
 * Get the vote validator script parameterized with admin_pkh
 */
export function getVoteValidator(adminPkh: string): Script {
  const script = applyParamsToScript(VOTE_VALIDATOR_CODE, [adminPkh]);
  return {
    type: "PlutusV3",
    script: script,
  };
}

/**
 * Build a vote casting transaction
 * Creates a new UTxO at the vote validator address with VoteDatum
 */
export async function buildCastVoteTx(params: CastVoteParams): Promise<TxSignBuilder> {
  const { lucid, electionId, voterHash, optionIndex, weight, adminPkh, network } = params;

  // Get parameterized vote validator
  const voteValidator = getVoteValidator(adminPkh);
  const scriptAddress = validatorToAddress(network ?? "Preprod", voteValidator);

  // Create vote datum
  const datum = createVoteDatum({
    electionId,
    voterHash,
    optionIndex,
    weight,
  });

  // Encode datum for inline attachment
  const encodedDatum = Data.to(datum, VoteDatumSchema as unknown as VoteDatum);

  // Build transaction
  const tx = await lucid
    .newTx()
    .pay.ToContract(
      scriptAddress,
      { kind: "inline", value: encodedDatum },
      { lovelace: MIN_UTXO_LOVELACE }
    )
    .addSignerKey(adminPkh)
    .complete();

  return tx;
}

/**
 * Build and sign a vote casting transaction
 * Returns the signed transaction ready for submission
 */
export async function buildAndSignVoteTx(params: CastVoteParams): Promise<{
  txHash: string;
  txCbor: string;
}> {
  const txSignBuilder = await buildCastVoteTx(params);

  // Sign with the wallet selected in Lucid
  const signedTx = await txSignBuilder.sign.withWallet().complete();

  // Submit to network
  const txHash = await signedTx.submit();

  return {
    txHash,
    txCbor: signedTx.toCBOR(),
  };
}
