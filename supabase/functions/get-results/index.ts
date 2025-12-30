// Democracy Solutions - Get Results Edge Function
// Queries blockchain for election results

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { handleCors } from "../_shared/cors.ts";
import { createSupabaseClient } from "../_shared/supabase.ts";
import { successResponse, errorResponse } from "../_shared/responses.ts";
import { getVotesByElection } from "../_shared/cardano.ts";

interface ResultsRequest {
  election_id: string;
}

interface TallyResult {
  results: Record<number, number>;
  totalVotes: number;
  totalWeight: number;
  options: Array<{ index: number; label: string; weight: number }>;
}

Deno.serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  // Accept GET with query param or POST with body
  let electionId: string;

  if (req.method === "GET") {
    const url = new URL(req.url);
    electionId = url.searchParams.get("election_id") ?? "";
  } else if (req.method === "POST") {
    try {
      const body: ResultsRequest = await req.json();
      electionId = body.election_id;
    } catch {
      return errorResponse("Invalid JSON body", 400, "INVALID_JSON");
    }
  } else {
    return errorResponse("Method not allowed", 405);
  }

  if (!electionId) {
    return errorResponse("election_id is required", 400, "MISSING_ELECTION_ID");
  }

  try {
    // Get election from database
    const supabase = createSupabaseClient(req);
    const { data: election, error: electionError } = await supabase
      .from("elections")
      .select("id, chain_id, options, status")
      .eq("id", electionId)
      .single();

    if (electionError || !election) {
      return errorResponse("Election not found", 404, "ELECTION_NOT_FOUND");
    }

    const options = election.options as Array<{ index: number; label: string }>;

    // Check if blockchain is enabled
    const blockchainEnabled = Deno.env.get("CARDANO_PROVIDER") !== "disabled";

    let tally: TallyResult;

    if (blockchainEnabled) {
      // Query votes from blockchain
      const { votes, totalWeight } = await getVotesByElection(election.chain_id);

      // Aggregate by option index
      const results: Record<number, number> = {};
      for (const vote of votes) {
        results[vote.optionIndex] = (results[vote.optionIndex] ?? 0) + vote.weight;
      }

      tally = {
        results,
        totalVotes: votes.length,
        totalWeight: Number(totalWeight),
        options: options.map((opt) => ({
          index: opt.index,
          label: opt.label,
          weight: results[opt.index] ?? 0,
        })),
      };
    } else {
      // Fallback: get results from vote_receipts table
      const { data: receipts, error: receiptsError } = await supabase
        .from("vote_receipts")
        .select("id")
        .eq("election_id", electionId);

      if (receiptsError) {
        console.error("[DB] Failed to query receipts:", receiptsError.code);
        return errorResponse("Failed to query results", 500, "DB_ERROR");
      }

      // Return placeholder results (actual option breakdown not available without blockchain)
      tally = {
        results: {},
        totalVotes: receipts?.length ?? 0,
        totalWeight: receipts?.length ?? 0,
        options: options.map((opt) => ({
          index: opt.index,
          label: opt.label,
          weight: 0,
        })),
      };
    }

    return successResponse(tally);
  } catch (error) {
    console.error("[Error] get-results:", error instanceof Error ? error.message : "Unknown");
    return errorResponse("Internal server error", 500, "INTERNAL_ERROR");
  }
});
