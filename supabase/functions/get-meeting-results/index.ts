// Democracy Solutions - Get Meeting Results Edge Function
// Returns vote tallies for all elections in a meeting
//
// GET /get-meeting-results?meeting_id=xxx
// Returns: { meeting, elections: [{ election, results, winner }] }

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { handleCors } from "../_shared/cors.ts";
import { createSupabaseClient, createServiceClient } from "../_shared/supabase.ts";
import { successResponse, errorResponse } from "../_shared/responses.ts";
import { tallyVotes } from "../_shared/cardano.ts";

interface ElectionOption {
  index: number;
  label: string;
}

interface ElectionResult {
  election: {
    id: string;
    chain_id: string;
    title: string;
    options: ElectionOption[];
    required_majority: string;
    status: string;
  };
  results: {
    option_index: number;
    label: string;
    vote_count: number;
    weight_total: number;
    percentage: number;
  }[];
  total_votes: number;
  total_weight: number;
  winner: {
    option_index: number;
    label: string;
    passed: boolean;
  } | null;
  blockchain: {
    confirmed_votes: number;
    confirmed_weight: number;
    results: Record<number, number>;
  } | null;
}

Deno.serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== "GET") {
    return errorResponse("Method not allowed", 405);
  }

  try {
    // 1. Get meeting_id from query params
    const url = new URL(req.url);
    const meetingId = url.searchParams.get("meeting_id");

    if (!meetingId) {
      return errorResponse("meeting_id query parameter is required", 400, "MISSING_MEETING_ID");
    }

    // 2. Authenticate user (optional - results may be public after meeting closes)
    const supabase = createSupabaseClient(req);
    const { data: { user } } = await supabase.auth.getUser();

    const serviceClient = createServiceClient();

    // 3. Get meeting
    const { data: meeting, error: meetingError } = await serviceClient
      .from("meetings")
      .select("id, title, status, scheduled_date, closed_at, organization_id")
      .eq("id", meetingId)
      .single();

    if (meetingError || !meeting) {
      return errorResponse("Meeting not found", 404, "MEETING_NOT_FOUND");
    }

    // 4. Get all elections for this meeting
    const { data: elections, error: electionsError } = await serviceClient
      .from("elections")
      .select("id, chain_id, title, options, required_majority, status, deadline")
      .eq("meeting_id", meetingId)
      .order("created_at", { ascending: true });

    if (electionsError) {
      console.error("[get-meeting-results] Elections query error:", electionsError.message);
      return errorResponse("Failed to fetch elections", 500, "DB_ERROR");
    }

    // 5. Get vote counts for each election
    const electionResults: ElectionResult[] = [];

    for (const election of elections || []) {
      // Get pending votes (includes submitted and confirmed)
      const { data: votes, error: votesError } = await serviceClient
        .from("pending_votes")
        .select("option_index, weight")
        .eq("election_id", election.id)
        .in("status", ["pending", "submitted", "confirmed"]);

      if (votesError) {
        console.error("[get-meeting-results] Votes query error:", votesError.message);
        continue;
      }

      // Aggregate votes by option
      const options = election.options as ElectionOption[];
      const optionVotes: Record<number, { count: number; weight: number }> = {};

      // Initialize all options
      for (const opt of options) {
        optionVotes[opt.index] = { count: 0, weight: 0 };
      }

      // Count votes
      let totalVotes = 0;
      let totalWeight = 0;

      for (const vote of votes || []) {
        if (optionVotes[vote.option_index]) {
          optionVotes[vote.option_index].count += 1;
          optionVotes[vote.option_index].weight += vote.weight;
          totalVotes += 1;
          totalWeight += vote.weight;
        }
      }

      // Build results array
      const results = options.map((opt) => ({
        option_index: opt.index,
        label: opt.label,
        vote_count: optionVotes[opt.index]?.count || 0,
        weight_total: optionVotes[opt.index]?.weight || 0,
        percentage: totalWeight > 0
          ? Math.round((optionVotes[opt.index]?.weight || 0) / totalWeight * 10000) / 100
          : 0,
      }));

      // Determine winner
      let winner: ElectionResult["winner"] = null;

      if (totalVotes > 0) {
        // Find option with highest weight
        const sorted = [...results].sort((a, b) => b.weight_total - a.weight_total);
        const topOption = sorted[0];

        // Check if it meets the required majority
        const requiredPercent = election.required_majority === "two_thirds" ? 66.67
          : election.required_majority === "ninety_percent" ? 90
          : 50;

        const passed = topOption.percentage > requiredPercent;

        winner = {
          option_index: topOption.option_index,
          label: topOption.label,
          passed,
        };
      }

      // 6. Get blockchain-confirmed votes
      let blockchainData: ElectionResult["blockchain"] = null;

      if (election.chain_id) {
        try {
          const chainTally = await tallyVotes(election.chain_id);

          // Convert bigint results to number for JSON serialization
          const chainResults: Record<number, number> = {};
          for (const [key, value] of Object.entries(chainTally.results)) {
            chainResults[Number(key)] = Number(value);
          }

          blockchainData = {
            confirmed_votes: chainTally.totalVotes,
            confirmed_weight: Number(chainTally.totalWeight),
            results: chainResults,
          };
        } catch (blockchainError) {
          // Log but don't fail - blockchain might be unavailable
          console.warn("[get-meeting-results] Blockchain tally failed:",
            blockchainError instanceof Error ? blockchainError.message : "Unknown");
        }
      }

      electionResults.push({
        election: {
          id: election.id,
          chain_id: election.chain_id,
          title: election.title,
          options: options,
          required_majority: election.required_majority,
          status: election.status,
        },
        results,
        total_votes: totalVotes,
        total_weight: totalWeight,
        winner,
        blockchain: blockchainData,
      });
    }

    // 6. Return results
    return successResponse({
      meeting: {
        id: meeting.id,
        title: meeting.title,
        status: meeting.status,
        scheduled_date: meeting.scheduled_date,
        closed_at: meeting.closed_at,
      },
      elections: electionResults,
      summary: {
        total_elections: electionResults.length,
        total_votes: electionResults.reduce((sum, e) => sum + e.total_votes, 0),
      },
    });

  } catch (error) {
    console.error("[get-meeting-results] Error:", error instanceof Error ? error.message : "Unknown");
    return errorResponse("Internal server error", 500, "INTERNAL_ERROR");
  }
});
