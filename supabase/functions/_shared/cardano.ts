// Cardano client factory for Edge Functions
// Uses Lucid Evolution for transaction building
// Connects to Kupmios (Kupo + Ogmios) for chain interaction
//
// Updated 2025-12-26: Migrated to Lucid Evolution for Conway era support

import {
  Lucid,
  Blockfrost,
  Kupmios,
  Data,
  applyParamsToScript,
  validatorToAddress,
  getAddressDetails,
  paymentCredentialOf,
  type LucidEvolution,
  type Network,
  type Script,
  type SpendingValidator,
} from "npm:@lucid-evolution/lucid@0.4.29";

import {
  VoteDatumSchema,
  ElectionDatumSchema,
  ElectionRedeemerSchema,
  VALIDATOR_HASHES,
  createVoteDatum,
  createElectionDatum,
  type VoteDatum,
  type ElectionDatum,
} from "./cardano-types.ts";

import { getFoundationWallet } from "./vault.ts";

// ============================================================================
// Configuration
// ============================================================================

// Default to Preprod since that's what Beast's Ogmios/Cardano node runs
const NETWORK: Network = (Deno.env.get("CARDANO_NETWORK") ?? "Preprod") as Network;
const MIN_LOVELACE = 2_000_000n; // Minimum ADA for UTxO

// Local node configuration (Kupmios = Kupo + Ogmios)
const KUPO_URL = Deno.env.get("KUPO_URL") ?? "http://cardano-preprod-kupo:1442";
// Ogmios v6+ uses HTTP transport (not WebSocket)
const OGMIOS_URL = Deno.env.get("OGMIOS_URL") ?? "http://cardano-preprod-ogmios:1337";

// Blockfrost fallback (if local node not available)
const BLOCKFROST_URL = Deno.env.get("BLOCKFROST_URL") ?? "https://cardano-preprod.blockfrost.io/api/v0";
const BLOCKFROST_KEY = Deno.env.get("BLOCKFROST_PROJECT_ID") ?? "";

// Use local node by default, set to "blockfrost" to use Blockfrost
const PROVIDER_MODE = Deno.env.get("CARDANO_PROVIDER") ?? "local";

// ============================================================================
// Lucid Initialization
// ============================================================================

let lucidInstance: LucidEvolution | null = null;

/**
 * Get or create Lucid instance
 * Uses local Kupmios (Kupo + Ogmios) by default, Blockfrost as fallback
 */
export async function getLucid(): Promise<LucidEvolution> {
  if (lucidInstance) {
    return lucidInstance;
  }

  if (PROVIDER_MODE === "local") {
    // Use local node via Kupmios
    lucidInstance = await Lucid(
      new Kupmios(KUPO_URL, OGMIOS_URL),
      NETWORK
    );
  } else {
    // Fallback to Blockfrost
    if (!BLOCKFROST_KEY) {
      throw new Error("Blockfrost API key not configured");
    }
    lucidInstance = await Lucid(
      new Blockfrost(BLOCKFROST_URL, BLOCKFROST_KEY),
      NETWORK
    );
  }

  return lucidInstance;
}

/**
 * Select foundation wallet from seed phrase stored in Vault
 */
export async function selectFoundationWallet(lucid: LucidEvolution): Promise<LucidEvolution> {
  const wallet = await getFoundationWallet();

  lucid.selectWallet.fromSeed(wallet.seedPhrase);
  return lucid;
}

// ============================================================================
// Validator Loading
// ============================================================================

/**
 * Apply admin_pkh parameter to vote validator script
 * Returns the parameterized script with correct hash
 */
export function getVoteValidator(adminPkh: string): SpendingValidator {
  const script = applyParamsToScript(
    VALIDATOR_HASHES.vote.compiledCodeHex,
    [adminPkh]
  );

  return {
    type: "PlutusV3",
    script: script,
  };
}

/**
 * Apply admin_pkh parameter to election validator script
 */
export function getElectionValidator(adminPkh: string): SpendingValidator {
  const script = applyParamsToScript(
    VALIDATOR_HASHES.election.compiledCodeHex,
    [adminPkh]
  );

  return {
    type: "PlutusV3",
    script: script,
  };
}

/**
 * Get the admin public key hash from foundation wallet
 */
export async function getAdminPkh(lucid: LucidEvolution): Promise<string> {
  const address = await lucid.wallet().address();
  const credential = paymentCredentialOf(address);
  return credential.hash;
}

// ============================================================================
// Transaction Building
// ============================================================================

export interface CastVoteParams {
  electionId: string;       // Hex-encoded election ID
  voterHash: string;        // SHA-256 hash of personnummer (hex)
  optionIndex: number;      // Which option (0-indexed)
  weight: number;           // Vote weight
}

/**
 * Build a vote casting transaction
 * Creates a new UTxO at the vote validator address with VoteDatum
 */
