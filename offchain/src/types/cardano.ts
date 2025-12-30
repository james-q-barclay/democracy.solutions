// Cardano type definitions for Democracy Solutions
// Mirrors Aiken types from contracts/lib/democracy/types.ak
// Used by Lucid Evolution for datum/redeemer encoding

import { Data } from "@lucid-evolution/plutus";

// ============================================================================
// VoteDatum - stored with each vote UTxO
// ============================================================================

export const VoteDatumSchema = Data.Object({
  election_id: Data.Bytes(),      // Unique election identifier
  voter_hash: Data.Bytes(),       // SHA-256 hash of personnummer
  option_index: Data.Integer(),   // Index of chosen option (0-indexed)
  weight: Data.Integer(),         // Vote weight (1 for associations, shares for companies)
  timestamp: Data.Integer(),      // POSIX timestamp in milliseconds
});

export type VoteDatum = Data.Static<typeof VoteDatumSchema>;

// ============================================================================
// VoteRedeemer - actions for vote validator
// ============================================================================

export const VoteRedeemerSchema = Data.Enum([
  Data.Literal("CastVote"),       // Index 0: Cast a new vote
  Data.Literal("CloseElection"),  // Index 1: Admin closes election
]);

export type VoteRedeemer = Data.Static<typeof VoteRedeemerSchema>;

// ============================================================================
// ElectionDatum - stored with election configuration UTxO
// ============================================================================

export const ElectionDatumSchema = Data.Object({
  id: Data.Bytes(),               // Unique election identifier
  title: Data.Bytes(),            // Election title
  options: Data.Array(Data.Bytes()), // List of voting options
  deadline: Data.Integer(),       // POSIX timestamp in milliseconds
  admin_pkh: Data.Bytes(),        // Foundation admin public key hash
  is_closed: Data.Boolean(),      // Whether election is closed
});

export type ElectionDatum = Data.Static<typeof ElectionDatumSchema>;

// ============================================================================
// ElectionRedeemer - actions for election validator
// ============================================================================

export const ElectionRedeemerSchema = Data.Enum([
  Data.Literal("UpdateElection"),   // Index 0: Update election state
  Data.Literal("FinalizeElection"), // Index 1: Mark as closed
  Data.Literal("CollectFunds"),     // Index 2: Collect after close/deadline
]);

export type ElectionRedeemer = Data.Static<typeof ElectionRedeemerSchema>;

// ============================================================================
// Constants
// ============================================================================

export const MIN_UTXO_LOVELACE = 2_000_000n;

// ============================================================================
// Helper functions
// ============================================================================

/**
 * Convert a string to hex-encoded bytes (for ByteArray fields)
 */
export function stringToHex(str: string): string {
  return new TextEncoder()
    .encode(str)
    .reduce((hex, byte) => hex + byte.toString(16).padStart(2, "0"), "");
}

/**
 * Convert hex-encoded bytes back to string
 */
export function hexToString(hex: string): string {
  const bytes = new Uint8Array(hex.match(/.{1,2}/g)?.map((byte) => parseInt(byte, 16)) ?? []);
  return new TextDecoder().decode(bytes);
}

/**
 * Create a VoteDatum for transaction building
 */
export function createVoteDatum(params: {
  electionId: string;
  voterHash: string;
  optionIndex: number;
  weight: number;
  timestamp?: number;
}): VoteDatum {
  return {
    election_id: params.electionId,
    voter_hash: params.voterHash,
    option_index: BigInt(params.optionIndex),
    weight: BigInt(params.weight),
    timestamp: BigInt(params.timestamp ?? Date.now()),
  };
}

/**
 * Encode VoteDatum to CBOR hex for inline datum
 */
export function encodeVoteDatum(datum: VoteDatum): string {
  return Data.to(datum, VoteDatumSchema as unknown as VoteDatum);
}

/**
 * Decode VoteDatum from CBOR hex
 */
export function decodeVoteDatum(cbor: string): VoteDatum {
  return Data.from<VoteDatum>(cbor, VoteDatumSchema as unknown as VoteDatum);
}

/**
 * Encode VoteRedeemer to CBOR hex
 */
export function encodeVoteRedeemer(action: VoteRedeemer): string {
  return Data.to(action, VoteRedeemerSchema as unknown as VoteRedeemer);
}
