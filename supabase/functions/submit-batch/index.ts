// Democracy Solutions - Batch Vote Submission Edge Function
// Processes pending votes and submits them to blockchain in batches
//
// Flow:
// 1. Query pending_votes with status="pending" (oldest first, limit 50)
// 2. Group by election for efficient processing
// 3. Build single transaction with multiple vote outputs
// 4. Submit to blockchain
// 5. Update pending_votes with tx_hash and status="submitted"
//
// Scheduling: Call this endpoint every 30 seconds via external cron
// e.g., Railway cron, Supabase pg_cron, or external scheduler

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { handleCors } from "../_shared/cors.ts";
import { createServiceClient } from "../_shared/supabase.ts";
import { successResponse, errorResponse } from "../_shared/responses.ts";
import { buildBatchVoteTx, healthCheck } from "../_shared/cardano.ts";
import { stringToHex } from "../_shared/cardano-types.ts";

interface PendingVote {
  id: string;
  member_id: string;
  election_id: string;
  option_index: number;
  weight: number;
  created_at: string;
  elections: {
    chain_id: string;
  };
  members: {
    personnummer_hash: string;
  };
}

interface BatchResult {
  batch_id: string;
  votes_processed: number;
  tx_hash: string | null;
  status: "success" | "failed" | "no_votes";
  error?: string;
}

const BATCH_SIZE = 50; // Max votes per batch (Cardano tx size limit)

Deno.serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  // Accept both GET and POST (for cron jobs and manual triggers)
  if (req.method !== "GET" && req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  try {
    // Verify cron secret when configured (blocks unauthorized calls)
    const cronSecret = req.headers.get("x-cron-secret");
    const expectedSecret = Deno.env.get("CRON_SECRET");
    if (expectedSecret && cronSecret !== expectedSecret) {
      console.log("[submit-batch] Unauthorized attempt blocked");
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED");
    }

    const supabase = createServiceClient();

    // 1. Query pending votes with related data
    const { data: pendingVotes, error: queryError } = await supabase
      .from("pending_votes")
      .select(`
        id,
        member_id,
        election_id,
        option_index,
        weight,
        created_at,
        elections!inner(chain_id),
        members!inner(personnummer_hash)
      `)
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(BATCH_SIZE);

    if (queryError) {
      console.error("[submit-batch] Query error:", queryError.message);
      return errorResponse("Failed to query pending votes", 500, "DB_ERROR");
    }

    if (!pendingVotes || pendingVotes.length === 0) {
      return successResponse({
        batch_id: null,
        votes_processed: 0,
        tx_hash: null,
        status: "no_votes",
        message: "No pending votes to process",
      });
    }

    // 2. Check blockchain connectivity
    const health = await healthCheck();
    if (!health.lucid) {
      console.error("[submit-batch] Blockchain unavailable:", health.error);
      return errorResponse("Blockchain service unavailable", 503, "BLOCKCHAIN_UNAVAILABLE");
    }

    // 3. Generate batch ID
    const batchId = crypto.randomUUID();

    // 4. Mark votes as being processed (prevent double-processing)
    const voteIds = pendingVotes.map((v) => v.id);
    const { error: updateError } = await supabase
      .from("pending_votes")
      .update({
        batch_id: batchId,
        status: "submitted",
        submitted_at: new Date().toISOString(),
      })
      .in("id", voteIds);

    if (updateError) {
      console.error("[submit-batch] Failed to mark votes:", updateError.message);
      return errorResponse("Failed to mark votes for processing", 500, "DB_ERROR");
    }

    // 5. Prepare votes for batch transaction
    const voteParams = pendingVotes.map((vote) => ({
      electionId: stringToHex((vote.elections as { chain_id: string }).chain_id),
      voterHash: stringToHex((vote.members as { personnummer_hash: string }).personnummer_hash),
      optionIndex: vote.option_index,
      weight: vote.weight,
    }));

    // 6. Build and submit batch transaction
    let txHash: string;
    try {
      const result = await buildBatchVoteTx(voteParams);
      txHash = result.txHash;
    } catch (error) {
      // Transaction failed - mark votes as failed
      console.error("[submit-batch] Transaction failed:", error instanceof Error ? error.message : "Unknown");

      await supabase
        .from("pending_votes")
        .update({
          status: "failed",
          error_message: error instanceof Error ? error.message : "Transaction failed",
        })
        .in("id", voteIds);

      return errorResponse(
        "Blockchain transaction failed",
        503,
        "TX_FAILED",
      );
    }

    // 7. Update votes with transaction hash
    const { error: finalUpdateError } = await supabase
      .from("pending_votes")
      .update({
        tx_hash: txHash,
        status: "submitted",
      })
      .in("id", voteIds);

    if (finalUpdateError) {
      console.error("[submit-batch] Failed to update tx_hash:", finalUpdateError.message);
      // Don't fail - tx was submitted successfully
    }

    // 8. Also create vote_receipts for backward compatibility
    const receipts = pendingVotes.map((vote) => ({
      member_id: vote.member_id,
      election_id: vote.election_id,
      tx_hash: txHash,
    }));

    const { error: receiptError } = await supabase
      .from("vote_receipts")
      .upsert(receipts, { onConflict: "member_id,election_id" });

    if (receiptError) {
      console.warn("[submit-batch] Vote receipts insert failed:", receiptError.message);
      // Don't fail - main operation succeeded
    }

    console.log(
      `[submit-batch] Batch ${batchId} submitted: ${pendingVotes.length} votes, tx: ${txHash}`
    );

    const result: BatchResult = {
      batch_id: batchId,
      votes_processed: pendingVotes.length,
      tx_hash: txHash,
      status: "success",
    };

    return successResponse(result);

  } catch (error) {
    console.error("[submit-batch] Error:", error instanceof Error ? error.message : "Unknown");
    return errorResponse("Internal server error", 500, "INTERNAL_ERROR");
  }
});