export async function buildCastVoteTx(params: CastVoteParams): Promise<{
  txHash: string;
  txCbor: string;
}> {
  const lucid = await getLucid();
  await selectFoundationWallet(lucid);

  // Get admin PKH from wallet
  const adminPkh = await getAdminPkh(lucid);

  // Get parameterized vote validator
  const voteValidator = getVoteValidator(adminPkh);

  // Derive validator address
  const network = lucid.config().network;
  const scriptAddress = validatorToAddress(network, voteValidator);

  // Create vote datum
  const datum = createVoteDatum({
    electionId: params.electionId,
    voterHash: params.voterHash,
    optionIndex: params.optionIndex,
    weight: params.weight,
  });

  // Encode datum for inline attachment
  const encodedDatum = Data.to(datum, VoteDatumSchema);

  // Build transaction using Lucid Evolution API
  const tx = await lucid
    .newTx()
    .pay.ToContract(
      scriptAddress,
      { kind: "inline", value: encodedDatum },
      { lovelace: MIN_LOVELACE }
    )
    .addSignerKey(adminPkh)
    .complete();

  // Sign with foundation wallet
  const signedTx = await tx.sign.withWallet().complete();

  // Submit to network
  const txHash = await signedTx.submit();

  return {
    txHash,
    txCbor: signedTx.toCBOR(),
  };
}

/**
 * Build a batch vote transaction with multiple vote outputs
 * More efficient than individual transactions for high-volume voting
 */
export async function buildBatchVoteTx(votes: CastVoteParams[]): Promise<{
  txHash: string;
  txCbor: string;
}> {
  if (votes.length === 0) {
    throw new Error("No votes to process");
  }

  const lucid = await getLucid();
  await selectFoundationWallet(lucid);

  // Get admin PKH from wallet
  const adminPkh = await getAdminPkh(lucid);

  // Get parameterized vote validator
  const voteValidator = getVoteValidator(adminPkh);

  // Derive validator address
  const network = lucid.config().network;
  const scriptAddress = validatorToAddress(network, voteValidator);

  // Start building transaction
  let tx = lucid.newTx();

  // Add each vote as a separate output
  for (const vote of votes) {
    const datum = createVoteDatum({
      electionId: vote.electionId,
      voterHash: vote.voterHash,
      optionIndex: vote.optionIndex,
      weight: vote.weight,
    });

    const encodedDatum = Data.to(datum, VoteDatumSchema);

    tx = tx.pay.ToContract(
      scriptAddress,
      { kind: "inline", value: encodedDatum },
      { lovelace: MIN_LOVELACE }
    );
  }

  // Add signer and complete
  const completedTx = await tx.addSignerKey(adminPkh).complete();

  // Sign with foundation wallet
  const signedTx = await completedTx.sign.withWallet().complete();

  // Submit to network
  const txHash = await signedTx.submit();

  console.log(`[Cardano] Batch TX submitted: ${txHash} (${votes.length} votes)`);

  return {
    txHash,
    txCbor: signedTx.toCBOR(),
  };
}

// ============================================================================
// Election Transactions (Phase 8 - Blockchain Native)
// ============================================================================

export interface CreateElectionParams {
  id: string;           // Hex-encoded election ID
  title: string;        // Election title
  options: string[];    // Voting options
  deadline: number;     // POSIX timestamp (ms)
}

/**
 * Create an election on-chain
 * Creates a new UTxO at the election validator address with ElectionDatum
 */
export async function buildCreateElectionTx(params: CreateElectionParams): Promise<{
  txHash: string;
  txCbor: string;
  scriptAddress: string;
}> {
  const lucid = await getLucid();
  await selectFoundationWallet(lucid);

  // Get admin PKH from wallet
  const adminPkh = await getAdminPkh(lucid);

  // Get parameterized election validator
  const electionValidator = getElectionValidator(adminPkh);

  // Derive validator address
  const network = lucid.config().network;
  const scriptAddress = validatorToAddress(network, electionValidator);

  // Create election datum
  const datum = createElectionDatum({
    id: params.id,
    title: params.title,
    options: params.options,
    deadline: params.deadline,
    adminPkh: adminPkh,
    isClosed: false,
  });

  // Encode datum for inline attachment
  const encodedDatum = Data.to(datum, ElectionDatumSchema);

  // Build transaction
  const tx = await lucid
    .newTx()
    .pay.ToContract(
      scriptAddress,
      { kind: "inline", value: encodedDatum },
      { lovelace: MIN_LOVELACE }
    )
    .addSignerKey(adminPkh)
    .complete();

  // Sign with foundation wallet
  const signedTx = await tx.sign.withWallet().complete();

  // Submit to network
  const txHash = await signedTx.submit();

  console.log(`[Cardano] Election created: ${txHash} (id: ${params.id})`);

  return {
    txHash,
    txCbor: signedTx.toCBOR(),
    scriptAddress,
  };
}

/**
 * Finalize an election on-chain
 * Spends the election UTxO and recreates it with is_closed = true
 */
