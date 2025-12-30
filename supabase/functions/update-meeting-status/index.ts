// Democracy Solutions - Update Meeting Status Edge Function
// Admin-only endpoint for changing meeting status (draft → active → voting → closed)
//
// POST /update-meeting-status
// Body: { meeting_id, status }
// Returns: { meeting: { id, status, ... } }

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { handleCors } from "../_shared/cors.ts";
import { createSupabaseClient, createServiceClient } from "../_shared/supabase.ts";
import { successResponse, errorResponse } from "../_shared/responses.ts";

interface UpdateStatusRequest {
  meeting_id: string;
  status: "draft" | "active" | "voting" | "closed";
}

// Valid status transitions
const VALID_TRANSITIONS: Record<string, string[]> = {
  draft: ["active", "closed"],      // Can open or cancel
  active: ["voting", "closed"],     // Can start voting or close
  voting: ["closed"],               // Can only close
  closed: [],                       // Final state
};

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
    let body: UpdateStatusRequest;
    try {
      body = await req.json();
    } catch {
      return errorResponse("Invalid JSON body", 400, "INVALID_JSON");
    }

    const { meeting_id, status: newStatus } = body;

    // 4. Validate required fields
    if (!meeting_id || typeof meeting_id !== "string") {
      return errorResponse("meeting_id is required", 400, "MISSING_MEETING_ID");
    }

    const validStatuses = ["draft", "active", "voting", "closed"];
    if (!newStatus || !validStatuses.includes(newStatus)) {
      return errorResponse("Invalid status. Must be: draft, active, voting, or closed", 400, "INVALID_STATUS");
    }

    // 5. Get current meeting
    const serviceClient = createServiceClient();

    const { data: meeting, error: meetingError } = await serviceClient
      .from("meetings")
      .select("id, title, status, organization_id")
      .eq("id", meeting_id)
      .single();

    if (meetingError || !meeting) {
      return errorResponse("Meeting not found", 404, "MEETING_NOT_FOUND");
    }

    // 6. Validate status transition
    const allowedTransitions = VALID_TRANSITIONS[meeting.status] || [];
    if (!allowedTransitions.includes(newStatus)) {
      return errorResponse(
        `Cannot transition from '${meeting.status}' to '${newStatus}'. Allowed: ${allowedTransitions.join(", ") || "none"}`,
        400,
        "INVALID_TRANSITION"
      );
    }

    // 7. Additional validations for specific transitions
    if (newStatus === "voting") {
      // Must have at least one election
      const { count, error: countError } = await serviceClient
        .from("elections")
        .select("id", { count: "exact", head: true })
        .eq("meeting_id", meeting_id)
        .eq("status", "active");

      if (countError || !count || count === 0) {
        return errorResponse("Cannot start voting: meeting has no active elections", 400, "NO_ELECTIONS");
      }
    }

    // 8. Update meeting status
    const updateData: Record<string, unknown> = {
      status: newStatus,
    };

    // Set closed_at timestamp when closing
    if (newStatus === "closed") {
      updateData.closed_at = new Date().toISOString();

      // Also close all elections in this meeting
      await serviceClient
        .from("elections")
        .update({ status: "closed" })
        .eq("meeting_id", meeting_id);
    }

    const { data: updatedMeeting, error: updateError } = await serviceClient
      .from("meetings")
      .update(updateData)
      .eq("id", meeting_id)
      .select("id, title, status, scheduled_date, closed_at, created_at")
      .single();

    if (updateError) {
      console.error("[update-meeting-status] Update error:", updateError.message);
      return errorResponse("Failed to update meeting", 500, "DB_ERROR");
    }

    console.log("[update-meeting-status] Updated:", meeting_id, "from", meeting.status, "to", newStatus);

    return successResponse({
      meeting: updatedMeeting,
      previous_status: meeting.status,
    });

  } catch (error) {
    console.error("[update-meeting-status] Error:", error instanceof Error ? error.message : "Unknown");
    return errorResponse("Internal server error", 500, "INTERNAL_ERROR");
  }
});
