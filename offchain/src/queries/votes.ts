// Vote query functions
// Query vote UTxOs from the blockchain

import type { LucidEvolution, UTxO } from "@lucid-evolution/lucid";
import { Data } from "@lucid-evolution/plutus";
import { validatorToAddress } from "@lucid-evolution/utils";
import { VoteDatumSchema, VoteDatum } from "../types/cardano.js";
import { getVoteValidator, Network } from "../transactions/vote.js";

/**
 * Vote data extracted from a UTxO
 */
export interface VoteRecord {
  /** Index of chosen option */
  optionIndex: number;
  /** Vote weight */
  weight: number;
  /** Transaction hash that created this vote */
  txHash: string;
  /** Output index */
  outputIndex: number;
  /** Election ID this vote belongs to */
  electionId: string;
  /** Voter hash */
  voterHash: string;
  /** Timestamp when vote was cast */
  timestamp: bigint;
}

/**
 * Tally results for an election
 */
export interface TallyResult {
  /** Results by option index */
  results: Record<number, bigint>;
  /** Total number of votes */
  totalVotes: number;
  /** Total weight of all votes */
  totalWeight: bigint;
  /** Individual vote records */
  votes: VoteRecord[];
}

/**
 * Get all votes for a specific election
 */
export async function getVotesByElection(
  lucid: LucidEvolution,
  adminPkh: string,
  electionId: string,
  network: Network = "Preprod"
): Promise<VoteRecord[]> {
  const voteValidator = getVoteValidator(adminPkh);
  const scriptAddress = validatorToAddress(network, voteValidator);

  // Get all UTxOs at validator address
  const utxos = await lucid.utxosAt(scriptAddress);

  const votes: VoteRecord[] = [];

  for (const utxo of utxos) {
    if (!utxo.datum) continue;

    try {
      // Decode datum
      const datum = Data.from<VoteDatum>(utxo.datum, VoteDatumSchema as unknown as VoteDatum);

      // Filter by election ID
      if (datum.election_id === electionId) {
        votes.push({
          optionIndex: Number(datum.option_index),
          weight: Number(datum.weight),
          txHash: utxo.txHash,
          outputIndex: utxo.outputIndex,
          electionId: datum.election_id,
          voterHash: datum.voter_hash,
          timestamp: datum.timestamp,
        });
      }
    } catch {
      // Skip UTxOs with invalid datum format
    }
  }

  return votes;
}

/**
 * Get all votes at the validator address (all elections)
 */
export async function getAllVotes(
  lucid: LucidEvolution,
  adminPkh: string,
  network: Network = "Preprod"
): Promise<VoteRecord[]> {
  const voteValidator = getVoteValidator(adminPkh);
  const scriptAddress = validatorToAddress(network, voteValidator);

  const utxos = await lucid.utxosAt(scriptAddress);
  const votes: VoteRecord[] = [];

  for (const utxo of utxos) {
    if (!utxo.datum) continue;

    try {
      const datum = Data.from<VoteDatum>(utxo.datum, VoteDatumSchema as unknown as VoteDatum);
      votes.push({
        optionIndex: Number(datum.option_index),
        weight: Number(datum.weight),
        txHash: utxo.txHash,
        outputIndex: utxo.outputIndex,
        electionId: datum.election_id,
        voterHash: datum.voter_hash,
        timestamp: datum.timestamp,
      });
    } catch {
      // Skip invalid datums
    }
  }

  return votes;
}

/**
 * Tally votes for a specific election
 */
export async function tallyVotes(
  lucid: LucidEvolution,
  adminPkh: string,
  electionId: string,
  network: Network = "Preprod"
): Promise<TallyResult> {
  const votes = await getVotesByElection(lucid, adminPkh, electionId, network);

  // Aggregate by option index
  const results: Record<number, bigint> = {};
  let totalWeight = 0n;

  for (const vote of votes) {
    const current = results[vote.optionIndex] ?? 0n;
    results[vote.optionIndex] = current + BigInt(vote.weight);
    totalWeight += BigInt(vote.weight);
  }

  return {
    results,
    totalVotes: votes.length,
    totalWeight,
    votes,
  };
}

/**
 * Check if a voter has already voted in an election
 */
export async function hasVoted(
  lucid: LucidEvolution,
  adminPkh: string,
  electionId: string,
  voterHash: string,
  network: Network = "Preprod"
): Promise<boolean> {
  const votes = await getVotesByElection(lucid, adminPkh, electionId, network);
  return votes.some((v) => v.voterHash === voterHash);
}
