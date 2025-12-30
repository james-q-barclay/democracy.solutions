// Democracy Solutions - Submit Vote Edge Function
// Handles vote submission with async blockchain processing
//
// Flow:
// 1. Validate JWT and get user
// 2. Validate request (member, election, option, not double-voted)
// 3. Check eligibility (membership/shares)
// 4. Insert into pending_votes table (immediate)
// 5. Return success - batch job handles blockchain submission
//
// Note: Votes are stored in pending_votes with status="pending"
// The submit-batch Edge Function processes pending votes every 30 seconds

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { handleCors } from "../_shared/cors.ts";
import { createSupabaseClient, createServiceClient } from "../_shared/supabase.ts";
import { successResponse, errorResponse } from "../_shared/responses.ts";
import { validateVoteRequest } from "../_shared/services/validation.ts";
import { checkEligibility } from "../_shared/services/eligibility.ts";

interface VoteRequest {
  election_id: string;
  option_index: number;
}

interface VoteResponse {
  success: boolean;
  vote_id: string;
  status: "pending" | "submitted" | "confirmed";
  message: string;
}

Deno.serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  // Only accept POST
  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  try {
    // 1. Get authenticated user
    const supabase = createSupabaseClient(req);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return errorResponse("Unauthorized - valid JWT required", 401, "AUTH_REQUIRED");
    }

    // 2. Parse request body
    let body: VoteRequest;
    try {
      body = await req.json();
    } catch {
      return errorResponse("Invalid JSON body", 400, "INVALID_JSON");
    }

    const { election_id, option_index } = body;

    if (!election_id || typeof election_id !== "string") {
      return errorResponse("election_id is required", 400, "MISSING_ELECTION_ID");
    }

    if (option_index === undefined || typeof option_index !== "number" || option_index < 0) {
      return errorResponse("option_index must be a non-negative number", 400, "INVALID_OPTION");
    }

    // 3. Validate request (member exists, election active, not already voted)
    const validation = await validateVoteRequest(supabase, user.id, election_id, option_index);

    if (!validation.valid || !validation.member || !validation.election) {
      const err = validation.error!;
      return errorResponse(err.message, err.status, err.code);
    }

    // 4. Check eligibility (get vote weight)
    const eligibility = await checkEligibility(
      supabase,
      validation.member.id,
      validation.election.organization_id
    );

    if (!eligibility.eligible) {
      const err = eligibility.error!;
      return errorResponse(err.message, err.status, err.code);
    }

    // 5. Insert into pending_votes table (async - no blockchain wait)
    const serviceClient = createServiceClient();
    const { data: pendingVote, error: insertError } = await serviceClient
      .from("pending_votes")
      .insert({
        member_id: validation.member.id,
        election_id: election_id,
        option_index: option_index,
        weight: eligibility.weight,
        status: "pending",
      })
      .select("id")
      .single();

    if (insertError) {
      // Check for unique constraint violation (already voted)
      if (insertError.code === "23505") {
        return errorResponse("You have already voted in this election", 400, "ALREADY_VOTED");
      }
      console.error("[DB] Pending vote insert failed:", insertError.code ?? "Unknown", insertError.message);
      return errorResponse("Failed to record vote", 500, "DB_ERROR");
    }

    // 6. Success response - vote is pending blockchain submission
    const options = validation.election.options as Array<{ index: number; label: string }>;
    const response: VoteResponse = {
      success: true,
      vote_id: pendingVote.id,
      status: "pending",
      message: `Vote recorded for "${options[option_index].label}" - will be submitted to blockchain shortly`,
    };

    console.log("[submit-vote] Pending vote created:", pendingVote.id, "for election:", election_id);
    return successResponse(response, 201);
  } catch (error) {
    console.error("[Error] submit-vote:", error instanceof Error ? error.message : "Unknown");
    return errorResponse("Internal server error", 500, "INTERNAL_ERROR");
  }
});
