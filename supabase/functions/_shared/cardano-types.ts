// Cardano type definitions for Democracy Solutions
// Mirrors Aiken types from contracts/lib/democracy/types.ak
// Used by Lucid Evolution for datum/redeemer encoding
//
// Updated 2025-12-26: Migrated to Lucid Evolution for Conway era support

import { Data } from "npm:@lucid-evolution/lucid@0.4.29";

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
export const VoteDatum = VoteDatumSchema as unknown as VoteDatum;

// ============================================================================
// VoteRedeemer - actions for vote validator
// ============================================================================

export const VoteRedeemerSchema = Data.Enum([
  Data.Literal("CastVote"),       // Index 0: Cast a new vote
  Data.Literal("CloseElection"),  // Index 1: Admin closes election
]);

export type VoteRedeemer = Data.Static<typeof VoteRedeemerSchema>;
export const VoteRedeemer = VoteRedeemerSchema as unknown as VoteRedeemer;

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
export const ElectionDatum = ElectionDatumSchema as unknown as ElectionDatum;

// ============================================================================
// ElectionRedeemer - actions for election validator
// ============================================================================

export const ElectionRedeemerSchema = Data.Enum([
  Data.Literal("UpdateElection"),   // Index 0: Update election state
  Data.Literal("FinalizeElection"), // Index 1: Mark as closed
  Data.Literal("CollectFunds"),     // Index 2: Collect after close/deadline
]);

export type ElectionRedeemer = Data.Static<typeof ElectionRedeemerSchema>;
export const ElectionRedeemer = ElectionRedeemerSchema as unknown as ElectionRedeemer;

// ============================================================================
// Validator hashes from plutus.json (parameterized - need admin_pkh)
// ============================================================================

