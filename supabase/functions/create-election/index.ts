// Democracy Solutions - Create Election Edge Function
// Admin-only endpoint for adding elections to meetings
//
// POST /create-election
// Body: { meeting_id, title, options, deadline, required_majority? }
// Returns: { election: { id, title, options, ... } }

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { handleCors } from "../_shared/cors.ts";
import { createSupabaseClient, createServiceClient } from "../_shared/supabase.ts";
import { successResponse, errorResponse } from "../_shared/responses.ts";
import { buildCreateElectionTx } from "../_shared/cardano.ts";
import { stringToHex } from "../_shared/cardano-types.ts";

interface ElectionOption {
  index: number;
  label: string;
}

interface CreateElectionRequest {
  meeting_id: string;
  title: string;
  options: ElectionOption[];
  deadline: string; // ISO datetime string
  required_majority?: "simple" | "two_thirds" | "ninety_percent";
}

Deno.serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  try {
    // 1. Authenticate user
    const supabase = createSupabaseClient(req);
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return errorResponse("Unauthorized", 401, "AUTH_REQUIRED");
    }

    // 2. Check if user is admin
    const { data: member, error: memberError } = await supabase
      .from("members")
      .select("id, role")
      .eq("auth_id", user.id)
      .single();

    if (memberError || !member) {
      return errorResponse("User not found", 404, "NOT_MEMBER");
    }

    if (member.role !== "admin") {
      return errorResponse("Admin access required", 403, "NOT_ADMIN");
    }

    // 3. Parse request body
    let body: CreateElectionRequest;
    try {
      body = await req.json();
    } catch {
      return errorResponse("Invalid JSON body", 400, "INVALID_JSON");
    }

    const { meeting_id, title, options, deadline, required_majority } = body;

    // 4. Validate required fields
    if (!meeting_id || typeof meeting_id !== "string") {
      return errorResponse("meeting_id is required", 400, "MISSING_MEETING_ID");
    }

    if (!title || typeof title !== "string" || title.trim().length === 0) {
      return errorResponse("title is required", 400, "MISSING_TITLE");
    }

    if (!options || !Array.isArray(options) || options.length < 2) {
      return errorResponse("options must be an array with at least 2 items", 400, "INVALID_OPTIONS");
    }

    // Validate options structure
    for (let i = 0; i < options.length; i++) {
      const opt = options[i];
      if (typeof opt.index !== "number" || typeof opt.label !== "string") {
        return errorResponse(`Invalid option at index ${i}`, 400, "INVALID_OPTION_FORMAT");
      }
    }

    if (!deadline || typeof deadline !== "string") {
      return errorResponse("deadline is required (ISO datetime)", 400, "MISSING_DEADLINE");
    }

    // Validate deadline is in the future
    const deadlineDate = new Date(deadline);
    if (isNaN(deadlineDate.getTime())) {
      return errorResponse("Invalid deadline format", 400, "INVALID_DEADLINE");
    }

    if (deadlineDate <= new Date()) {
      return errorResponse("Deadline must be in the future", 400, "DEADLINE_PAST");
    }

    // Validate required_majority
    const validMajorities = ["simple", "two_thirds", "ninety_percent"];
    const majority = required_majority || "simple";
    if (!validMajorities.includes(majority)) {
      return errorResponse("Invalid required_majority", 400, "INVALID_MAJORITY");
    }

    // 5. Verify meeting exists and is in draft status
    const serviceClient = createServiceClient();

    const { data: meeting, error: meetingError } = await serviceClient
      .from("meetings")
      .select("id, organization_id, status")
      .eq("id", meeting_id)
      .single();

    if (meetingError || !meeting) {
      return errorResponse("Meeting not found", 404, "MEETING_NOT_FOUND");
    }

    if (meeting.status !== "draft" && meeting.status !== "active") {
      return errorResponse("Cannot add elections to closed meetings", 400, "MEETING_CLOSED");
    }

    // 6. Generate unique chain_id for blockchain reference (hex-encoded)
    const chainIdBase = `election-${meeting_id.substring(0, 8)}-${Date.now()}`;
    const chainId = stringToHex(chainIdBase);

    // 7. Create election on blockchain first
    let txHash: string;
    let scriptAddress: string;

    try {
      const optionLabels = options.map(opt => opt.label);
      const deadlineMs = new Date(deadline).getTime();

      const result = await buildCreateElectionTx({
        id: chainId,
        title: title.trim(),
        options: optionLabels,
        deadline: deadlineMs,
      });

      txHash = result.txHash;
      scriptAddress = result.scriptAddress;
      console.log("[create-election] On-chain TX:", txHash);
    } catch (blockchainError) {
      console.error("[create-election] Blockchain error:", blockchainError instanceof Error ? blockchainError.message : "Unknown");
      return errorResponse("Failed to create election on blockchain", 500, "BLOCKCHAIN_ERROR");
    }

    // 8. Create election in database with blockchain references
    const { data: election, error: insertError } = await serviceClient
      .from("elections")
      .insert({
        chain_id: chainId,
        organization_id: meeting.organization_id,
        meeting_id: meeting_id,
        title: title.trim(),
        options: options,
        deadline: deadline,
        script_address: scriptAddress,
        tx_hash: txHash,
        status: "active",
        required_majority: majority,
      })
      .select("id, chain_id, title, options, deadline, status, required_majority, script_address, tx_hash, created_at")
      .single();

    if (insertError) {
      console.error("[create-election] Insert error:", insertError.message);
      return errorResponse("Failed to create election", 500, "DB_ERROR");
    }

    console.log("[create-election] Created:", election.id, "TX:", txHash);

    return successResponse({
      election,
      meeting_id,
    }, 201);

  } catch (error) {
    console.error("[create-election] Error:", error instanceof Error ? error.message : "Unknown");
    return errorResponse("Internal server error", 500, "INTERNAL_ERROR");
  }
});
