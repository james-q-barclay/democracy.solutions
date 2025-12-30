// Blockchain service for Edge Functions
// Handles Cardano transaction building and submission

import { buildCastVoteTx } from "../cardano.ts";
import { stringToHex } from "../cardano-types.ts";

export interface BlockchainResult {
  success: boolean;
  txHash?: string;
  error?: {
    message: string;
    code: string;
    status: number;
  };
}

export interface SubmitVoteParams {
  electionChainId: string;
  voterHash: string;
  optionIndex: number;
  weight: number;
}

/**
 * Submit a vote to the blockchain
 * Returns transaction hash on success
 */
export async function submitVoteToBlockchain(
  params: SubmitVoteParams
): Promise<BlockchainResult> {
  const blockchainEnabled = Deno.env.get("CARDANO_PROVIDER") !== "disabled";

  if (!blockchainEnabled) {
    // Fallback: generate placeholder tx_hash for local testing
    const txHash = `local_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
    return {
      success: true,
      txHash,
    };
  }

  try {
    // Convert to hex for on-chain datum
    const electionIdHex = stringToHex(params.electionChainId);
    const voterHashHex = stringToHex(params.voterHash);

    const result = await buildCastVoteTx({
      electionId: electionIdHex,
      voterHash: voterHashHex,
      optionIndex: params.optionIndex,
      weight: params.weight,
    });

    return {
      success: true,
      txHash: result.txHash,
    };
  } catch (error) {
    console.error(
      "[Cardano] Transaction error:",
      error instanceof Error ? error.message : "Unknown"
    );
    return {
      success: false,
      error: {
        message: "Failed to submit vote to blockchain",
        code: "BLOCKCHAIN_ERROR",
        status: 503,
      },
    };
  }
}