export const VALIDATOR_HASHES = {
  // These are the base hashes BEFORE parameterization
  // Actual script hashes depend on admin_pkh parameter
  vote: {
    compiledCodeHex: "59029b010100229800aba4aba2aba1aba0aab9faab9eaab9dab9a9bae00248888888896600264653001300900198049805000cdc3a400530090024888966002600460126ea800e2653001300e00198071807800cdc3a400091119912cc004c00c0062b3001301037540150028b20228acc004c0200062b3001301037540150028b20228b201c40382b30013001300d37540051332259800980198079baa0018acc004c020c03cdd5180998081baa3013301037546026602860206ea8c04cc040dd5000c4cc8966002600a60226ea8032264b3001330023758600660266ea80280422b30013371090001bad30163017301730173013375400b15980099b8948000dd6980098099baa005899198008009bac30023014375401644b30010018a508acc004c96600266e1d200430153754003133225980080145660026016602e6ea800a264b300100180144c966002003003801c00e0071332259800800c016264b3001001803401a00d132598009811001c4cdd7804009c01d01f1bad0018032044301f00140746eb8004c07800901f180e000a034301837540050014059001800c00600280e8c064c058dd50008a508a5040506006602a6ea8c060006294626600400460320028099016452820228a50404514a080888c058c05cc05c0062660026eb0c008c048dd5004807a02023014301530153015301530153015301530150012232330010010032259800800c528456600266e3cdd7180b800801c528c4cc008008c060005012202a8b201c8b201c3011300e375400464660020026eb0c048c03cdd5003112cc004006298103d87a80008992cc004cdd7980a18089baa001006899ba548000cc04c0052f5c11330030033015002403c6026002808a2c8060c034dd50040c028dd5001c590080c024004c010dd5005452689b2b200401",
    hash: "1d06c46d0f67d1ac73fbe26ba65312707948d7f48582292a8fab845e",
  },
  election: {
    compiledCodeHex: "590585010100229800aba4aba2aba1aba0aab9faab9eaab9dab9a9bae00248888888896600264653001300900198049805000cdc3a400530090024888966002600460126ea800e33001300a3754007370e90024dc3a40013009375400891111991192cc004c0140122b3001301137540170018b20248acc004c0240122b3001301137540170018b20248acc004c0180122b3001301137540170018b20248b201e403c80785660026008601e6ea80062646644b300130073012375400513322598009806980a1baa3018301537546030602a6ea8c004c054dd50014660026030602a6ea8c004c054dd50014c8cc004004dd6180c980d180d180d180d180d180d180d180d180b1baa00d2259800800c528456600266e3cdd7180d00080a4528c4cc008008c06c00501520309112cc004c030c05cdd5001c4c9660020030028992cc004006007003801c00e26644b3001001802c4c966002003006803401a00d1332259800800c022264b3001001804c02626644b3001001805c4c96600200300c806403226644b300100180744c96600200300f807c03e01f1332259800800c046264b30010018992cc004c0a80062b30013371290021814800c04e264b3001302f00489919800800806112cc00400602f13259800800c05e02f01780bc4c8cc010010c0cc00cdd7000a066303000140b901440b06044605200281420268158dd5000c04a025012809205c302b00140a46eb8004c0a800902b1814000a04c375a002604e00500c40a0604a0028118dd6000981200140260128128c0880050201bae00130210024088603e00280e8dd7000980f001203e301c001406860306ea800e00280b2460326034603400323019301a301a301a301a301a0019180c980d180d180d000c8c064c068c068c068c068c068c068c06800660286ea803d22222222598009808800c56600200f159800cc004c054c070dd51802180e9baa00ba50a51406d1598009919912cc004c060c07cdd500144c966002603260406ea8c034c084dd5180698109baa004899b88001002899b89001002407c6eb4c08cc080dd50014528203c3021301e37546014603c6ea8004dd69802180f1baa00c3002301d37540291598009808980e1baa3300d3758600a603a6ea805096600266ebcc084c078dd5000804c4c9660026028603c6ea800626644b30010028cc00400a266e3cdd7181218109baa002375c604860426ea803e0028052003001800c0050261811180f9baa00114a114a080e8c018c078dd5000c52820388a518a50406d14a080da294101b452820368acc004c0540062b30010078acc0066002602a60386ea8c010c074dd5005d28528a036899198008009bac3006301e375402a44b30010018a508acc004c96600266ebcc08cc080dd5000805c4c966002602c60406ea800626644b30010028cc00400a2b30013371e6eb8c098c08cdd50011bae302630233754023159800980d98111baa300a3023375400514a319800a51a50a514084810a2941021400500c4006003001800a0503024302137540022942294101f180418101baa0018a504078604400314a3133002002302300140748102294101b452820368acc00401e2b30013015301c37546008603a6ea802e29462646644b30013018301f375400513259800980c98101baa300d30213754604860426ea8012266e20008006266e2400800501f1bad30233020375400514a080f0c084c078dd51810980f1baa001375a6008603c6ea8030c008c074dd500a20368a50406c80d901b22c8098c058c04cdd50011180b980c000c59011198009bac301430113754010466ebcc054c048dd5000802180a18089baa0022232330010010032259800800c5300103d87a80008992cc004c010006266e952000330170014bd7044cc00c00cc064009013180b800a02a8b201c3011004301130120044590080c024004c010dd5005452689b2b20041",
    hash: "bc698da05fccf4ce3b576c6934be74307bce6970d41c6d4d390a17f5",
  },
  hello: {
    compiledCodeHex: "58ae01010029800aba2aba1aab9faab9eaab9dab9a48888896600264653001300700198039804000cc01c0092225980099b8748008c01cdd500144c8c96600266e1d20003009375400b13232598009807801456600266e1d2000300b3754601c601e00913371e6eb8c038c030dd5003a450d48656c6c6f2c20576f726c6421008b20148b201a375c601a00260146ea80162c8040c02c004c020dd50014590060c01c004c00cdd5003c52689b2b200201",
    hash: "578ced338621c854275e327a47ab274c8fdcaa64f5515ecfba6a4a57",
  },
} as const;

// ============================================================================
// Helper functions for datum/redeemer encoding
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
  return Data.to(datum, VoteDatumSchema);
}

/**
 * Encode VoteRedeemer to CBOR hex
 */
export function encodeVoteRedeemer(action: "CastVote" | "CloseElection"): string {
  return Data.to(action, VoteRedeemerSchema);
}

/**
 * Create an ElectionDatum for transaction building
 */
export function createElectionDatum(params: {
  id: string;
  title: string;
  options: string[];
  deadline: number;
  adminPkh: string;
  isClosed?: boolean;
}): ElectionDatum {
  return {
    id: params.id,
    title: stringToHex(params.title),
    options: params.options.map(opt => stringToHex(opt)),
    deadline: BigInt(params.deadline),
    admin_pkh: params.adminPkh,
    is_closed: params.isClosed ?? false,
  };
}

/**
 * Encode ElectionDatum to CBOR hex for inline datum
 */
export function encodeElectionDatum(datum: ElectionDatum): string {
  return Data.to(datum, ElectionDatumSchema);
}

/**
 * Encode ElectionRedeemer to CBOR hex
 */
export function encodeElectionRedeemer(
  action: "UpdateElection" | "FinalizeElection" | "CollectFunds"
): string {
  return Data.to(action, ElectionRedeemerSchema);
}
