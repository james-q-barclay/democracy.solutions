// Democracy Solutions - Create Meeting Edge Function
// Admin-only endpoint for creating AGM meetings
//
// POST /create-meeting
// Body: { organization_id?, title, description?, scheduled_date }
// Returns: { meeting: { id, title, status, ... } }

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { handleCors } from "../_shared/cors.ts";
import { createSupabaseClient, createServiceClient } from "../_shared/supabase.ts";
import { successResponse, errorResponse } from "../_shared/responses.ts";

interface CreateMeetingRequest {
  organization_id?: string;
  title: string;
  description?: string;
  scheduled_date: string; // ISO date string (YYYY-MM-DD)
}

const DEFAULT_ORG_ID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";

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
    let body: CreateMeetingRequest;
    try {
      body = await req.json();
    } catch {
      return errorResponse("Invalid JSON body", 400, "INVALID_JSON");
    }

    const { organization_id, title, description, scheduled_date } = body;

    // 4. Validate required fields
    if (!title || typeof title !== "string" || title.trim().length === 0) {
      return errorResponse("title is required", 400, "MISSING_TITLE");
    }

    if (!scheduled_date || typeof scheduled_date !== "string") {
      return errorResponse("scheduled_date is required (YYYY-MM-DD)", 400, "MISSING_DATE");
    }

    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(scheduled_date)) {
      return errorResponse("scheduled_date must be YYYY-MM-DD format", 400, "INVALID_DATE_FORMAT");
    }

    // 5. Verify organization exists
    const orgId = organization_id || DEFAULT_ORG_ID;
    const serviceClient = createServiceClient();

    const { data: org, error: orgError } = await serviceClient
      .from("organizations")
      .select("id, name")
      .eq("id", orgId)
      .single();

    if (orgError || !org) {
      return errorResponse("Organization not found", 404, "ORG_NOT_FOUND");
    }

    // 6. Create meeting
    const { data: meeting, error: insertError } = await serviceClient
      .from("meetings")
      .insert({
        organization_id: orgId,
        title: title.trim(),
        description: description?.trim() || null,
        scheduled_date: scheduled_date,
        status: "draft",
        created_by: member.id,
      })
      .select("id, organization_id, title, description, scheduled_date, status, created_at")
      .single();

    if (insertError) {
      console.error("[create-meeting] Insert error:", insertError.message);
      return errorResponse("Failed to create meeting", 500, "DB_ERROR");
    }

    console.log("[create-meeting] Created:", meeting.id, "by admin:", member.id);

    return successResponse({
      meeting,
      organization: org,
    }, 201);

  } catch (error) {
    console.error("[create-meeting] Error:", error instanceof Error ? error.message : "Unknown");
    return errorResponse("Internal server error", 500, "INTERNAL_ERROR");
  }
});