export async function buildFinalizeElectionTx(electionId: string): Promise<{
  txHash: string;
  txCbor: string;
}> {
  const lucid = await getLucid();
  await selectFoundationWallet(lucid);

  // Get admin PKH from wallet
  const adminPkh = await getAdminPkh(lucid);

  // Get parameterized election validator
  const electionValidator = getElectionValidator(adminPkh);

  // Derive validator address
  const network = lucid.config().network;
  const scriptAddress = validatorToAddress(network, electionValidator);

  // Find the election UTxO
  const utxos = await lucid.utxosAt(scriptAddress);
  let electionUtxo = null;
  let electionDatum: ElectionDatum | null = null;

  for (const utxo of utxos) {
    if (utxo.datum) {
      try {
        const datum = Data.from(utxo.datum, ElectionDatumSchema) as ElectionDatum;
        if (datum.id === electionId && !datum.is_closed) {
          electionUtxo = utxo;
          electionDatum = datum;
          break;
        }
      } catch {
        // Skip UTxOs with invalid datum format
      }
    }
  }

  if (!electionUtxo || !electionDatum) {
    throw new Error(`Election not found or already closed: ${electionId}`);
  }

  // Create updated datum with is_closed = true
  const updatedDatum: ElectionDatum = {
    ...electionDatum,
    is_closed: true,
  };
  const encodedNewDatum = Data.to(updatedDatum, ElectionDatumSchema);

  // Encode redeemer
  const redeemer = Data.to("FinalizeElection", ElectionRedeemerSchema);

  // Build transaction: spend old UTxO, create new with closed flag
  const tx = await lucid
    .newTx()
    .collectFrom([electionUtxo], redeemer)
    .attach.SpendingValidator(electionValidator)
    .pay.ToContract(
      scriptAddress,
      { kind: "inline", value: encodedNewDatum },
      { lovelace: MIN_LOVELACE }
    )
    .addSignerKey(adminPkh)
    .complete();

  // Sign with foundation wallet
  const signedTx = await tx.sign.withWallet().complete();

  // Submit to network
  const txHash = await signedTx.submit();

  console.log(`[Cardano] Election finalized: ${txHash} (id: ${electionId})`);

  return {
    txHash,
    txCbor: signedTx.toCBOR(),
  };
}

/**
 * Query UTxOs at the vote validator address for a specific election
 */
export async function getVotesByElection(electionId: string): Promise<{
  votes: Array<{
    optionIndex: number;
    weight: number;
    txHash: string;
  }>;
  totalWeight: bigint;
}> {
  const lucid = await getLucid();
  await selectFoundationWallet(lucid);

  const adminPkh = await getAdminPkh(lucid);
  const voteValidator = getVoteValidator(adminPkh);

  // Get validator address
  const network = lucid.config().network;
  const validatorAddr = validatorToAddress(network, voteValidator);

  // Get all UTxOs at validator address
  const utxos = await lucid.utxosAt(validatorAddr);

  const votes: Array<{
    optionIndex: number;
    weight: number;
    txHash: string;
  }> = [];

  let totalWeight = 0n;

  for (const utxo of utxos) {
    if (utxo.datum) {
      try {
        // Decode datum
        const datum = Data.from(utxo.datum, VoteDatumSchema) as VoteDatum;

        // Filter by election ID
        if (datum.election_id === electionId) {
          votes.push({
            optionIndex: Number(datum.option_index),
            weight: Number(datum.weight),
            txHash: utxo.txHash,
          });
          totalWeight += datum.weight;
        }
      } catch {
        // Skip UTxOs with invalid datum format
        console.warn(`Skipping UTxO with invalid datum: ${utxo.txHash}`);
      }
    }
  }

  return { votes, totalWeight };
}

/**
 * Tally votes for an election
 */
export async function tallyVotes(electionId: string): Promise<{
  results: Record<number, bigint>;
  totalVotes: number;
  totalWeight: bigint;
}> {
  const { votes, totalWeight } = await getVotesByElection(electionId);

  // Aggregate by option index
  const results: Record<number, bigint> = {};
  for (const vote of votes) {
    const current = results[vote.optionIndex] ?? 0n;
    results[vote.optionIndex] = current + BigInt(vote.weight);
  }

  return {
    results,
    totalVotes: votes.length,
    totalWeight,
  };
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Check if Cardano services are available
 */
export async function healthCheck(): Promise<{
  lucid: boolean;
  network: string;
  walletAddress?: string;
  error?: string;
}> {
  try {
    const lucid = await getLucid();
    await selectFoundationWallet(lucid);
    const address = await lucid.wallet().address();

    return {
      lucid: true,
      network: NETWORK,
      walletAddress: address,
    };
  } catch (error) {
    // Log detailed error internally, return generic message to caller
    console.error("[Cardano] Health check failed:", error);
    return {
      lucid: false,
      network: NETWORK,
      error: "Cardano service unavailable",
    };
  }
}

/**
 * Get foundation wallet balance
 */
export async function getWalletBalance(): Promise<{
  lovelace: bigint;
  ada: number;
}> {
  const lucid = await getLucid();
  await selectFoundationWallet(lucid);

  const utxos = await lucid.wallet().getUtxos();
  let totalLovelace = 0n;

  for (const utxo of utxos) {
    totalLovelace += utxo.assets.lovelace ?? 0n;
  }

  return {
    lovelace: totalLovelace,
    ada: Number(totalLovelace) / 1_000_000,
  };
}
